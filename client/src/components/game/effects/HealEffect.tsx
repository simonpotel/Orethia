import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { MeshDistortMaterial } from '@react-three/drei';
import type { EntityState } from '@/network/client/messageTypes';
import type { EffectState } from '@/store/stateTypes';
import * as THREE from 'three';

const GEOMETRY = new THREE.SphereGeometry(1, 32, 32);

export function HealEffect({ effect, entities }: { effect: EffectState, entities: Map<number, EntityState> }) {
    const meshRef = useRef<THREE.Mesh>(null);
    const targetEntity = effect.entityId !== -1 ? entities.get(effect.entityId) : null;
    
    useFrame(() => {
        if (!meshRef.current) return;
        
        const now = Date.now() / 1000;
        const progress = (now - effect.startTime) / effect.duration;
        
        if (targetEntity) {
            meshRef.current.position.set(targetEntity.x, targetEntity.y + 10, targetEntity.z);
        } else {
            meshRef.current.position.set(effect.x, effect.y, effect.z);
        }
        
        const scale = 8 + Math.sin(progress * Math.PI) * 4;
        meshRef.current.scale.set(scale, scale, scale);
        
        if (meshRef.current.material instanceof THREE.Material) {
            meshRef.current.material.opacity = Math.sin(progress * Math.PI) * 0.4;
        }
    });

    return (
        <mesh ref={meshRef} geometry={GEOMETRY}>
            <MeshDistortMaterial
                color="#3b82f6"
                transparent
                distort={0.4}
                speed={4}
                roughness={0}
                metalness={0.5}
            />
        </mesh>
    );
}
