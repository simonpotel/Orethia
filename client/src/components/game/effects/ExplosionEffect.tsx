import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { EffectState } from '@/store/stateTypes';
import type { EntityState } from '@/network/client/messageTypes';

const EXPLOSION_PARTICLE_GEOMETRY = new THREE.SphereGeometry(1, 6, 6);

export function ExplosionEffect({ effect }: { effect: EffectState, entities: Map<number, EntityState> }) {
    const groupRef = useRef<THREE.Group>(null);
    const particles = useRef<{ mesh: THREE.Mesh, vel: THREE.Vector3, radius: number }[]>([]);
    const lastStartTime = useRef(effect.startTime);
    const materials = useMemo(() => ({
        yellow: new THREE.MeshStandardMaterial({
            color: "#ffcc00",
            emissive: "#ff2200",
            emissiveIntensity: 5,
            transparent: true
        }),
        orange: new THREE.MeshStandardMaterial({
            color: "#ff4400",
            emissive: "#ff2200",
            emissiveIntensity: 5,
            transparent: true
        }),
    }), []);

    useEffect(() => {
        return () => {
            materials.yellow.dispose();
            materials.orange.dispose();
        };
    }, [materials]);

    if (particles.current.length === 0 || lastStartTime.current !== effect.startTime) {
        lastStartTime.current = effect.startTime;
        particles.current = [];
        for (let i = 0; i < 15; i++) {
            const radius = 0.2 + Math.random() * 0.3;
            const mesh = new THREE.Mesh(EXPLOSION_PARTICLE_GEOMETRY, Math.random() > 0.5 ? materials.yellow : materials.orange);
            mesh.scale.setScalar(radius);
            const vel = new THREE.Vector3(
                (Math.random() - 0.5) * 8,
                Math.random() * 10,
                (Math.random() - 0.5) * 8
            );
            particles.current.push({ mesh, vel, radius });
        }
    }

    useFrame((_, delta) => {
        if (!groupRef.current) return;
        const now = Date.now() / 1000;
        const progress = Math.min(1.0, Math.max(0.0, (now - effect.startTime) / Math.max(0.01, effect.duration)));
        
        particles.current.forEach(p => {
            p.mesh.position.addScaledVector(p.vel, delta);
            p.vel.y -= 20 * delta;
            (p.mesh.material as THREE.MeshStandardMaterial).opacity = 1 - progress;
            p.mesh.scale.setScalar(p.radius * (1 - progress * 0.5));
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
