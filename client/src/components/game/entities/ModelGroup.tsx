import { useLayoutEffect, useRef, useMemo, memo, useEffect, useCallback, useState } from 'react';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { clone as cloneSkeleton } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { registerEntity, unregisterEntity, createEntry } from '@/components/game/entities/interpolationRegistry';
import type { EntityState } from '@/network/client/messageTypes';
import type { ModelGroupProps, MeshData } from '@/components/game/entities/modelTypes';
import { useFrame, useThree } from '@react-three/fiber';
import { game } from '@/store/gameStore';
import type { ThreeEvent } from '@react-three/fiber';
import { Smoke } from '@/components/game/entities/Smoke';

// module level scratch objects reused across frames to avoid allocations.
// gc pauses cause visible lag spikes so we keep these around.
const tempMatrix = new THREE.Matrix4();
const tempInstanceMatrix = new THREE.Matrix4();
const tempPosition = new THREE.Vector3();
const tempRotation = new THREE.Euler();
const tempQuaternion = new THREE.Quaternion();
const tempScale = new THREE.Vector3();
const tempColor = new THREE.Color();
const raycaster = new THREE.Raycaster();
const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const targetPoint = new THREE.Vector3();
const screenCenter = new THREE.Vector2(0, 0);

// recycles skinned clones. cloneSkeleton is expensive so we keep
// unused clones in a pool keyed by source scene.
class SkeletonPool {
    private static readonly MAX = 8;
    private static readonly pools = new WeakMap<THREE.Group, THREE.Group[]>();

    static acquire(scene: THREE.Group): THREE.Group {
        const pool = SkeletonPool.pools.get(scene);
        while (pool && pool.length > 0) {
            const clone = pool.pop() as THREE.Group;
            if (clone.parent === null) {
                clone.position.set(0, 0, 0);
                clone.quaternion.identity();
                clone.scale.set(1, 1, 1);
                return clone;
            }
        }
        const clone = cloneSkeleton(scene) as THREE.Group;
        clone.traverse((obj) => {
            if ((obj as THREE.Mesh).isMesh) {
                obj.frustumCulled = false;
                obj.castShadow = true;
            }
        });
        return clone;
    }

    static release(scene: THREE.Group, clone: THREE.Group): void {
        if (clone.parent !== null) return;
        let pool = SkeletonPool.pools.get(scene);
        if (!pool) {
            pool = [];
            SkeletonPool.pools.set(scene, pool);
        }
        if (pool.length < SkeletonPool.MAX) pool.push(clone);
    }
}

// team tag used for instance coloring on camps.
// 0 = neutral, 1 = self, 2 = enemy.
type TeamKey = 'neutral' | 'self' | 'enemy';

const COLOR_MAP: Record<TeamKey, string> = {
    neutral: '#64748b',
    self: '#22c55e',
    enemy: '#e11d48',
};

function teamToKey(team: number): TeamKey {
    if (team === 1) return 'self';
    if (team === 2) return 'enemy';
    return 'neutral';
}

class InstancedSync {
    private prevState = new Float32Array(0);
    private prevColors: TeamKey[] = [];
    private prevCount = -1;

