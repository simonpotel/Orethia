import { useLayoutEffect, useRef, useMemo, memo, useEffect, useState, useCallback } from 'react';
import { useGLTF, useAnimations } from '@react-three/drei';
import * as THREE from 'three';
import { clone as cloneSkeleton } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { useEntityInterpolation } from '@/hooks/useEntityInterpolation';
import type { EntityState } from '@/network/client/messageTypes';
import type { ModelGroupProps, MeshData } from '@/components/game/entities/modelTypes';
import { FireLight } from '@/components/game/entities/FireLight';
import { Smoke } from '@/components/game/entities/Smoke';
import { useFrame, useThree } from '@react-three/fiber';
import { game } from '@/store/gameStore';
import type { ThreeEvent } from '@react-three/fiber';
import { setModelRuntimeHalfExtents } from '@/network/client/runtimeHitboxMetrics';

// objets temporaires réutilisés pour éviter les allocations mémoire à chaque frame
// (garbage collector = lag spikes)
const tempMatrix = new THREE.Matrix4();
const tempInstanceMatrix = new THREE.Matrix4();
const tempPosition = new THREE.Vector3();
const tempRotation = new THREE.Euler();
const tempQuaternion = new THREE.Quaternion();
const tempScale = new THREE.Vector3();

//audio
const raycaster = new THREE.Raycaster();
const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const targetPoint = new THREE.Vector3();

