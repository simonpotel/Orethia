import { useRef, useMemo, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

interface SmokeProps {
    x: number;
    y: number;
    z: number;
    count?: number;
    color?: string;
    maxHeight?: number;
    lifetime?: number;
}

const tempMatrix = new THREE.Matrix4();
const tempPosition = new THREE.Vector3();
const tempQuaternion = new THREE.Quaternion();
const tempScale = new THREE.Vector3();
const tempEuler = new THREE.Euler();

export function Smoke({
    x,
    y,
    z,
    count = 100,
    color = '#363636ff',
    maxHeight = 15
}: SmokeProps) {
    const meshRef = useRef<THREE.InstancedMesh>(null);
    const materialRef = useRef<THREE.MeshBasicMaterial>(null);

    const particles = useMemo(() => {
        return Array.from({ length: count }, (_) => {
            const life = 3 + Math.random() * 2;
            return {
                startTime: Math.random() * life,
                life,
                offsetX: (Math.random() - 0.5) * 1.2,
                offsetZ: (Math.random() - 0.5) * 1.2,
                rotationSpeed: (Math.random() - 0.5) * 2,
                sway: Math.random() * Math.PI * 2,
            };
        });
    }, [count]);

    useEffect(() => {
        if (meshRef.current) {
            meshRef.current.count = count;
        }
    }, [count]);

    useFrame((state) => {
        const mesh = meshRef.current;
        if (!mesh) return;

        const time = state.clock.elapsedTime;

        for (let i = 0; i < count; i++) {
            const p = particles[i];
            const age = (time - p.startTime + p.life) % p.life;
            const progress = age / p.life;

            const height = progress * maxHeight;
            const swayAmount = 0.3 + progress * 0.5;

            tempPosition.set(
                p.offsetX + Math.sin(time * 0.3 + p.sway) * swayAmount,
                height,
                p.offsetZ + Math.cos(time * 0.3 + p.sway) * swayAmount
            );

            const scale = (1 - progress) * 0.5 + 0.1;
            tempScale.set(scale, scale, scale);

            tempEuler.set(progress * 0.5, time * p.rotationSpeed * 0.1, 0);
            tempQuaternion.setFromEuler(tempEuler);

            tempMatrix.compose(tempPosition, tempQuaternion, tempScale);
            mesh.setMatrixAt(i, tempMatrix);
        }

        mesh.instanceMatrix.needsUpdate = true;
    });

    return (
        <group position={[x, y, z]}>
            <instancedMesh ref={meshRef} args={[undefined, undefined, count]}>
                <boxGeometry args={[1, 1, 1]} />
                <meshBasicMaterial
                    ref={materialRef}
                    color={color}
                    transparent
                    opacity={0.25}
                    depthWrite={false}
                />
            </instancedMesh>
        </group>
    );
}
