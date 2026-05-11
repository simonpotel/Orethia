import { useEffect, useRef, useState } from 'react';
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

    // État des touches pour le mouvement clavier
    const keys = useRef<Record<string, boolean>>({});

    useEffect(() => {
        const handleDown = (e: KeyboardEvent) => { keys.current[e.key.toLowerCase()] = true; };
        const handleUp = (e: KeyboardEvent) => { keys.current[e.key.toLowerCase()] = false; };
        window.addEventListener('keydown', handleDown);
        window.addEventListener('keyup', handleUp);
        return () => {
            window.removeEventListener('keydown', handleDown);
            window.removeEventListener('keyup', handleUp);
        };
    }, []);

    const [isShiftHeld, setIsShiftHeld] = useState(false);
    const [isSpaceHeld, setIsSpaceHeld] = useState(false);

    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.code === 'Space') setIsSpaceHeld(true);
            if (e.key === 'Shift') setIsShiftHeld(true);
        };
        const handleKeyUp = (e: KeyboardEvent) => {
            if (e.code === 'Space') setIsSpaceHeld(false);
            if (e.key === 'Shift') setIsShiftHeld(false);
        };
        window.addEventListener('keydown', handleKeyDown);
        window.addEventListener('keyup', handleKeyUp);
        return () => {
            window.removeEventListener('keydown', handleKeyDown);
            window.removeEventListener('keyup', handleKeyUp);
        };
    }, []);

    useFrame((_, delta) => {
        if (controlsRef.current) {
            // Déplacement clavier (WASD / Flèches)
            const speed = 15 * delta * (camera.type === 'OrthographicCamera' ? 10 / (camera as any).zoom : 1);
            const moveX = (keys.current['d'] || keys.current['arrowright'] ? 1 : 0) - (keys.current['q'] || keys.current['a'] || keys.current['arrowleft'] ? 1 : 0);
            const moveZ = (keys.current['s'] || keys.current['arrowdown'] ? 1 : 0) - (keys.current['z'] || keys.current['w'] || keys.current['arrowup'] ? 1 : 0);

            if (moveX !== 0 || moveZ !== 0) {
                // On déplace le target et la caméra en conservant l'angle
                const target = controlsRef.current.target;
                
                // Calcul du vecteur de mouvement relatif à l'orientation de la caméra (horizontale)
                const forward = new THREE.Vector3(0, 0, 1).applyQuaternion(camera.quaternion);
                forward.y = 0;
                forward.normalize();
                const right = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion);
                right.y = 0;
                right.normalize();

                const movement = right.multiplyScalar(moveX * speed).add(forward.multiplyScalar(moveZ * speed));
                
                target.add(movement);
                camera.position.add(movement);
                controlsRef.current.update();
            }

            if (camera.type === 'OrthographicCamera') {
                const orthoCam = camera as THREE.OrthographicCamera;
                let currentZoom = orthoCam.zoom;
                if (currentZoom < minZoom) currentZoom = minZoom;

                const MAX_MAP_RADIUS = 80;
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
                    controlsRef.current.update();
                }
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
                LEFT: (isShiftHeld && !isSpaceHeld) ? undefined : 2, // Left click + Move = PAN (unless Shift is held and Space is not)
                MIDDLE: 2,                         // Middle click = PAN
                RIGHT: 0                           // Right click + Move = ROTATE
            }}
            touches={{
                ONE: undefined,                   // Un doigt libéré pour la sélection
                TWO: 2                            // Deux doigts = PAN / ZOOM
            }}
        />
    );
}