function ModelGroupComponent({ modelPath, entities, onSelect, onMeshCount }: ModelGroupProps) {
    const { scene, animations } = useGLTF(`/models/${modelPath}`);
    const { camera } = useThree();
    const pathLower = modelPath.toLowerCase();
    const isCamp = pathLower.includes('camp');

    // audio fire
    const audioRef = useRef<HTMLAudioElement | null>(null);

    useEffect(() => {
        if (!isCamp) return;

        const audio = new Audio('/audio/sfx/fire.mp3');
        audio.loop = true;
        audio.volume = 0;

        audio.play().catch(() => { });
        audioRef.current = audio;

        return () => {
            if (audioRef.current) {
                audioRef.current.pause();
                audioRef.current = null;
            }
        };
    }, [isCamp]);

    useFrame(() => {
        if (!isCamp || !audioRef.current) return;

        // zoom
        const currentZoom = (camera as THREE.OrthographicCamera).zoom || 20;
        const minZoom = 5;
        const maxZoom = 60;
        // commence que si le zoom est > 30%
        const zoomT = Math.max(0, Math.min(1, (currentZoom - minZoom) / (maxZoom - minZoom)));

        // trouve le feu le plus proche
        raycaster.setFromCamera(new THREE.Vector2(0, 0), camera);
        raycaster.ray.intersectPlane(groundPlane, targetPoint);

        let minDistSq = Infinity;
        // trouve le feu le plus proche
        // Ne pas tout vérifier s'il y en a trop ? Généralement acceptable pour les camps (<100)
        for (const e of entities) {
            const dx = e.x - targetPoint.x;
            const dz = e.z - targetPoint.z;
            const dSq = dx * dx + dz * dz;
            if (dSq < minDistSq) minDistSq = dSq;
        }

        // diminution de volume avec la distance
        const maxHearDist = 25;
        const dist = Math.sqrt(minDistSq);
        const distFactor = Math.max(0, 1 - (dist / maxHearDist));

        const volumeZoom = Math.pow(zoomT, 2);

        const globalSfx = game.state.options.sfxVolume / 100;

        audioRef.current.volume = Math.min(1, volumeZoom * distFactor * globalSfx * 1.2);
    });

    // sépare les entités statiques (instanced) des animées/mouvantes (clonées individuellement)

    // une entité est dynamique si elle a une animation OU une vélocité (mouvement en cours)
    const { staticEntities, animatedEntities } = useMemo(() => {
        const staticList: EntityState[] = [];
        const animatedList: EntityState[] = [];
        const len = entities.length;
        for (let i = 0; i < len; i++) {
            const e = entities[i];
            const isMoving = e.velX !== 0 || e.velY !== 0 || e.velZ !== 0;
            if (e.animId < 0 && !isMoving) staticList.push(e);
            else animatedList.push(e);
        }
        return { staticEntities: staticList, animatedEntities: animatedList };
    }, [entities]);

    // extrait les meshes du modèle pour créer des instances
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
                    matrixWorld: mesh.matrixWorld.clone()
                });
            }
        });
        return result;
    }, [scene]);

    const modelHalfExtents = useMemo(() => {
        scene.updateMatrixWorld(true);
        const box = new THREE.Box3().setFromObject(scene);
        if (box.isEmpty()) {
            return { halfX: 0, halfY: 0, halfZ: 0 };
        }
        const size = new THREE.Vector3();
        box.getSize(size);
        return {
            halfX: size.x * 0.5,
            halfY: size.y * 0.5,
            halfZ: size.z * 0.5,
        };
    }, [scene]);

    const modelAnimationHalfExtents = useMemo(() => {
        const out: Record<string, { halfX: number; halfY?: number; halfZ: number }> = {};

        if (animations.length === 0) return out;

        const probeScene = cloneSkeleton(scene);
        const mixer = new THREE.AnimationMixer(probeScene);
        const probeBox = new THREE.Box3();
        const probeSize = new THREE.Vector3();

        for (let i = 0; i < animations.length; i++) {
            const clip = animations[i];
            const action = mixer.clipAction(clip);
            action.reset();
            action.enabled = true;
            action.play();

            const duration = Math.max(clip.duration, 0);
            const samples = duration > 0 ? 12 : 1;

            let maxHalfX = 0;
            let maxHalfY = 0;
            let maxHalfZ = 0;

            for (let s = 0; s < samples; s++) {
                const t = duration > 0 ? (duration * s) / (samples - 1) : 0;
                mixer.setTime(t);
                probeScene.updateMatrixWorld(true);
                probeBox.setFromObject(probeScene);
                if (probeBox.isEmpty()) continue;

                probeBox.getSize(probeSize);
                maxHalfX = Math.max(maxHalfX, probeSize.x * 0.5);
                maxHalfY = Math.max(maxHalfY, probeSize.y * 0.5);
                maxHalfZ = Math.max(maxHalfZ, probeSize.z * 0.5);
            }

            action.stop();

            out[String(i)] = {
                halfX: maxHalfX || modelHalfExtents.halfX,
                halfY: maxHalfY || modelHalfExtents.halfY,
                halfZ: maxHalfZ || modelHalfExtents.halfZ,
            };
        }

        mixer.stopAllAction();
        return out;
    }, [animations, modelHalfExtents]);

    const meshRefs = useRef<THREE.InstancedMesh[]>([]);
    const staticCountRef = useRef(0);

    useEffect(() => {
        if (onMeshCount) onMeshCount(modelPath, meshes.length);
        // Log pour identifier les modèles "lourds"
        if (meshes.length > 3) {
            console.warn(`[Perf] ${modelPath}: ${meshes.length} meshes × ${staticEntities.length} instances = ${meshes.length * Math.max(staticEntities.length, 1)} draw calls`);
        }
        setModelRuntimeHalfExtents(modelPath, {
            ...modelHalfExtents,
            animations: modelAnimationHalfExtents,
        });
    }, [modelPath, meshes.length, onMeshCount, staticEntities.length, modelHalfExtents, modelAnimationHalfExtents]);

    // useLayoutEffect pour synchroniser les matrices AVANT le rendu
    // (évite le flash visuel d'entités mal positionnées)
    useLayoutEffect(() => {
        const count = staticEntities.length;
        const meshArr = meshRefs.current;
        const meshLen = meshArr.length;

        for (let m = 0; m < meshLen; m++) {
            const mesh = meshArr[m];
            if (!mesh) continue;

            mesh.count = count;

            // met à jour la matrice de chaque instance
            const meshData = meshes[m];
            for (let i = 0; i < count; i++) {
                const e = staticEntities[i];
                tempPosition.set(e.x, e.y, e.z);
                tempRotation.set(e.rotX, e.rotY, e.rotZ);
                tempQuaternion.setFromEuler(tempRotation);
                tempScale.set(e.scale, e.scale, e.scale);
                tempInstanceMatrix.compose(tempPosition, tempQuaternion, tempScale);
                // applique la transformation originale du mesh puis celle de l'instance
                tempMatrix.copy(tempInstanceMatrix).multiply(meshData.matrixWorld);
                mesh.setMatrixAt(i, tempMatrix);
            }

            mesh.instanceMatrix.needsUpdate = true;
        }

        // recalcule le bounding sphere seulement si le nombre change
        if (count > 0 && count !== staticCountRef.current) {
            for (let m = 0; m < meshLen; m++) {
                meshArr[m]?.computeBoundingSphere();
            }
            staticCountRef.current = count;
        }
    }, [staticEntities]);

    // maxInstances: capacité max du buffer d'instances (au moins 1)
    const maxInstances = useMemo(() => Math.max(staticEntities.length, 1), [staticEntities.length]);
    const hasFireLight = pathLower.includes('camp') || pathLower.includes('lamp');

    // handler de clic mémorisé pour éviter de recréer la fonction à chaque render
    const handleStaticClick = useCallback((e: ThreeEvent<MouseEvent>) => {
        if (!onSelect) return;
        e.stopPropagation();
        const instanceId = e.instanceId;
        if (instanceId !== undefined && staticEntities[instanceId]) {
            onSelect(staticEntities[instanceId].id);
        }
    }, [onSelect, staticEntities]);

    return (
        <group>
            {hasFireLight && entities.map(entity => (
                <group key={`effects-${entity.id}`}>
                    <FireLight
                        x={entity.x}
                        y={entity.y}
                        z={entity.z}
                        type={pathLower.includes('lamp') ? 'lamp' : 'camp'}
                    />
                    {pathLower.includes('camp') && (
                        <Smoke
                            x={entity.x}
                            y={entity.y + 1}
                            z={entity.z}
                        />
                    )}
                </group>
            ))}

            {/* instancedMesh = un seul draw call pour toutes les entités statiques du même modèle */}
            {/* castShadow pour ombres statiques (optimisé car instanced) */}
            {meshes.map((meshData, index) => (
                <instancedMesh
                    key={index}
                    ref={(el) => { if (el) meshRefs.current[index] = el; }}
                    args={[meshData.geometry, meshData.material, maxInstances]}
                    frustumCulled={true}
                    matrixAutoUpdate={false}
                    castShadow
                    onClick={onSelect ? handleStaticClick : undefined}
                />
            ))}

            {/* les entités animées nécessitent chacune leur propre squelette */}
            {animatedEntities.map((entity) => (
                <AnimatedInstance
                    key={entity.id}
                    entity={entity}
                    scene={scene}
                    animations={animations}
                    onSelect={onSelect}
                />
            ))}
        </group>
    );
}

