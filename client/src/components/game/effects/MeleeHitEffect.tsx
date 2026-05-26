import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { EffectState } from '@/store/stateTypes';
import type { EntityState } from '@/network/client/messageTypes';

export function MeleeHitEffect({ effect }: { effect: EffectState, entities: Map<number, EntityState> }) {
    const meshRef = useRef<THREE.Group>(null);

    useFrame(() => {
        if (!meshRef.current) return;
        const now = Date.now() / 1000;
        const progress = (now - effect.startTime) / Math.max(0.01, effect.duration);
        
        // Expansion et disparition
        const s = 1 + progress * 2;
        meshRef.current.scale.set(s, s, s);
        
        if (meshRef.current.children[0]) {
            const mesh = meshRef.current.children[0] as THREE.Mesh;
            const material = mesh.material;
            if (material && !Array.isArray(material) && 'opacity' in material) {
                (material as any).opacity = 1 - progress;
            }
        }
    });

    return (
        <group ref={meshRef} position={[effect.x, effect.y, effect.z]}>
            <mesh>
                <sphereGeometry args={[0.3, 8, 8]} />
                <meshStandardMaterial 
                    color="#ff4400" 
                    emissive="#ff0000" 
                    emissiveIntensity={2} 
                    transparent 
                    opacity={1} 
                />
            </mesh>
            <pointLight color="#ff4400" intensity={2} distance={5} />
        </group>
    );
}
