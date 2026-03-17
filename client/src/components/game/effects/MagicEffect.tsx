import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import type { EntityState } from '@/network/client/messageTypes';
import type { EffectState } from '@/store/stateTypes';
import * as THREE from 'three';

const GEOMETRY = new THREE.RingGeometry(3, 5, 8);
const MATERIAL = new THREE.MeshBasicMaterial({
    color: "#8a2be2",
    transparent: true,
    opacity: 0.6,
    side: THREE.DoubleSide
});

export function MagicEffect({ effect, entities }: { effect: EffectState, entities: Map<number, EntityState> }) {
    const meshRef = useRef<THREE.Mesh>(null);
    const targetEntity = effect.entityId !== -1 ? entities.get(effect.entityId) : null;

    useFrame(() => {
        if (!meshRef.current) return;
        const progress = (Date.now() / 1000 - effect.startTime) / effect.duration;
        
        if (targetEntity) {
            meshRef.current.position.set(targetEntity.x, targetEntity.y + 15, targetEntity.z);
        } else {
            meshRef.current.position.set(effect.x, effect.y + 15, effect.z);
        }
        
        meshRef.current.rotation.y += 0.1;
        meshRef.current.rotation.x = Math.PI * 0.5;
        const scale = 1 - Math.pow(progress, 2);
        meshRef.current.scale.set(scale, scale, scale);
        
        if (meshRef.current.material instanceof THREE.Material) {
            meshRef.current.material.opacity = (1 - progress) * 0.6;
        }
    });

    return (
        <mesh ref={meshRef} geometry={GEOMETRY} material={MATERIAL} />
    );
}
