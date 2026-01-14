import { useLayoutEffect, useRef, useMemo, memo, useEffect, useState, useCallback } from 'react';
import { useGLTF, useAnimations } from '@react-three/drei';
import * as THREE from 'three';
import { clone as cloneSkeleton } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { matrix, position, rotation, quaternion, scale } from '@/components/game/entities/entityUtils';
import { useEntityInterpolation } from '@/hooks/useEntityInterpolation';
import type { EntityState } from '@/network/client/messageTypes';
import type { ModelGroupProps, MeshData } from '@/components/game/entities/modelTypes';
import { FireLight } from '@/components/game/entities/FireLight';

function ModelGroupComponent({ modelPath, entities, onSelect, onMeshCount }: ModelGroupProps) {
    const { scene, animations } = useGLTF(`/models/${modelPath}`);

    const { staticEntities, animatedEntities } = useMemo(() => {
        const staticList: EntityState[] = [];
        const animatedList: EntityState[] = [];
        for (let i = 0; i < entities.length; i++) {
            if (entities[i].animId < 0) staticList.push(entities[i]);
            else animatedList.push(entities[i]);
        }
        return { staticEntities: staticList, animatedEntities: animatedList };
    }, [entities]);

    const meshes = useMemo(() => {
        const result: MeshData[] = [];
        scene.traverse((obj) => {
            if ((obj as THREE.Mesh).isMesh) {
                const mesh = obj as THREE.Mesh;
                // On garde name pour le FireLight exclusion des ombres
                result.push({ name: mesh.name, geometry: mesh.geometry, material: mesh.material });
            }
        });
        return result;
    }, [scene]);

    // rapporte le nombre de meshes au parent
    useEffect(() => {
        if (onMeshCount) {
            onMeshCount(modelPath, meshes.length);
        }
    }, [modelPath, meshes.length, onMeshCount]);

    const meshRefs = useRef<THREE.InstancedMesh[]>([]);

    useLayoutEffect(() => {
        const count = staticEntities.length;
        meshRefs.current.forEach((mesh) => {
            if (!mesh) return;
            mesh.count = count;
            for (let i = 0; i < count; i++) {
                const e = staticEntities[i];
                position.set(e.x, e.y, e.z);
                rotation.set(e.rotX, e.rotY, e.rotZ);
                quaternion.setFromEuler(rotation);
                scale.set(e.scale, e.scale, e.scale);
                matrix.compose(position, quaternion, scale);
                mesh.setMatrixAt(i, matrix);
            }
            mesh.instanceMatrix.needsUpdate = true;
            if (count > 0) mesh.computeBoundingSphere();
        });
    }, [staticEntities]);

    const maxInstances = useMemo(() => Math.max(staticEntities.length, 1), [staticEntities.length]);

    // Détection si c'est un feu de camp pour ajouter la lumière
    const isCampfire = modelPath.toLowerCase().includes('camp');

    return (
        <group>
            {isCampfire && entities.map(entity => (
                <FireLight
                    key={`fire-${entity.id}`}
                    x={entity.x}
                    y={entity.y}
                    z={entity.z}
                />
            ))}

            {meshes.length > 0 && meshes.map((meshData, index) => {
                const isFireMesh = isCampfire && (meshData.name.toLowerCase().includes('fire') || meshData.name.toLowerCase().includes('flame'));

                return (
                    <instancedMesh
                        key={index}
                        ref={(el) => { if (el) meshRefs.current[index] = el; }}
                        args={[meshData.geometry, meshData.material, maxInstances]}
                        frustumCulled={true}
                        matrixAutoUpdate={false}
                        castShadow={!isFireMesh} // Disable shadows for fire mesh so light can escape
                        receiveShadow
                        onClick={onSelect ? (e) => {
                            e.stopPropagation();
                            const instanceId = e.instanceId;
                            if (instanceId !== undefined && staticEntities[instanceId]) {
                                onSelect(staticEntities[instanceId].id);
                            }
                        } : undefined}
                    />
                );
            })}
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

const AnimatedInstance = memo(function AnimatedInstance({ entity, scene, animations, onSelect }: AnimatedInstanceProps) {
    const groupRef = useRef<THREE.Group>(null);
    const entityRef = useRef(entity);
    entityRef.current = entity;

    const [localAnimId, setLocalAnimId] = useState(entity.animId);

    const clonedScene = useMemo(() => {
        const clone = cloneSkeleton(scene);
        clone.traverse((obj) => {
            if ((obj as THREE.Mesh).isMesh) {
                obj.frustumCulled = true;
                obj.castShadow = true;
                obj.receiveShadow = true;
            }
        });
        return clone;
    }, [scene]);

    const { actions, names } = useAnimations(animations, groupRef);

    useEffect(() => {
        setLocalAnimId(entity.animId);
    }, [entity.animId, entity.destX, entity.destZ]);

    useEffect(() => {
        if (names.length === 0 || localAnimId < 0) return;
        const animName = names[localAnimId] || names[0];
        const action = actions[animName];
        if (action) {
            action.reset().fadeIn(0.2).play();
            return () => { action.fadeOut(0.2); };
        }
    }, [localAnimId, actions, names]);

    const handleArrival = useCallback((finalAnimId: number) => {
        setLocalAnimId(finalAnimId);
    }, []);

    const handleAnimChange = useCallback((newAnimId: number) => {
        setLocalAnimId(newAnimId);
    }, []);

    // on passe handleAnimChange pour que useFrame puisse déclencher le changement d'anim
    useEntityInterpolation({ entity, groupRef, onArrival: handleArrival, onAnimChange: handleAnimChange });

    return (
        <group
            ref={groupRef}
            onClick={onSelect ? (e) => {
                e.stopPropagation();
                onSelect(entity.id);
            } : undefined}
        >
            <primitive object={clonedScene} />
        </group>
    );
});


export const ModelGroup = memo(ModelGroupComponent, (prev, next) => {
    if (prev.modelPath !== next.modelPath) return false;
    if (prev.entities.length !== next.entities.length) return false;
    for (let i = 0; i < prev.entities.length; i++) {
        if (prev.entities[i] !== next.entities[i]) return false;
    }
    return true;
});
