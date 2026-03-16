import { useMemo, memo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import type { EntityState } from '@/network/client/messageTypes';

const hitboxMaterial = new THREE.LineBasicMaterial({
    color: 0x00ff00,
    depthTest: true,
    transparent: true,
    opacity: 0.6,
    linewidth: 2,
});

interface EntityHitboxProps {
    entity: EntityState;
}

const EntityHitbox = memo(function EntityHitbox({ entity }: EntityHitboxProps) {
    const { scene } = useThree();
    const lineSegmentsRef = useRef<THREE.LineSegments>(null);
    const lastUpdateFrame = useRef(0);

    const geometry = useMemo(() => {
        const points = new Array(8).fill(null).map(() => new THREE.Vector3());
        const indices = [
            0, 1, 1, 2, 2, 3, 3, 0,
            4, 5, 5, 6, 6, 7, 7, 4,
            0, 4, 1, 5, 2, 6, 3, 7,
        ];
        const geom = new THREE.BufferGeometry().setFromPoints(points);
        geom.setIndex(indices);
        return geom;
    }, []);

    useFrame((state) => {
        if (!lineSegmentsRef.current) return;

        const currentFrame = state.clock.elapsedTime * 60;
        if (currentFrame - lastUpdateFrame.current < 2) return;
        lastUpdateFrame.current = currentFrame;

        const box = new THREE.Box3();
        let foundObjects = false;

        scene.traverse((obj) => {
            const mesh = obj as THREE.Mesh;
            if (!mesh.isMesh || !mesh.geometry || !mesh.visible) return;

            const worldPos = new THREE.Vector3();
            mesh.getWorldPosition(worldPos);

            const dx = Math.abs(worldPos.x - entity.x);
            const dy = Math.abs(worldPos.y - entity.y);
            const dz = Math.abs(worldPos.z - entity.z);

            if (dx < 10 * entity.scale && dy < 10 * entity.scale && dz < 10 * entity.scale) {
                mesh.updateMatrixWorld(true);
                const geomBox = new THREE.Box3();
                const posAttr = mesh.geometry.attributes.position as THREE.BufferAttribute;
                if (posAttr) {
                    geomBox.setFromBufferAttribute(posAttr);
                    geomBox.applyMatrix4(mesh.matrixWorld);
                    box.union(geomBox);
                    foundObjects = true;
                }
            }
        });

        if (!foundObjects || box.isEmpty()) return;

        const min = box.min;
        const max = box.max;

        const positions = geometry.attributes.position.array as Float32Array;

        positions[0] = min.x; positions[1] = min.y; positions[2] = min.z;
        positions[3] = max.x; positions[4] = min.y; positions[5] = min.z;
        positions[6] = max.x; positions[7] = min.y; positions[8] = max.z;
        positions[9] = min.x; positions[10] = min.y; positions[11] = max.z;

        positions[12] = min.x; positions[13] = max.y; positions[14] = min.z;
        positions[15] = max.x; positions[16] = max.y; positions[17] = min.z;
        positions[18] = max.x; positions[19] = max.y; positions[20] = max.z;
        positions[21] = min.x; positions[22] = max.y; positions[23] = max.z;

        geometry.attributes.position.needsUpdate = true;
        geometry.computeBoundingSphere();
    });

    return (
        <lineSegments
            ref={lineSegmentsRef}
            geometry={geometry}
            material={hitboxMaterial}
            renderOrder={999}
        />
    );
});

interface HitboxVisualizerProps {
    entities: Map<number, EntityState>;
    enabled?: boolean;
}

export function HitboxVisualizer({ entities, enabled = true }: HitboxVisualizerProps) {
    if (!enabled) return null;

    const entitiesList = Array.from(entities.values());

    return (
        <>
            {entitiesList.map(entity => (
                <EntityHitbox key={entity.id} entity={entity} />
            ))}
        </>
    );
}
