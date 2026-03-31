import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import type { EntityState } from '@/network/client/messageTypes';
import type { EffectState } from '@/store/stateTypes';
import * as THREE from 'three';

const GEOMETRY = new THREE.SphereGeometry(3, 6, 6);
const MATERIAL = new THREE.MeshBasicMaterial({
    color: "#32cd32",
    transparent: true,
    opacity: 0.5
});

export function PoisonEffect({ effect, entities }: { effect: EffectState, entities: Map<number, EntityState> }) {
    const meshRef = useRef<THREE.Mesh>(null);
    const targetEntity = effect.entityId !== -1 ? entities.get(effect.entityId) : null;

    useFrame(() => {
        if (!meshRef.current) return;
        const progress = (Date.now() / 1000 - effect.startTime) / effect.duration;
        
        if (targetEntity) {
            meshRef.current.position.set(targetEntity.x, targetEntity.y + 5 + progress * 8, targetEntity.z);
        } else {
            meshRef.current.position.set(effect.x, effect.y + 5 + progress * 8, effect.z);
        }
        
        const scale = 1 + progress * 1.5;
        meshRef.current.scale.set(scale, scale, scale);
        
        if (meshRef.current.material instanceof THREE.Material) {
            meshRef.current.material.opacity = (1 - progress) * 0.5;
        }
    });

    return (
        <mesh ref={meshRef} geometry={GEOMETRY} material={MATERIAL} />
    );
}
