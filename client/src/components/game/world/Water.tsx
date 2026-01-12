
import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

export function Water() {
    const waterRef = useRef<THREE.Mesh>(null);

    useFrame((state) => {
        if (waterRef.current)
            waterRef.current.position.y = -2 + Math.sin(state.clock.elapsedTime * 0.5) * 0.05;
    });

    return (
        <mesh
            ref={waterRef}
            rotation={[-Math.PI / 2, 0, 0]}
            position={[0, -2, 0]}
            receiveShadow
        >
            <planeGeometry args={[10000, 10000]} />
            <meshStandardMaterial
                color="#0077be"
                transparent
                opacity={0.8}
                roughness={0.1}
                metalness={0.1}
            />
        </mesh>
    );
}
