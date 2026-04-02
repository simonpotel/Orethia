// éclairage dynamique jour/coucher de soleil/nuit avec cycle configurable
import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

interface DynamicLightingProps {
    // durée d'un cycle complet en secondes (défaut: 60s = 1 minute)
    cycleDuration?: number;
    // temps manuel dans le cycle [0, 1] - si défini, désactive le cycle auto
    manualTime?: number;
    // si true, met à jour la couleur de fond de la scène selon le cycle (défaut: true)
    updateBackground?: boolean;
}

// présets de couleurs pour chaque phase
const PRESETS = {
    day: {
        // "Cinematic Day": High contrast, warm sunlight, cool shadows
        ambient: new THREE.Color('#ffffff'),
        ambientIntensity: 0.2, // Lower ambient to make shadows pop
        sun: new THREE.Color('#fffce3'), // Warm sunlight
        sunIntensity: 2.5, // Bright sun for dynamic range
        sunPosition: new THREE.Vector3(80, 100, 60),
        fill: new THREE.Color('#a1c4e8'), // Cool blue fill from sky
        fillIntensity: 0.5,
        skyColor: new THREE.Color('#6eb1ff'), // Clear blue sky
        groundColor: new THREE.Color('#4a5e4a'), // Neutral ground reflection
        hemisphereIntensity: 0.4,
        background: new THREE.Color('#6eb1ff'), // Matching sky
    },
    sunset: {
        // "Golden Hour": Deep oranges, purples, and long shadows
        ambient: new THREE.Color('#ffdebd'),
        ambientIntensity: 0.3,
        sun: new THREE.Color('#ffaa00'), // Golden sun
        sunIntensity: 2.0,
        sunPosition: new THREE.Vector3(120, 20, -80), // Lower angle
        fill: new THREE.Color('#5e4fa3'), // Purple/Violet shadows
        fillIntensity: 0.4,
        skyColor: new THREE.Color('#ff8c00'), // Orange top
        groundColor: new THREE.Color('#2e1a47'), // Dark purple ground
        hemisphereIntensity: 0.4,
        background: new THREE.Color('#fd5e53'), // Coral sunset background
    },
    night: {
        // "Moonlit Mystery": Cold blues, sharp highlights, dark shadows
        ambient: new THREE.Color('#0b1026'),
        ambientIntensity: 0.2,
        sun: new THREE.Color('#b8d0ff'), // Blue moonlight
        sunIntensity: 1.2, // Bright enough to see
        sunPosition: new THREE.Vector3(-60, 80, 40),
        fill: new THREE.Color('#1a2652'), // Deep blue fill
        fillIntensity: 0.3,
        skyColor: new THREE.Color('#000000'), // Pitch black sky or very dark blue
        groundColor: new THREE.Color('#05070a'), // Almost black ground
        hemisphereIntensity: 0.3,
        background: new THREE.Color('#050510'), // Deepest blue/black
    },
};

// interpolation entre deux présets
function lerpPreset(a: typeof PRESETS.day, b: typeof PRESETS.day, t: number) {
    return {
        ambient: a.ambient.clone().lerp(b.ambient, t),
        ambientIntensity: THREE.MathUtils.lerp(a.ambientIntensity, b.ambientIntensity, t),
        sun: a.sun.clone().lerp(b.sun, t),
        sunIntensity: THREE.MathUtils.lerp(a.sunIntensity, b.sunIntensity, t),
        sunPosition: a.sunPosition.clone().lerp(b.sunPosition, t),
        fill: a.fill.clone().lerp(b.fill, t),
        fillIntensity: THREE.MathUtils.lerp(a.fillIntensity, b.fillIntensity, t),
        skyColor: a.skyColor.clone().lerp(b.skyColor, t),
        groundColor: a.groundColor.clone().lerp(b.groundColor, t),
        hemisphereIntensity: THREE.MathUtils.lerp(a.hemisphereIntensity, b.hemisphereIntensity, t),
        background: a.background.clone().lerp(b.background, t),
    };
}

// smooth step pour transitions plus naturelles
function smoothstep(t: number): number {
    return t * t * (3 - 2 * t);
}