    sync(
        meshes: MeshData[],
        meshRefs: (THREE.InstancedMesh | undefined)[],
        entities: EntityState[],
        entityToTeam: Map<number, number> | null,
    ): void {
        const count = entities.length;
        const meshLen = meshRefs.length;
        const useColor = entityToTeam !== null;

        const needed = count * 7;
        if (this.prevState.length < needed) {
            const next = new Float32Array(needed);
            next.set(this.prevState);
            this.prevState = next;
        }

        const dirtyMatrix: number[] = [];
        const dirtyColor: number[] = [];
        const newColors = useColor ? new Array<TeamKey>(count) : null;
        const prev = this.prevState;

        for (let i = 0; i < count; i++) {
            const e = entities[i];
            const b = i * 7;
            if (
                prev[b] !== e.x || prev[b + 1] !== e.y || prev[b + 2] !== e.z ||
                prev[b + 3] !== e.rotX || prev[b + 4] !== e.rotY || prev[b + 5] !== e.rotZ ||
                prev[b + 6] !== e.scale
            ) {
                dirtyMatrix.push(i);
            }

            if (useColor && newColors) {
                const key = teamToKey(entityToTeam!.get(e.id) ?? 0);
                newColors[i] = key;
                if (this.prevColors[i] !== key) dirtyColor.push(i);
            }
        }

        const countChanged = count !== this.prevCount;
        const matrixDirty = countChanged || dirtyMatrix.length > 0;
        const colorDirty = useColor && (countChanged || dirtyColor.length > 0);

        if (!matrixDirty && !colorDirty) return;

        const mIndices = countChanged ? null : dirtyMatrix;
        const cIndices = countChanged ? null : dirtyColor;

        for (let m = 0; m < meshLen; m++) {
            const mesh = meshRefs[m];
            if (!mesh) continue;
            mesh.count = count;
            const meshData = meshes[m];

            if (matrixDirty) {
                const n = mIndices ? mIndices.length : count;
                for (let k = 0; k < n; k++) {
                    const i = mIndices ? mIndices[k] : k;
                    const e = entities[i];
                    tempPosition.set(e.x, e.y, e.z);
                    tempRotation.set(e.rotX, e.rotY, e.rotZ);
                    tempQuaternion.setFromEuler(tempRotation);
                    tempScale.set(e.scale, e.scale, e.scale);
                    tempInstanceMatrix.compose(tempPosition, tempQuaternion, tempScale);
                    tempMatrix.copy(tempInstanceMatrix).multiply(meshData.matrixWorld);
                    mesh.setMatrixAt(i, tempMatrix);
                }
                mesh.instanceMatrix.needsUpdate = true;
            }

            if (colorDirty && newColors) {
                const n = cIndices ? cIndices.length : count;
                for (let k = 0; k < n; k++) {
                    const i = cIndices ? cIndices[k] : k;
                    tempColor.set(COLOR_MAP[newColors[i]]);
                    mesh.setColorAt(i, tempColor);
                }
                if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
            }
        }

        if (count > 0 && countChanged) {
            for (let m = 0; m < meshLen; m++) meshRefs[m]?.computeBoundingSphere();
        }

        for (let i = 0; i < count; i++) {
            const e = entities[i];
            const b = i * 7;
            prev[b] = e.x; prev[b + 1] = e.y; prev[b + 2] = e.z;
            prev[b + 3] = e.rotX; prev[b + 4] = e.rotY; prev[b + 5] = e.rotZ;
            prev[b + 6] = e.scale;
        }
        if (useColor && newColors) this.prevColors = newColors;
        this.prevCount = count;
    }
}

// html audio controller for the camp fire loop.
// volume is recomputed at ~15 hz and skipped entirely when the camera
// and entity count have not changed since the last tick.
class FireAudioController {
    private static readonly THROTTLE_MS = 66;
    private static readonly MAX_HEAR_DIST = 25;
    private static readonly MAX_HEAR_DIST_SQ = 25 * 25;
    private static readonly MIN_ZOOM = 5;
    private static readonly MAX_ZOOM = 60;

    private audio: HTMLAudioElement | null = null;
    private lastUpdate = 0;
    private lastCamSig = '';

    start(): void {
        if (this.audio) return;
        const a = new Audio('/audio/sfx/fire.mp3');
        a.loop = true;
        a.volume = 0;
        a.play().catch(() => { });
        this.audio = a;
    }

    stop(): void {
        if (this.audio) {
            this.audio.pause();
            this.audio = null;
        }
    }

    tick(camera: THREE.Camera, entities: EntityState[]): void {
        if (!this.audio) return;
        const now = performance.now();
        if (now - this.lastUpdate < FireAudioController.THROTTLE_MS) return;
        this.lastUpdate = now;

        const zoom = (camera as THREE.OrthographicCamera).zoom || 20;
        const sig = `${camera.position.x.toFixed(1)}|${camera.position.z.toFixed(1)}|${zoom.toFixed(1)}|${entities.length}`;
        if (sig === this.lastCamSig) return;
        this.lastCamSig = sig;

        raycaster.setFromCamera(screenCenter, camera);
        raycaster.ray.intersectPlane(groundPlane, targetPoint);

        let minDistSq = Infinity;
        for (const e of entities) {
            const dx = e.x - targetPoint.x;
            const dz = e.z - targetPoint.z;
            const d = dx * dx + dz * dz;
            if (d < minDistSq) minDistSq = d;
        }

        // out of range, mute and skip the sqrt.
        if (minDistSq >= FireAudioController.MAX_HEAR_DIST_SQ) {
            this.audio.volume = 0;
            return;
        }

        const { MIN_ZOOM, MAX_ZOOM, MAX_HEAR_DIST } = FireAudioController;
        const zoomT = Math.max(0, Math.min(1, (zoom - MIN_ZOOM) / (MAX_ZOOM - MIN_ZOOM)));
        const distFactor = 1 - Math.sqrt(minDistSq) / MAX_HEAR_DIST;
        const globalSfx = game.state.options.sfxVolume / 100;
        this.audio.volume = Math.min(1, zoomT * zoomT * distFactor * globalSfx * 1.2);
    }
}

