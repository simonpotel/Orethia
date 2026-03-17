import { memo } from 'react';
import * as THREE from 'three';
import { Sphere, Capsule, Box } from '@react-three/drei';
import type { EntityState } from '@/network/client/messageTypes';
import { useRenderStats } from '@/hooks/useRenderDebug';
import { HitboxDefinitions } from '@/game/collision/HitboxDefinitions';
import type { CollisionShape, Hurtbox, Hitbox } from '@/game/collision/CollisionTypes';

const hurtboxMaterial = new THREE.MeshBasicMaterial({
    color: 0x00ff00,
    transparent: true,
    opacity: 0.3,
    wireframe: true,
});

const hitboxMaterial = new THREE.MeshBasicMaterial({
    color: 0xff0000,
    transparent: true,
    opacity: 0.4,
    wireframe: true,
});

const ShapeRenderer = ({ shape }: { shape: CollisionShape & { isHitbox?: boolean } }) => {
    switch (shape.type) {
        case 'sphere':
            return (
                <Sphere args={[shape.radius, 16, 16]} position={shape.center}>
                    <meshBasicMaterial {...(shape.isHitbox ? hitboxMaterial : hurtboxMaterial)} />
                </Sphere>
            );
        case 'capsule':
            // Capsule in Three.js is centered. We need to calculate pos and rotation.
            const start = shape.start;
            const end = shape.end;
            const direction = new THREE.Vector3().subVectors(end, start);
            const height = direction.length();
            const center = new THREE.Vector3().addVectors(start, end).multiplyScalar(0.5);
            
            return (
                <Capsule args={[shape.radius, height, 4, 8]} position={center}>
                     <meshBasicMaterial {...(shape.isHitbox ? hitboxMaterial : hurtboxMaterial)} />
                </Capsule>
            );
        case 'aabb':
            const size = new THREE.Vector3().subVectors(shape.max, shape.min);
            const aabbCenter = new THREE.Vector3().addVectors(shape.min, shape.max).multiplyScalar(0.5);
            return (
                <Box args={[size.x, size.y, size.z]} position={aabbCenter}>
                    <meshBasicMaterial {...(shape.isHitbox ? hitboxMaterial : hurtboxMaterial)} />
                </Box>
            );
        default:
            return null;
    }
};

const EntityCollisionDebug = memo(function EntityCollisionDebug({ entity }: { entity: EntityState }) {
    const def = HitboxDefinitions[entity.modelPath];
    if (!def) return null;

    const activeHitboxes = def.hitboxes[entity.animId] || [];

    return (
        <group 
            position={[entity.x, entity.y, entity.z]} 
            rotation={[entity.rotX, entity.rotY, entity.rotZ]} 
            scale={entity.scale/6.4}
        >
            {/* Hurtboxes (always green) */}
            {def.hurtboxes.map((hb: Hurtbox) => (
                <group key={hb.id} position={hb.localOffset}>
                    <ShapeRenderer shape={{ ...hb.shape, isHitbox: false } as any} />
                </group>
            ))}
            {/* Hitboxes (red, only if active/anim matches) */}
            {activeHitboxes.map((hb: Hitbox) => (
                <group key={hb.id} position={hb.localOffset}>
                    <ShapeRenderer shape={{ ...hb.shape, isHitbox: true } as any} />
                </group>
            ))}
        </group>
    );
});

interface CollisionDebugProps {
    entities: Map<number, EntityState>;
}

export function CollisionDebug({ entities }: CollisionDebugProps) {
    const { showHitboxes } = useRenderStats();
    if (!showHitboxes) return null;

    return (
        <>
            {Array.from(entities.values()).map(e => (
                <EntityCollisionDebug key={e.id} entity={e} />
            ))}
        </>
    );
}
