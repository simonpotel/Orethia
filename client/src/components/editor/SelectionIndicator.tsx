// indicateur de sélection 3D aligné sur la hitbox

import { useMemo } from 'react';
import { useRef } from 'react';
import * as THREE from 'three';
import type { EntityState } from '@/network/client/messageTypes';
import { resolveEntityHitboxHalfExtents3D } from '@/network/client/animationHitboxes';
import { useEntityInterpolation } from '@/hooks/useEntityInterpolation';

interface SelectionIndicatorProps {
    entity: EntityState;
}

export function SelectionIndicator({ entity }: SelectionIndicatorProps) {
    const groupRef = useRef<THREE.Group>(null);
    const { halfX, halfY: halfHeight, halfZ } = resolveEntityHitboxHalfExtents3D(entity);
    const hx = halfX;
    const hz = halfZ;

    if (hx <= 0 || hz <= 0 || halfHeight <= 0) return null;

    useEntityInterpolation({ entity, groupRef, applyScale: false });

    const boxGeometry = useMemo(
        () => new THREE.BoxGeometry(hx * 2, halfHeight * 2, hz * 2),
        [hx, hz, halfHeight],
    );

    const edgesGeometry = useMemo(
        () => new THREE.EdgesGeometry(boxGeometry),
        [boxGeometry],
    );

    return (
        <group ref={groupRef} position={[entity.x, entity.y, entity.z]}>
            <group position={[0, halfHeight + 0.05, 0]}>
                <lineSegments args={[edgesGeometry]} renderOrder={1001}>
                    <lineBasicMaterial color="#3b82f6" transparent opacity={0.95} />
                </lineSegments>
            </group>
        </group>
    );
}
