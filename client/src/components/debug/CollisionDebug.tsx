import { useMemo, memo, useRef } from 'react';
import * as THREE from 'three';
import type { EntityState } from '@/network/client/messageTypes';
import { useRenderStats } from '@/hooks/useRenderDebug';
import { resolveEntityHitboxHalfExtents, resolveEntityHitboxHalfExtents3D } from '@/network/client/animationHitboxes';
import { useEntityInterpolation } from '@/hooks/useEntityInterpolation';

const material = new THREE.LineBasicMaterial({
    color: 0xff6600,
    depthTest: true,
    transparent: true,
    opacity: 0.85,
});

const HitboxRect = memo(function HitboxRect({ entity }: { entity: EntityState }) {
    const groupRef = useRef<THREE.Group>(null);
    const { halfX: hx, halfY: halfHeight, halfZ: hz } = useMemo(() => resolveEntityHitboxHalfExtents3D(entity), [entity]);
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
                <lineSegments args={[edgesGeometry, material]} renderOrder={1000} />
            </group>
        </group>
    );
});

interface CollisionDebugProps {
    entities: Map<number, EntityState>;
}

export function CollisionDebug({ entities }: CollisionDebugProps) {
    const { showHitboxes } = useRenderStats();
    if (!showHitboxes) return null;

    const collidable: EntityState[] = [];
    for (const e of entities.values()) {
        const ext = resolveEntityHitboxHalfExtents(e);
        if (ext.halfX > 0 && ext.halfZ > 0) {
            collidable.push(e);
        }
    }

    return (
        <>
            {collidable.map(e => (
                <HitboxRect key={e.id} entity={e} />
            ))}
        </>
    );
}
