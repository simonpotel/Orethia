import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import type { EntityState } from '@/network/client/messageTypes';
import type { EffectState } from '@/store/stateTypes';
import * as THREE from 'three';

const GEOMETRY = new THREE.SphereGeometry(1, 8, 8);
const MATERIAL = new THREE.MeshStandardMaterial({
    color: "#8a2be2",
    emissive: "#ff00ff",
    emissiveIntensity: 5
});

const POSITIONS: [number, number, number][] = [...Array(5)].map((_, i) => [
    Math.cos(i) * 5, 
    Math.sin(i * 2) * 5, 
    Math.sin(i) * 5
]);

export function MagicEffect({ effect, entities }: { effect: EffectState, entities: Map<number, EntityState> }) {
    const groupRef = useRef<THREE.Group>(null);
    const targetEntity = effect.entityId !== -1 ? entities.get(effect.entityId) : null;

    useFrame(() => {
        if (!groupRef.current) return;
        const progress = (Date.now() / 1000 - effect.startTime) / effect.duration;
        
        if (targetEntity) {
            groupRef.current.position.set(targetEntity.x, targetEntity.y + 15, targetEntity.z);
        } else {
            groupRef.current.position.set(effect.x, effect.y + 15, effect.z);
        }
        
        groupRef.current.rotation.y += 0.1;
        groupRef.current.scale.setScalar(1 - Math.pow(progress, 2));
    });

    return (
        <group ref={groupRef}>
            {POSITIONS.map((pos, i) => (
                <mesh key={i} position={pos} geometry={GEOMETRY} material={MATERIAL} />
            ))}
        </group>
    );
}
