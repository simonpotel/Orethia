import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { EffectState } from '@/store/stateTypes';
import type { EntityState } from '@/network/client/messageTypes';

const SHAFT_GEOMETRY = new THREE.CylinderGeometry(0.02, 0.02, 0.8, 8);
const TIP_GEOMETRY = new THREE.ConeGeometry(0.08, 0.2, 8);
const FLETCHING_GEOMETRY = new THREE.BoxGeometry(0.2, 0.01, 0.2);
const SHAFT_MATERIAL = new THREE.MeshStandardMaterial({ color: '#443322' });
const TIP_MATERIAL = new THREE.MeshStandardMaterial({ color: '#888888' });
const FLETCHING_MATERIAL = new THREE.MeshStandardMaterial({ color: '#ffffff', transparent: true, opacity: 0.8 });

export function ArrowEffect({ effect, entities }: { effect: EffectState, entities: Map<number, EntityState> }) {
    const meshRef = useRef<THREE.Group>(null);
    const start = useMemo(() => new THREE.Vector3(effect.x, effect.y, effect.z), [effect.x, effect.y, effect.z]);
    const end = useMemo(() => new THREE.Vector3(), []);
    const pos = useMemo(() => new THREE.Vector3(), []);
    const nextPos = useMemo(() => new THREE.Vector3(), []);

    useFrame(() => {
        const targetEntity = effect.entityId !== -1 ? entities.get(effect.entityId) : null;
        if (targetEntity) {
            end.set(targetEntity.x, targetEntity.y + 1.1, targetEntity.z);
        } else {
            end.copy(start);
        }
            
        const now = Date.now() / 1000;
        const progress = THREE.MathUtils.clamp((now - effect.startTime) / Math.max(0.01, effect.duration), 0, 1);
        
        pos.copy(start).lerp(end, progress);
        const arcHeight = Math.sin(progress * Math.PI) * 2;
        pos.y += arcHeight;

        if (meshRef.current) {
            meshRef.current.position.copy(pos);
            const nextProgress = Math.min(1, progress + 0.05);
            nextPos.copy(start).lerp(end, nextProgress);
            nextPos.y += Math.sin(nextProgress * Math.PI) * 2;
            meshRef.current.lookAt(nextPos);
        }
    });

    return (
        <group ref={meshRef} dispose={null}>
            <mesh rotation={[Math.PI / 2, 0, 0]} geometry={SHAFT_GEOMETRY} material={SHAFT_MATERIAL} />
            <mesh position={[0, 0, 0.4]} rotation={[Math.PI / 2, 0, 0]} geometry={TIP_GEOMETRY} material={TIP_MATERIAL} />
            <mesh position={[0, 0, -0.3]} rotation={[Math.PI / 2, 0, 0]} geometry={FLETCHING_GEOMETRY} material={FLETCHING_MATERIAL} />
        </group>
    );
}
