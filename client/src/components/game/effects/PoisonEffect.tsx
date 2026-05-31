import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import type { EntityState } from '@/network/client/messageTypes';
import type { EffectState } from '@/store/stateTypes';
import * as THREE from 'three';

const GEOMETRY = new THREE.SphereGeometry(3, 6, 6);

export function PoisonEffect({ effect, entities }: { effect: EffectState, entities: Map<number, EntityState> }) {
    const meshRef = useRef<THREE.Mesh>(null);
    const targetEntity = effect.entityId !== -1 ? entities.get(effect.entityId) : null;
    const material = useMemo(() => new THREE.MeshBasicMaterial({
        color: '#32cd32',
        transparent: true,
        opacity: 0.5,
        depthWrite: false,
    }), []);

    useEffect(() => {
        return () => material.dispose();
    }, [material]);

    useFrame(() => {
        if (!meshRef.current) return;
        const progress = Math.min(1.0, Math.max(0.0, (Date.now() / 1000 - effect.startTime) / Math.max(0.01, effect.duration)));
        
        if (targetEntity) {
            meshRef.current.position.set(targetEntity.x, targetEntity.y + 5 + progress * 8, targetEntity.z);
        } else {
            meshRef.current.position.set(effect.x, effect.y + 5 + progress * 8, effect.z);
        }
        
        const scale = 1 + progress * 1.5;
        meshRef.current.scale.set(scale, scale, scale);
        material.opacity = Math.max(0, (1 - progress) * 0.5);
    });

    return (
        <mesh ref={meshRef} geometry={GEOMETRY} material={material} dispose={null} />
    );
}