// renders all entities that share one modelPath.
// static entities go through a single instanced mesh (one draw call).
// animated or moving entities each get a pooled skinned clone.
function ModelGroupComponent({ modelPath, entities, onSelect, onMeshCount }: ModelGroupProps) {
    const pathLower = modelPath.toLowerCase();
    const isCamp = pathLower.includes('camp');
    const isTilePath = modelPath.includes('/tiles/');
    const isCampfire = pathLower.includes('campfire') || pathLower.includes('camp fire');
    const isBoat = pathLower.includes('_boat.gl');

    const cleanModelPath = modelPath.replace('_camp.gltf', '.gltf');
    const { scene, animations } = useGLTF(`/models/${cleanModelPath}`);
    const { camera } = useThree();

    // fire audio, one controller per ModelGroup.
    const audioRef = useRef<FireAudioController>(new FireAudioController());
    useEffect(() => {
        if (!isCamp || isTilePath) return;
        const ctrl = audioRef.current;
        ctrl.start();
        return () => ctrl.stop();
    }, [isCamp, isTilePath]);

    useFrame(() => {
        if (!isCamp || isTilePath) return;
        audioRef.current.tick(camera, entities);
    });

    // split static vs animated. an entity is dynamic if it has an animation
    // or a non zero velocity (currently moving).
    const { staticEntities, animatedEntities } = useMemo(() => {
        const staticList: EntityState[] = [];
        const animatedList: EntityState[] = [];
        for (let i = 0; i < entities.length; i++) {
            const e = entities[i];
            const isMoving = e.velX !== 0 || e.velY !== 0 || e.velZ !== 0;
            if (isBoat || e.animId >= 0 || isMoving) animatedList.push(e);
            else staticList.push(e);
        }
        return { staticEntities: staticList, animatedEntities: animatedList };
    }, [entities]);

    // extract meshes from the gltf scene once.
    const meshes = useMemo(() => {
        const result: MeshData[] = [];
        scene.updateMatrixWorld(true);
        scene.traverse((obj) => {
            if ((obj as THREE.Mesh).isMesh) {
                const mesh = obj as THREE.Mesh;
                result.push({
                    name: mesh.name,
                    geometry: mesh.geometry,
                    material: mesh.material,
                    matrixWorld: mesh.matrixWorld.clone(),
                });
            }
        });
        return result;
    }, [scene]);

    const meshRefs = useRef<(THREE.InstancedMesh | undefined)[]>([]);
    const syncRef = useRef<InstancedSync>(new InstancedSync());

    useEffect(() => {
        if (onMeshCount) onMeshCount(modelPath, meshes.length);
    }, [modelPath, meshes.length, onMeshCount]);

    // entity id to team map, only built for camps.
    // not reactive to the store, but staticEntities already changes when
    // camps change so this is good enough in practice.
    const entityToTeam = useMemo<Map<number, number> | null>(() => {
        if (!isCamp) return null;
        const m = new Map<number, number>();
        const camps = game.state.camps;
        const selfPlayerId = game.state.multiplayer.selfPlayerId;
        for (const [, camp] of camps) {
            const team = (camp.ownerId === selfPlayerId && selfPlayerId !== 0)
                ? 1
                : camp.ownerId === 0 ? 0 : 2;
            for (const id of camp.otherIds) m.set(id, team);
        }
        return m;
    }, [isCamp, staticEntities]);

    // useLayoutEffect so matrices are synced before the next paint
    // and we avoid a flash of wrongly positioned instances.
    useLayoutEffect(() => {
        syncRef.current.sync(meshes, meshRefs.current, staticEntities, entityToTeam);
    }, [staticEntities, entityToTeam, meshes]);

    const maxInstances = useMemo(() => Math.max(staticEntities.length, 1), [staticEntities.length]);

    // stable click handler via a ref, so onClick prop identity does not
    // change every time staticEntities is rebuilt.
    const staticEntitiesRef = useRef(staticEntities);
    staticEntitiesRef.current = staticEntities;
    const handleStaticClick = useCallback((e: ThreeEvent<MouseEvent>) => {
        if (!onSelect) return;
        e.stopPropagation();
        const id = e.instanceId;
        const list = staticEntitiesRef.current;
        if (id !== undefined && list[id]) onSelect(list[id].id, e.nativeEvent.shiftKey || e.nativeEvent.ctrlKey);
    }, [onSelect]);

    return (
        <group>
            {meshes.map((meshData, index) => (
                <instancedMesh
                    key={index}
                    ref={(el) => { meshRefs.current[index] = el ?? undefined; }}
                    args={[meshData.geometry, meshData.material, maxInstances]}
                    matrixAutoUpdate={false}
                    castShadow
                    onClick={onSelect ? handleStaticClick : undefined}
                />
            ))}

            {animatedEntities.map((entity) => (
                <AnimatedInstance
                    key={entity.id}
                    entity={entity}
                    scene={scene}
                    animations={animations}
                    onSelect={onSelect}
                />
            ))}

            {isCampfire && staticEntities.map((e) => (
                <Smoke
                    key={`smoke-${e.id}`}
                    x={e.x}
                    y={e.y + 0.3}
                    z={e.z}
                    count={24}
                    maxHeight={6}
                />
            ))}
        </group>
    );
}

