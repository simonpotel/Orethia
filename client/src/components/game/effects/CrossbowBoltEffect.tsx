import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { EffectState } from '@/store/stateTypes';
import type { EntityState } from '@/network/client/messageTypes';

export function CrossbowBoltEffect({ effect, entities }: { effect: EffectState, entities: Map<number, EntityState> }) {
    const meshRef = useRef<THREE.Mesh>(null);
    const start = useMemo(() => new THREE.Vector3(effect.x, effect.y, effect.z), [effect.x, effect.y, effect.z]);

    useFrame(() => {
        const targetEntity = effect.entityId !== -1 ? entities.get(effect.entityId) : null;
        const end = targetEntity
            ? new THREE.Vector3(targetEntity.x, targetEntity.y + 1.2, targetEntity.z)
            : start;
        const now = Date.now() / 1000;
        const progress = THREE.MathUtils.clamp((now - effect.startTime) / Math.max(0.01, effect.duration), 0, 1);
        const pos = start.clone().lerp(end, progress);

        if (meshRef.current) {
            meshRef.current.position.copy(pos);
            meshRef.current.lookAt(end);
        }
    });

    return (
        <mesh ref={meshRef}>
            <coneGeometry args={[0.12, 0.8, 8]} />
            <meshStandardMaterial color="#6b3f16" emissive="#c67c2f" emissiveIntensity={0.45} />
        </mesh>
    );
}
