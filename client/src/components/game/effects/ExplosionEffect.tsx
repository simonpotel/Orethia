import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { EffectState } from '@/store/stateTypes';
import type { EntityState } from '@/network/client/messageTypes';

const EXPLOSION_FRAGMENT_GEOMETRY = new THREE.TetrahedronGeometry(1, 0);
const EXPLOSION_FRAGMENT_COUNT = 10;
const EXPLOSION_GRAVITY = 12;

interface ExplosionFragment {
    color: THREE.Color;
    velocity: THREE.Vector3;
    spin: THREE.Vector3;
    scale: number;
}

export function ExplosionEffect({ effect }: { effect: EffectState, entities: Map<number, EntityState> }) {
    const groupRef = useRef<THREE.Group>(null);
    const instancedRef = useRef<THREE.InstancedMesh>(null);
    const dummy = useMemo(() => new THREE.Object3D(), []);
    const material = useMemo(() => new THREE.MeshStandardMaterial({
        color: '#ff8a1f',
        emissive: '#ff4f00',
        emissiveIntensity: 1.35,
        roughness: 0.65,
        transparent: true,
        opacity: 0.9,
        depthWrite: false,
        vertexColors: true,
    }), []);
    const fragments = useMemo<ExplosionFragment[]>(() => {
        return Array.from({ length: EXPLOSION_FRAGMENT_COUNT }, () => {
            const angle = Math.random() * Math.PI * 2;
            const speed = 2.2 + Math.random() * 3.6;
            const lift = 2.5 + Math.random() * 3.2;
            return {
                color: new THREE.Color(Math.random() > 0.45 ? '#ff9f1c' : '#ef4444'),
                velocity: new THREE.Vector3(Math.cos(angle) * speed, lift, Math.sin(angle) * speed),
                spin: new THREE.Vector3(
                    (Math.random() - 0.5) * 9,
                    (Math.random() - 0.5) * 9,
                    (Math.random() - 0.5) * 9
                ),
                scale: 0.09 + Math.random() * 0.12,
            };
        });
    }, [effect.startTime]);

    useEffect(() => {
        return () => material.dispose();
    }, [material]);

    useEffect(() => {
        if (!instancedRef.current) return;
        fragments.forEach((fragment, index) => {
            instancedRef.current?.setColorAt(index, fragment.color);
        });
        if (instancedRef.current.instanceColor) {
            instancedRef.current.instanceColor.needsUpdate = true;
        }
    }, [fragments]);

    useFrame(() => {
        if (!groupRef.current || !instancedRef.current) return;
        const now = Date.now() / 1000;
        const elapsed = Math.max(0, now - effect.startTime);
        const progress = Math.min(1.0, Math.max(0.0, (now - effect.startTime) / Math.max(0.01, effect.duration)));

        fragments.forEach((fragment, index) => {
            dummy.position.set(
                fragment.velocity.x * elapsed,
                fragment.velocity.y * elapsed - 0.5 * EXPLOSION_GRAVITY * elapsed * elapsed,
                fragment.velocity.z * elapsed
            );
            dummy.rotation.set(
                fragment.spin.x * elapsed,
                fragment.spin.y * elapsed,
                fragment.spin.z * elapsed
            );
            dummy.scale.setScalar(Math.max(0.001, fragment.scale * (1 - progress * 0.65)));
            dummy.updateMatrix();
            instancedRef.current?.setMatrixAt(index, dummy.matrix);
        });

        instancedRef.current.instanceMatrix.needsUpdate = true;
        material.opacity = Math.max(0, (1 - progress) * 0.9);
    });

    return (
        <group ref={groupRef} position={[effect.x, effect.y, effect.z]}>
            <instancedMesh
                ref={instancedRef}
                args={[EXPLOSION_FRAGMENT_GEOMETRY, material, EXPLOSION_FRAGMENT_COUNT]}
                frustumCulled={false}
                dispose={null}
            />
        </group>
    );
}
