import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { EffectState } from '@/store/stateTypes';
import type { EntityState } from '@/network/client/messageTypes';

export function ArrowEffect({ effect, entities }: { effect: EffectState, entities: Map<number, EntityState> }) {
    const meshRef = useRef<THREE.Group>(null);
    const start = useMemo(() => new THREE.Vector3(effect.x, effect.y, effect.z), [effect.x, effect.y, effect.z]);

    useFrame(() => {
        const targetEntity = effect.entityId !== -1 ? entities.get(effect.entityId) : null;
        const end = targetEntity
            ? new THREE.Vector3(targetEntity.x, targetEntity.y + 1.1, targetEntity.z)
            : start;
            
        const now = Date.now() / 1000;
        const progress = THREE.MathUtils.clamp((now - effect.startTime) / Math.max(0.01, effect.duration), 0, 1);
        
        // Trajectoire en arc
        const pos = start.clone().lerp(end, progress);
        const arcHeight = Math.sin(progress * Math.PI) * 2;
        pos.y += arcHeight;

        if (meshRef.current) {
            meshRef.current.position.copy(pos);
            // On regarde vers la prochaine position pour l'orientation
            const nextProgress = Math.min(1, progress + 0.05);
            const nextPos = start.clone().lerp(end, nextProgress);
            nextPos.y += Math.sin(nextProgress * Math.PI) * 2;
            meshRef.current.lookAt(nextPos);
        }
    });

    return (
        <group ref={meshRef}>
            <mesh rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.02, 0.02, 0.8, 8]} />
                <meshStandardMaterial color="#443322" />
            </mesh>
            {/* Pointe de la flèche */}
            <mesh position={[0, 0, 0.4]} rotation={[Math.PI / 2, 0, 0]}>
                <coneGeometry args={[0.08, 0.2, 8]} />
                <meshStandardMaterial color="#888888" />
            </mesh>
            {/* Empennage */}
            <mesh position={[0, 0, -0.3]} rotation={[Math.PI / 2, 0, 0]}>
                <boxGeometry args={[0.2, 0.01, 0.2]} />
                <meshStandardMaterial color="#ffffff" transparent opacity={0.8} />
            </mesh>
        </group>
    );
}
