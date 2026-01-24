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
            {/* Stylized Sun Core */}
            <mesh ref={meshRef}>
                <icosahedronGeometry args={[60, 1]} />
                <meshStandardMaterial
                    color="#FDB813"
                    emissive="#FDB813"
                    emissiveIntensity={2}
                    toneMapped={false}
                    flatShading
                />
            </mesh>
        </group>
    );
}