interface AnimatedInstanceProps {
    entity: EntityState;
    scene: THREE.Group;
    animations: THREE.AnimationClip[];
    onSelect?: (id: number, shiftKey: boolean) => void;
}

// memoized so each animated entity only re renders when its own
// props change, not when a sibling moves.
const AnimatedInstance = memo(function AnimatedInstance({ entity, scene, animations, onSelect }: AnimatedInstanceProps) {
    const groupRef = useRef<THREE.Group>(null);
    const [clonedScene, setClonedScene] = useState<THREE.Group | null>(null);

    useEffect(() => {
        const clone = SkeletonPool.acquire(scene);
        setClonedScene(clone);
        return () => {
            SkeletonPool.release(scene, clone);
        };
    }, [scene]);

    useEffect(() => {
        const group = groupRef.current;
        if (!group || !clonedScene) return;

        group.position.set(entity.x, entity.y, entity.z);
        group.quaternion.setFromEuler(new THREE.Euler(entity.rotX, entity.rotY, entity.rotZ));
        group.scale.setScalar(entity.scale);

        const mixer = new THREE.AnimationMixer(group);
        const actions: Record<string, THREE.AnimationAction> = {};
        const names: string[] = [];
        for (const clip of animations) {
            names.push(clip.name);
            actions[clip.name] = mixer.clipAction(clip);
        }
        const entry = createEntry(entity, groupRef, mixer, actions, names);

        if (names.length > 0) {
            const id = entity.animId >= 0 ? entity.animId : 0;
            const animName = names[id] ?? names[0];
            const action = actions[animName];
            if (action) {
                entry.currentAction = action;
                entry.currentAnimName = animName;
                action.reset().play();
            }
        }

        if (!(window as any).__entityVisuals) (window as any).__entityVisuals = new Map();
        (window as any).__entityVisuals.set(entity.id, group);
        registerEntity(entity.id, entry);

        return () => {
            mixer.stopAllAction();
            mixer.uncacheRoot(group);
            unregisterEntity(entity.id);
            (window as any).__entityVisuals?.delete(entity.id);
        };
    }, [entity.id, clonedScene]);

    const handleClick = useCallback((e: ThreeEvent<MouseEvent>) => {
        if (!onSelect) return;
        e.stopPropagation();
        onSelect(entity.id, e.nativeEvent.shiftKey || e.nativeEvent.ctrlKey);
    }, [onSelect, entity.id]);

    if (!clonedScene) return null;

    return (
        <group ref={groupRef} name={`entity-${entity.id}`} onClick={onSelect ? handleClick : undefined}>
            <primitive object={clonedScene} />
        </group>
    );
});

export const ModelGroup = memo(ModelGroupComponent);
