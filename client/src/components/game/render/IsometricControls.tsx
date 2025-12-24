import { useRef } from 'react';
import { OrbitControls as DreiOrbitControls } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';

// angle polaire fixe pour vue isométrique (environ 45 degrés)
const ISOMETRIC_POLAR_ANGLE = Math.PI / 4;

interface IsometricControlsProps {
    minZoom?: number;
    maxZoom?: number;
    panSpeed?: number;
}

// contrôles isométriques : rotation horizontale uniquement, pas de tilt vertical
export function IsometricControls({
    minZoom = 10,
    maxZoom = 60,
    panSpeed = 1.5
}: IsometricControlsProps) {
    const controlsRef = useRef<OrbitControlsImpl>(null);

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
