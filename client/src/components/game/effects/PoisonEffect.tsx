import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import type { EntityState } from '@/network/client/messageTypes';
import type { EffectState } from '@/store/stateTypes';
import * as THREE from 'three';

const GEO_LARGE = new THREE.SphereGeometry(2, 8, 8);
const GEO_MEDIUM = new THREE.SphereGeometry(1.5, 8, 8);
const GEO_SMALL = new THREE.SphereGeometry(1.8, 8, 8);

const MAT_LARGE = new THREE.MeshStandardMaterial({ color: "#32cd32", transparent: true, opacity: 0.4 });
const MAT_MEDIUM = new THREE.MeshStandardMaterial({ color: "#006400", transparent: true, opacity: 0.4 });
const MAT_SMALL = new THREE.MeshStandardMaterial({ color: "#2e8b57", transparent: true, opacity: 0.4 });

export function PoisonEffect({ effect, entities }: { effect: EffectState, entities: Map<number, EntityState> }) {
    const groupRef = useRef<THREE.Group>(null);
    const targetEntity = effect.entityId !== -1 ? entities.get(effect.entityId) : null;

    useFrame(() => {
        if (!groupRef.current) return;
        const progress = (Date.now() / 1000 - effect.startTime) / effect.duration;
        
        if (targetEntity) {
            groupRef.current.position.set(targetEntity.x, targetEntity.y + 5, targetEntity.z);
        } else {
            groupRef.current.position.set(effect.x, effect.y + 5, effect.z);
        }
        
        groupRef.current.children.forEach((child, i) => {
            child.position.y += 0.1;
            child.scale.setScalar((1 + progress) * (1 + i * 0.1));
        });
    });

    return (
        <group ref={groupRef}>
            <mesh position={[0, 0, 0]} geometry={GEO_LARGE} material={MAT_LARGE} />
            <mesh position={[1, 1, 1]} geometry={GEO_MEDIUM} material={MAT_MEDIUM} />
            <mesh position={[-1, 1, -1]} geometry={GEO_SMALL} material={MAT_SMALL} />
        </group>
    );
}
