import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { EffectState } from '@/store/stateTypes';
import type { EntityState } from '@/network/client/messageTypes';

const HEAL_VERTICAL_GEOMETRY = new THREE.BoxGeometry(0.2, 0.6, 0.2);
const HEAL_HORIZONTAL_GEOMETRY = new THREE.BoxGeometry(0.6, 0.2, 0.2);

export function HealEffect({ effect, entities }: { effect: EffectState, entities: Map<number, EntityState> }) {
    const groupRef = useRef<THREE.Group>(null);
    const targetEntity = effect.entityId !== -1 ? entities.get(effect.entityId) : null;
    const materials = useMemo(() => ({
        vertical: new THREE.MeshStandardMaterial({ color: "#4ade80", emissive: "#22c55e", emissiveIntensity: 2, transparent: true }),
        horizontal: new THREE.MeshStandardMaterial({ color: "#4ade80", emissive: "#22c55e", emissiveIntensity: 2, transparent: true }),
    }), []);
    const particles = useRef<{ mesh: THREE.Mesh, speed: number, offset: THREE.Vector3 }[]>([]);
    const lastStartTime = useRef(effect.startTime);

    useEffect(() => {
        return () => {
            materials.vertical.dispose();
            materials.horizontal.dispose();
        };
    }, [materials]);

    if (particles.current.length === 0 || lastStartTime.current !== effect.startTime) {
        lastStartTime.current = effect.startTime;
        particles.current = [];
        for (let i = 0; i < 8; i++) {
            const mesh = new THREE.Mesh(HEAL_VERTICAL_GEOMETRY, materials.vertical);
            const horizontal = new THREE.Mesh(HEAL_HORIZONTAL_GEOMETRY, materials.horizontal);
            mesh.add(horizontal);
            
            const offset = new THREE.Vector3(
                (Math.random() - 0.5) * 2,
                Math.random() * 2,
                (Math.random() - 0.5) * 2
            );
            particles.current.push({ mesh, speed: 1 + Math.random() * 2, offset });
        }
    }

    useFrame((_, delta) => {
        if (!groupRef.current) return;
        const now = Date.now() / 1000;
        const progress = Math.min(1.0, Math.max(0.0, (now - effect.startTime) / Math.max(0.01, effect.duration)));
        
        if (targetEntity) {
            groupRef.current.position.set(targetEntity.x, targetEntity.y, targetEntity.z);
        } else {
            groupRef.current.position.set(effect.x, effect.y, effect.z);
        }

        const opacity = (1 - progress) * 0.8;
        materials.vertical.opacity = opacity;
        materials.horizontal.opacity = opacity;
        particles.current.forEach(p => {
            p.mesh.position.y += p.speed * delta;
            p.mesh.rotation.y += delta * 2;
            p.mesh.scale.setScalar(1 - progress * 0.3);
        });
    });

    return (
        <group ref={groupRef}>
            {particles.current.map((p, i) => (
                <primitive key={i} object={p.mesh} position={[p.offset.x, p.offset.y, p.offset.z]} />
            ))}
            <pointLight color="#4ade80" intensity={2 * (1 - (Date.now()/1000 - effect.startTime)/effect.duration)} distance={8} />
        </group>
    );
}
