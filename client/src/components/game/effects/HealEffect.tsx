import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { EffectState } from '@/store/stateTypes';
import type { EntityState } from '@/network/client/messageTypes';

const HEAL_VERTICAL_GEOMETRY = new THREE.BoxGeometry(0.2, 0.6, 0.2);
const HEAL_HORIZONTAL_GEOMETRY = new THREE.BoxGeometry(0.6, 0.2, 0.2);
const HEAL_PARTICLE_COUNT = 6;

interface HealParticle {
    offset: THREE.Vector3;
    speed: number;
    rotation: number;
    scale: number;
}

export function HealEffect({ effect, entities }: { effect: EffectState, entities: Map<number, EntityState> }) {
    const groupRef = useRef<THREE.Group>(null);
    const verticalRef = useRef<THREE.InstancedMesh>(null);
    const horizontalRef = useRef<THREE.InstancedMesh>(null);
    const targetEntity = effect.entityId !== -1 ? entities.get(effect.entityId) : null;
    const dummy = useMemo(() => new THREE.Object3D(), []);
    const material = useMemo(() => new THREE.MeshStandardMaterial({
        color: '#4ade80',
        emissive: '#22c55e',
        emissiveIntensity: 1.35,
        transparent: true,
        opacity: 0.8,
        depthWrite: false,
    }), []);
    const particles = useMemo<HealParticle[]>(() => {
        return Array.from({ length: HEAL_PARTICLE_COUNT }, () => ({
            offset: new THREE.Vector3(
                (Math.random() - 0.5) * 1.8,
                Math.random() * 1.3,
                (Math.random() - 0.5) * 1.8
            ),
            speed: 0.8 + Math.random() * 1.4,
            rotation: Math.random() * Math.PI * 2,
            scale: 0.75 + Math.random() * 0.35,
        }));
    }, [effect.startTime]);

    useEffect(() => {
        return () => material.dispose();
    }, [material]);

    useFrame(() => {
        if (!groupRef.current) return;
        const now = Date.now() / 1000;
        const elapsed = Math.max(0, now - effect.startTime);
        const progress = Math.min(1.0, Math.max(0.0, (now - effect.startTime) / Math.max(0.01, effect.duration)));
        
        if (targetEntity) {
            groupRef.current.position.set(targetEntity.x, targetEntity.y, targetEntity.z);
        } else {
            groupRef.current.position.set(effect.x, effect.y, effect.z);
        }

        material.opacity = Math.max(0, (1 - progress) * 0.8);
        particles.forEach((particle, index) => {
            dummy.position.set(
                particle.offset.x,
                particle.offset.y + particle.speed * elapsed,
                particle.offset.z
            );
            dummy.rotation.set(0, particle.rotation + elapsed * 2, 0);
            dummy.scale.setScalar(particle.scale * (1 - progress * 0.3));
            dummy.updateMatrix();
            verticalRef.current?.setMatrixAt(index, dummy.matrix);
            horizontalRef.current?.setMatrixAt(index, dummy.matrix);
        });

        if (verticalRef.current) verticalRef.current.instanceMatrix.needsUpdate = true;
        if (horizontalRef.current) horizontalRef.current.instanceMatrix.needsUpdate = true;
    });

    return (
        <group ref={groupRef}>
            <instancedMesh
                ref={verticalRef}
                args={[HEAL_VERTICAL_GEOMETRY, material, HEAL_PARTICLE_COUNT]}
                frustumCulled={false}
                dispose={null}
            />
            <instancedMesh
                ref={horizontalRef}
                args={[HEAL_HORIZONTAL_GEOMETRY, material, HEAL_PARTICLE_COUNT]}
                frustumCulled={false}
                dispose={null}
            />
        </group>
    );
}
