import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

export function Sun() {
    const meshRef = useRef<THREE.Mesh>(null);
    const haloRef = useRef<THREE.Mesh>(null);

    useFrame(({ clock }) => {
        if (meshRef.current) {
            meshRef.current.rotation.y = clock.getElapsedTime() * 0.05;
            meshRef.current.rotation.z = clock.getElapsedTime() * 0.02;
        }
        if (haloRef.current) {
            haloRef.current.rotation.z = -clock.getElapsedTime() * 0.1;
            const scale = 1.2 + Math.sin(clock.getElapsedTime() * 2) * 0.05;
            haloRef.current.scale.setScalar(scale);
        }
    });

    return (
        <group position={[-50, 80, -50]}>
            {/* Stylized Sun Core */}
            <mesh ref={meshRef}>
                <icosahedronGeometry args={[8, 1]} />
                <meshStandardMaterial
                    color="#FDB813"
                    emissive="#FDB813"
                    emissiveIntensity={2}
                    toneMapped={false}
                    flatShading
                />
            </mesh>

            {/* Simple Billboard Glow */}
            <mesh position={[0, 0, 0]} rotation={[0, 0, 0]}>
                <sphereGeometry args={[12, 16, 16]} />
                <meshBasicMaterial
                    color="#FF8C00"
                    transparent
                    opacity={0.15}
                />
            </mesh>
        </group>
    );
}
