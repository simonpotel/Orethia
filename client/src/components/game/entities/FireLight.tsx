import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

interface FireLightProps {
    x: number;
    y: number;
    z: number;
    color?: string;
    intensity?: number;
    distance?: number;
}

export function FireLight({ x, y, z, color = "#ff5500", intensity = 80, distance = 120 }: FireLightProps) {
    const lightRef = useRef<THREE.PointLight>(null);
    const noiseRef = useRef(Math.random() * 100);

    useFrame((state) => {
        if (!lightRef.current) return;

        const time = state.clock.elapsedTime;
        // Effet de scintillement
        const flicker = Math.sin(time * 20 + noiseRef.current) * 0.1
            + Math.cos(time * 45 + noiseRef.current) * 0.05
            + Math.sin(time * 70) * 0.02;

        lightRef.current.intensity = intensity + flicker * intensity * 0.15;

        // Position stable mais légèrement animée
        lightRef.current.position.y = y + 3.5 + Math.sin(time * 15) * 0.1;
    });

    return (
        <pointLight
            ref={lightRef}
            position={[x, y + 3.5, z]}
            color={color}
            intensity={intensity}
            distance={distance}
            decay={1} // Decay 1 (linear) allows the light to travel further and fill shadows better than 2 (physical)
            castShadow={false}
            shadow-bias={-0.001}
            shadow-mapSize-width={512}
            shadow-mapSize-height={512}
        />
    );
}
