import { useMemo, memo } from 'react';
import * as THREE from 'three';
import type { EntityState } from '@/network/client/messageTypes';
import { useRenderStats } from '@/hooks/useRenderDebug';

const material = new THREE.LineBasicMaterial({
    color: 0xff6600,
    depthTest: true,
    transparent: true,
    opacity: 0.85,
});

const HitboxRect = memo(function HitboxRect({ entity }: { entity: EntityState }) {
    const geometry = useMemo(() => {
        const hx = entity.bbHalfX * entity.scale;
        const hz = entity.bbHalfZ * entity.scale;
        const pts = [
            new THREE.Vector3(-hx, 0, -hz),
            new THREE.Vector3( hx, 0, -hz),
            new THREE.Vector3( hx, 0,  hz),
            new THREE.Vector3(-hx, 0,  hz),
        ];
        return new THREE.BufferGeometry().setFromPoints(pts);
    }, [entity.bbHalfX, entity.bbHalfZ, entity.scale]);

    return (
        <group position={[entity.x, entity.y + 0.15, entity.z]} rotation={[0, entity.rotY, 0]}>
            <lineLoop args={[geometry, material]} renderOrder={1000} />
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
        if (e.collision && e.bbHalfX > 0 && e.bbHalfZ > 0) collidable.push(e);
    }

    return (
        <>
            {collidable.map(e => (
                <HitboxRect key={e.id} entity={e} />
            ))}
        </>
    );
}
