import { memo, useRef } from 'react';
import * as THREE from 'three';
import type { EntityState } from '@/network/client/messageTypes';
import { useRenderStats } from '@/hooks/useRenderDebug';
import { useEntityInterpolation } from '@/hooks/useEntityInterpolation';
import { useFrame } from '@react-three/fiber';

const material = new THREE.LineBasicMaterial({
    color: 0xff6600,
    depthTest: true,
    transparent: true,
    opacity: 0.85,
});

const HitboxRect = memo(function HitboxRect({ entity }: { entity: EntityState }) {
    const groupRef = useRef<THREE.Group>(null);
    const offsetRef = useRef<THREE.Group>(null);
    const lineRef = useRef<THREE.LineSegments>(null);
    const lastHX = useRef(0);
    const lastHY = useRef(0);
    const lastHZ = useRef(0);

    useEntityInterpolation({ entity, groupRef, applyScale: false });

    useFrame(() => {
        if (!offsetRef.current || !lineRef.current) return;

        const hx = entity.bbHalfX;
        const hy = entity.bbHalfY;
        const hz = entity.bbHalfZ;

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
                <lineSegments ref={lineRef} args={[new THREE.BufferGeometry(), material]} renderOrder={1000} />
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
        const hx = e.bbHalfX;
        const hz = e.bbHalfZ;
        if (hx > 0 && hz > 0) collidable.push(e);
    }

    return (
        <>
            {collidable.map(e => (
                <HitboxRect key={e.id} entity={e} />
            ))}
        </>
    );
}