interface AnimatedInstanceProps {
    entity: EntityState;
    scene: THREE.Group;
    animations: THREE.AnimationClip[];
    onSelect?: (id: number) => void;
}

// composant mémorisé pour éviter les re-renders inutiles des entités animées
const AnimatedInstance = memo(function AnimatedInstance({ entity, scene, animations, onSelect }: AnimatedInstanceProps) {
    const groupRef = useRef<THREE.Group>(null);
    const [localAnimId, setLocalAnimId] = useState(entity.animId);

    // cloneSkeleton: crée une copie du modèle avec son propre squelette
    // nécessaire car chaque entité animée doit pouvoir jouer des animations indépendamment
    // on active castShadow pour les ombres dynamiques
    const clonedScene = useMemo(() => {
        const clone = cloneSkeleton(scene);
        clone.traverse((obj) => {
            if ((obj as THREE.Mesh).isMesh) {
                obj.frustumCulled = true;
                obj.castShadow = true;
            }
        });
        return clone;
    }, [scene]);

    const { actions, names } = useAnimations(animations, groupRef);

    useEffect(() => {
        setLocalAnimId(entity.animId);
    }, [entity.animId, entity.destX, entity.destZ]);

    // gestion des animations avec fade in/out pour transitions fluides
    useEffect(() => {
        if (names.length === 0 || localAnimId < 0) return;
        const animName = names[localAnimId] || names[0];
        const action = actions[animName];
        if (action) {
            action.reset().fadeIn(0.2).play();
            return () => { action.fadeOut(0.2); };
        }
    }, [localAnimId, actions, names]);

    const handleArrival = useCallback((finalAnimId: number) => setLocalAnimId(finalAnimId), []);
    const handleAnimChange = useCallback((newAnimId: number) => setLocalAnimId(newAnimId), []);

    useEntityInterpolation({ entity, groupRef, onArrival: handleArrival, onAnimChange: handleAnimChange });

    const handleClick = useCallback((e: ThreeEvent<MouseEvent>) => {
        if (!onSelect) return;
        e.stopPropagation();
        onSelect(entity.id);
    }, [onSelect, entity.id]);

    return (
        <group ref={groupRef} onClick={onSelect ? handleClick : undefined}>
            <primitive object={clonedScene} />
        </group>
    );
});

export const ModelGroup = memo(ModelGroupComponent);
