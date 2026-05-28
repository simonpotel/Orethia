import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

export function Sun() {
    const meshRef = useRef<THREE.Mesh>(null);

    useFrame(({ clock }) => {
        if (meshRef.current) {
            meshRef.current.rotation.y = clock.getElapsedTime() * 0.05;
            meshRef.current.rotation.z = clock.getElapsedTime() * 0.02;
        }
    });

    return (
        <group position={[-500, 800, -500]}>
            <mesh ref={meshRef}>
                <icosahedronGeometry args={[60, 1]} />
                <meshStandardMaterial
                    color="#ffb84a"
                    emissive="#ff4fa3"
                    emissiveIntensity={2.8}
                    toneMapped={false}
                    flatShading
                />
            </mesh>
        </group>
    );
}
