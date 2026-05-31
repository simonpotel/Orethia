import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import type { EntityState } from '@/network/client/messageTypes';
import type { EffectState } from '@/store/stateTypes';
import * as THREE from 'three';

const GEOMETRY = new THREE.SphereGeometry(12, 8, 6);

export function ShieldEffect({ effect, entities }: { effect: EffectState, entities: Map<number, EntityState> }) {
    const meshRef = useRef<THREE.Mesh>(null);
    const targetEntity = effect.entityId !== -1 ? entities.get(effect.entityId) : null;
    const material = useMemo(() => new THREE.MeshBasicMaterial({
        color: '#ffffff',
        transparent: true,
        opacity: 0.3,
        side: THREE.DoubleSide,
        depthWrite: false,
    }), []);

    useEffect(() => {
        return () => material.dispose();
    }, [material]);

    useFrame(() => {
        if (!meshRef.current) return;
        const progress = Math.min(1.0, Math.max(0.0, (Date.now() / 1000 - effect.startTime) / Math.max(0.01, effect.duration)));
        
        if (targetEntity) {
            meshRef.current.position.set(targetEntity.x, targetEntity.y + 5, targetEntity.z);
        } else {
            meshRef.current.position.set(effect.x, effect.y + 5, effect.z);
        }
        
        material.opacity = Math.max(0, Math.sin(progress * Math.PI) * 0.3);
    });

    return (
        <mesh ref={meshRef} geometry={GEOMETRY} material={material} dispose={null} />
    );
}
