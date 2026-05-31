import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { EffectState } from '@/store/stateTypes';
import type { EntityState } from '@/network/client/messageTypes';

const MELEE_HIT_GEOMETRY = new THREE.SphereGeometry(0.3, 8, 8);

export function MeleeHitEffect({ effect }: { effect: EffectState, entities: Map<number, EntityState> }) {
    const meshRef = useRef<THREE.Mesh>(null);
    const material = useMemo(() => new THREE.MeshStandardMaterial({
        color: '#ff4400',
        emissive: '#ff0000',
        emissiveIntensity: 1.5,
        transparent: true,
        opacity: 1,
        depthWrite: false,
    }), []);

    useEffect(() => {
        return () => material.dispose();
    }, [material]);

    useFrame(() => {
        if (!meshRef.current) return;
        const now = Date.now() / 1000;
        const progress = Math.min(1.0, Math.max(0.0, (now - effect.startTime) / Math.max(0.01, effect.duration)));
        
        const s = 1 + progress * 2;
        meshRef.current.scale.set(s, s, s);
        material.opacity = Math.max(0, 1 - progress);
    });

    return (
        <mesh
            ref={meshRef}
            position={[effect.x, effect.y, effect.z]}
            geometry={MELEE_HIT_GEOMETRY}
            material={material}
            dispose={null}
        />
    );
}
