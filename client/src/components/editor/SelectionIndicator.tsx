import { useRef } from 'react';
import * as THREE from 'three';
import type { EntityState } from '@/network/client/messageTypes';
import { resolveHitbox3D } from '@/components/game/entities/hitbox';
import { useEntityInterpolation } from '@/hooks/useEntityInterpolation';
import { useFrame } from '@react-three/fiber';

const selectionMaterial = new THREE.LineBasicMaterial({
    color: 0x3b82f6,
    transparent: true,
    opacity: 0.95,
});

interface SelectionIndicatorProps {
    entity: EntityState;
}

export function SelectionIndicator({ entity }: SelectionIndicatorProps) {
    const groupRef = useRef<THREE.Group>(null);
    const offsetRef = useRef<THREE.Group>(null);
    const lineRef = useRef<THREE.LineSegments>(null);
    const lastHX = useRef(0);
    const lastHY = useRef(0);
    const lastHZ = useRef(0);

    useEntityInterpolation({ entity, groupRef, applyScale: false });

    useFrame(() => {
        if (!offsetRef.current || !lineRef.current) return;

        const { halfX: hx, halfY: hy, halfZ: hz } = resolveHitbox3D(entity);

        if (hx <= 0 || hz <= 0 || hy <= 0) {
            lineRef.current.visible = false;
            return;
        }

        lineRef.current.visible = true;
        offsetRef.current.position.y = hy + 0.05;

        if (hx !== lastHX.current || hy !== lastHY.current || hz !== lastHZ.current) {
            lastHX.current = hx;
            lastHY.current = hy;
            lastHZ.current = hz;
            const box = new THREE.BoxGeometry(hx * 2, hy * 2, hz * 2);
            const edges = new THREE.EdgesGeometry(box);
            lineRef.current.geometry.dispose();
            lineRef.current.geometry = edges;
            box.dispose();
        }
    });

    return (
        <group ref={groupRef} position={[entity.x, entity.y, entity.z]} rotation={[entity.rotX, entity.rotY, entity.rotZ]}>
            <group ref={offsetRef}>
                <lineSegments ref={lineRef} args={[new THREE.BufferGeometry(), selectionMaterial]} renderOrder={1001} />
            </group>
        </group>
    );
}
