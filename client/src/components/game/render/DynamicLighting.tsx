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
        ambient: new THREE.Color('#f5f5f0'),
        ambientIntensity: 0.5,
        sun: new THREE.Color('#fffaf0'),
        sunIntensity: 1.6,
        sunPosition: new THREE.Vector3(80, 100, 60),
        fill: new THREE.Color('#87ceeb'),
        fillIntensity: 0.3,
        skyColor: new THREE.Color('#b0e0e6'),
        groundColor: new THREE.Color('#8fbc8f'),
        hemisphereIntensity: 0.6,
        background: new THREE.Color('#87ceeb'),
    },
    sunset: {
        ambient: new THREE.Color('#ffb89a'),
        ambientIntensity: 0.4,
        sun: new THREE.Color('#ff6b35'),
        sunIntensity: 1.4,
        sunPosition: new THREE.Vector3(120, 30, -80),
        fill: new THREE.Color('#7b68ee'),
        fillIntensity: 0.25,
        skyColor: new THREE.Color('#ffd4a6'),
        groundColor: new THREE.Color('#4169e1'),
        hemisphereIntensity: 0.5,
        background: new THREE.Color('#ff7f50'),
    },
    night: {
        // nuit stylée bleu/violet avec lune brillante
        ambient: new THREE.Color('#2a2a4a'),
        ambientIntensity: 0.45,
        sun: new THREE.Color('#a0a0e0'),  // lune bleutée brillante
        sunIntensity: 0.8,
        sunPosition: new THREE.Vector3(-60, 80, 40),
        fill: new THREE.Color('#4a4a70'),  // reflet violet
        fillIntensity: 0.35,
        skyColor: new THREE.Color('#1e1e3f'),  // ciel bleu nuit
        groundColor: new THREE.Color('#151530'),
        hemisphereIntensity: 0.5,
        background: new THREE.Color('#0f0f25'),  // fond bleu très foncé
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

export function DynamicLighting({ cycleDuration = 60, manualTime, updateBackground = true }: DynamicLightingProps) {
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

        if (cycleTime < 0.4) {
            // jour
            preset = PRESETS.day;
        } else if (cycleTime < 0.5) {
            // transition jour -> coucher
            const t = smoothstep((cycleTime - 0.4) / 0.1);
            preset = lerpPreset(PRESETS.day, PRESETS.sunset, t);
        } else if (cycleTime < 0.6) {
            // transition coucher -> nuit
            const t = smoothstep((cycleTime - 0.5) / 0.1);
            preset = lerpPreset(PRESETS.sunset, PRESETS.night, t);
        } else if (cycleTime < 0.9) {
            // nuit
            preset = PRESETS.night;
        } else {
            // transition nuit -> jour
            const t = smoothstep((cycleTime - 0.9) / 0.1);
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
                shadow-bias={-0.0001}
                shadow-normalBias={0.05}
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
