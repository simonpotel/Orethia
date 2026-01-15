import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

type LightType = 'camp' | 'lamp';

const LIGHT_OFFSETS: Record<LightType, { x: number; y: number; z: number }> = {
    camp: { x: 0, y: 0, z: 0 },
    lamp: { x: 3, y: 3, z: 3 }
};

interface FireLightProps {
    x: number;
    y: number;
    z: number;
    type?: LightType;
    color?: string;
    intensity?: number;
    distance?: number;
}

export function FireLight({ x, y, z, type = 'camp', color = "#ff5500", intensity = 80, distance = 120 }: FireLightProps) {
    const lightRef = useRef<THREE.PointLight>(null);
    const noiseRef = useRef(Math.random() * 100);
    const offset = LIGHT_OFFSETS[type];

    useFrame((state) => {
        if (!lightRef.current) return;

        const time = state.clock.elapsedTime;
        const flicker = Math.sin(time * 20 + noiseRef.current) * 0.1
            + Math.cos(time * 45 + noiseRef.current) * 0.05
            + Math.sin(time * 70) * 0.02;

        lightRef.current.intensity = intensity + flicker * intensity * 0.15;
        lightRef.current.position.y = y + offset.y + Math.sin(time * 15) * 0.1;
    });

    return (
        <pointLight
            ref={lightRef}
            position={[x + offset.x, y + offset.y, z + offset.z]}
            color={color}
            intensity={intensity}
            distance={distance}
            decay={1}
        />
    );
}
