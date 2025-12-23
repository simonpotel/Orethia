import { useLayoutEffect, useRef, useMemo, memo } from 'react';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { matrix, position, rotation, quaternion, scale } from '@/components/game/entities/entityUtils';
import type { ModelGroupProps, MeshData } from '@/components/game/entities/modelTypes';

function ModelGroupComponent({ modelPath, entities, onSelect }: ModelGroupProps) {
    const { scene } = useGLTF(`/models/${modelPath}`);

    const meshes = useMemo(() => {
        const result: MeshData[] = [];
        scene.traverse((obj) => {
            if ((obj as THREE.Mesh).isMesh) {
                const mesh = obj as THREE.Mesh;
                result.push({
                    geometry: mesh.geometry,
                    material: mesh.material,
                });
            }
        });
        return result;
    }, [scene]);

    const autoScale = useMemo(() => {
        const box = new THREE.Box3().setFromObject(scene);
        const size = box.getSize(new THREE.Vector3());
        const maxDim = Math.max(size.x, size.y, size.z);
        return maxDim > 0.01 ? 2 / maxDim : 1;
    }, [scene]);

    const meshRefs = useRef<THREE.InstancedMesh[]>([]);

    useLayoutEffect(() => {
        const count = entities.length;
        if (count === 0) return;

        meshRefs.current.forEach((mesh) => {
            if (!mesh) return;
            for (let i = 0; i < count; i++) {
                const e = entities[i];
                position.set(e.x, e.y, e.z);
                rotation.set(e.rotX || 0, e.rotY, e.rotZ || 0);
                quaternion.setFromEuler(rotation);
                const s = e.scale * autoScale;
                scale.set(s, s, s);
                matrix.compose(position, quaternion, scale);
                mesh.setMatrixAt(i, matrix);
            }
            mesh.instanceMatrix.needsUpdate = true;
            mesh.computeBoundingSphere();
        });
    }, [entities, autoScale]);

    if (meshes.length === 0) return null;

    return (
        <group>
            {meshes.map((meshData, index) => (
                <instancedMesh
                    key={index}
                    ref={(el) => { if (el) meshRefs.current[index] = el; }}
                    args={[meshData.geometry, meshData.material, entities.length]}
                    frustumCulled={true}
                    matrixAutoUpdate={false}
                    castShadow
                    receiveShadow
                    onClick={(e) => {
                        if (onSelect) {
                            e.stopPropagation();
                            const instanceId = e.instanceId;
                            if (instanceId !== undefined && entities[instanceId]) {
                                onSelect(entities[instanceId].id);
                            }
                        }
                    }}
                />
            ))}
        </group>
    );
}

export const ModelGroup = memo(ModelGroupComponent, (prev, next) => {
    if (prev.modelPath !== next.modelPath) return false;
    if (prev.entities.length !== next.entities.length) return false;
    for (let i = 0; i < prev.entities.length; i++) {
        if (prev.entities[i] !== next.entities[i]) return false;
    }
    return true;
});
