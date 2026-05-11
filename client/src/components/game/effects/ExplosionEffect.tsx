import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { EffectState } from '@/store/stateTypes';
import type { EntityState } from '@/network/client/messageTypes';

export function ExplosionEffect({ effect }: { effect: EffectState, entities: Map<number, EntityState> }) {
    const groupRef = useRef<THREE.Group>(null);
    const particles = useRef<{ mesh: THREE.Mesh, vel: THREE.Vector3 }[]>([]);
    const lastStartTime = useRef(effect.startTime);

    if (particles.current.length === 0 || lastStartTime.current !== effect.startTime) {
        lastStartTime.current = effect.startTime;
        particles.current = [];
        for (let i = 0; i < 15; i++) {
            const mesh = new THREE.Mesh(
                new THREE.SphereGeometry(0.2 + Math.random() * 0.3, 6, 6),
                new THREE.MeshStandardMaterial({ 
                    color: Math.random() > 0.5 ? "#ffcc00" : "#ff4400",
                    emissive: "#ff2200",
                    emissiveIntensity: 5,
                    transparent: true
                })
            );
            const vel = new THREE.Vector3(
                (Math.random() - 0.5) * 8,
                Math.random() * 10,
                (Math.random() - 0.5) * 8
            );
            particles.current.push({ mesh, vel });
        }
    }

    useFrame((_, delta) => {
        if (!groupRef.current) return;
        const now = Date.now() / 1000;
        const progress = Math.min(1.0, Math.max(0.0, (now - effect.startTime) / Math.max(0.01, effect.duration)));
        
        particles.current.forEach(p => {
            p.mesh.position.addScaledVector(p.vel, delta);
            p.vel.y -= 20 * delta; // Gravité
            (p.mesh.material as THREE.MeshStandardMaterial).opacity = 1 - progress;
            p.mesh.scale.setScalar(1 - progress * 0.5);
        });
    });

    return (
        <group ref={groupRef} position={[effect.x, effect.y, effect.z]}>
            {particles.current.map((p, i) => (
                <primitive key={i} object={p.mesh} />
            ))}
            <pointLight color="#ffaa00" intensity={5 * (1 - (Date.now()/1000 - effect.startTime)/effect.duration)} distance={15} />
        </group>
    );
}
