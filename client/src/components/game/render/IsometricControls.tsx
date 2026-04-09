import { useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls as DreiOrbitControls } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import * as THREE from 'three';

// angle polaire fixe pour vue isométrique (environ 45 degrés)
const ISOMETRIC_POLAR_ANGLE = Math.PI / 4;

interface IsometricControlsProps {
    minZoom?: number;
    maxZoom?: number;
    panSpeed?: number;
}

// contrôles isométriques : rotation horizontale uniquement, pas de tilt vertical
export function IsometricControls({
    minZoom = 4,
    maxZoom = 60,
    panSpeed = 1.5
}: IsometricControlsProps) {
    const controlsRef = useRef<OrbitControlsImpl>(null);
    const { camera } = useThree();

    useFrame(() => {
        if (controlsRef.current && camera.type === 'OrthographicCamera') {
            const orthoCam = camera as THREE.OrthographicCamera;
            let currentZoom = orthoCam.zoom;
            if (currentZoom < minZoom) currentZoom = minZoom;

            const MAX_MAP_RADIUS = 60;
            const maxPanRadius = MAX_MAP_RADIUS * Math.max(0, 1 - (minZoom / currentZoom));

            const target = controlsRef.current.target;
            const dist = Math.sqrt(target.x * target.x + target.z * target.z);

            if (dist > maxPanRadius) {
                let newX, newZ;
                if (maxPanRadius === 0) {
                    newX = 0;
                    newZ = 0;
                } else {
                    newX = (target.x / dist) * maxPanRadius;
                    newZ = (target.z / dist) * maxPanRadius;
                }

                const shiftX = newX - target.x;
                const shiftZ = newZ - target.z;

                target.x = newX;
                target.z = newZ;

                camera.position.x += shiftX;
                camera.position.z += shiftZ;
            }
        }
    });

    return (
        <DreiOrbitControls
            ref={controlsRef}
            makeDefault
            enableRotate={true}
            enableZoom={true}
            enablePan={true}
            panSpeed={panSpeed}
            minZoom={minZoom}
            maxZoom={maxZoom}
            // bloque l'angle vertical à 45 degrés (vue isométrique)
            minPolarAngle={ISOMETRIC_POLAR_ANGLE}
            maxPolarAngle={ISOMETRIC_POLAR_ANGLE}
            // rotation azimutale libre (horizontale)
            minAzimuthAngle={-Infinity}
            maxAzimuthAngle={Infinity}
            mouseButtons={{
                LEFT: 2,           // clic gauche pour pan (déplacer la vue)
                MIDDLE: 1,         // molette pour zoom
                RIGHT: 0           // clic droit pour rotation (horizontale seulement)
            }}
        />
    );
}