const FULL_DAY_RATIO = 90 / 150;
const TRANSITION_RATIO = 15 / 150;
const NIGHT_RATIO = 30 / 150;
const SUNSET_START = FULL_DAY_RATIO;
const SUNSET_MIDPOINT = SUNSET_START + (TRANSITION_RATIO / 2);
const NIGHT_START = SUNSET_START + TRANSITION_RATIO;
const DAWN_START = NIGHT_START + NIGHT_RATIO;
const DEFAULT_CYCLE_DURATION = 150;

export function DynamicLighting({ cycleDuration = DEFAULT_CYCLE_DURATION, manualTime, updateBackground = true }: DynamicLightingProps) {
    const ambientRef = useRef<THREE.AmbientLight>(null);
    const sunRef = useRef<THREE.DirectionalLight>(null);
    const fillRef = useRef<THREE.DirectionalLight>(null);
    const hemisphereRef = useRef<THREE.HemisphereLight>(null);

    useFrame((state) => {
        // temps normalisé dans le cycle [0, 1] - manuel ou automatique
        const cycleTime = manualTime !== undefined
            ? manualTime
            : (state.clock.elapsedTime % cycleDuration) / cycleDuration;

        // phases: jour (0-0.4), coucher (0.4-0.5), nuit (0.5-0.9), lever (0.9-1.0)
        let preset: ReturnType<typeof lerpPreset>;

        if (cycleTime < SUNSET_START) {
            // jour
            preset = PRESETS.day;
        } else if (cycleTime < SUNSET_MIDPOINT) {
            // transition jour -> coucher
            const t = smoothstep((cycleTime - SUNSET_START) / (TRANSITION_RATIO / 2));
            preset = lerpPreset(PRESETS.day, PRESETS.sunset, t);
        } else if (cycleTime < NIGHT_START) {
            // transition coucher -> nuit
            const t = smoothstep((cycleTime - SUNSET_MIDPOINT) / (TRANSITION_RATIO / 2));
            preset = lerpPreset(PRESETS.sunset, PRESETS.night, t);
        } else if (cycleTime < DAWN_START) {
            // nuit
            preset = PRESETS.night;
        } else {
            // transition nuit -> jour
            const t = smoothstep((cycleTime - DAWN_START) / TRANSITION_RATIO);
            preset = lerpPreset(PRESETS.night, PRESETS.day, t);
        }

        // applique les valeurs aux lumières
        if (ambientRef.current) {
            ambientRef.current.color.copy(preset.ambient);
            ambientRef.current.intensity = preset.ambientIntensity;
        }

        if (sunRef.current) {
            sunRef.current.color.copy(preset.sun);
            sunRef.current.intensity = preset.sunIntensity;
            sunRef.current.position.copy(preset.sunPosition);
        }

        if (fillRef.current) {
            fillRef.current.color.copy(preset.fill);
            fillRef.current.intensity = preset.fillIntensity;
        }

        if (hemisphereRef.current) {
            hemisphereRef.current.color.copy(preset.skyColor);
            hemisphereRef.current.groundColor.copy(preset.groundColor);
            hemisphereRef.current.intensity = preset.hemisphereIntensity;
        }

        // mise à jour du background de la scène si activé
        if (updateBackground) {
            if (state.scene.background instanceof THREE.Color) {
                state.scene.background.copy(preset.background);
            } else {
                state.scene.background = preset.background.clone();
            }
        }
    });

    return (
        <>
            {/* lumière ambiante */}
            <ambientLight ref={ambientRef} intensity={0.5} color="#f5f5f0" />

            {/* soleil/lune principal avec ombres smooth */}
            <directionalLight
                ref={sunRef}
                position={[80, 100, 60]}
                intensity={1.6}
                color="#fffaf0"
                castShadow
                shadow-mapSize-width={4096}
                shadow-mapSize-height={4096}
                shadow-camera-near={1}
                shadow-camera-far={500}
                shadow-camera-left={-150}
                shadow-camera-right={150}
                shadow-camera-top={150}
                shadow-camera-bottom={-150}
                shadow-bias={-0.002}
                shadow-normalBias={0.04}
            />

            {/* lumière de remplissage */}
            <directionalLight
                ref={fillRef}
                position={[-50, 30, -40]}
                intensity={0.3}
                color="#87ceeb"
            />

            {/* lumière du ciel */}
            <hemisphereLight
                ref={hemisphereRef}
                color="#b0e0e6"
                groundColor="#8fbc8f"
                intensity={0.6}
            />
        </>
    );
}
