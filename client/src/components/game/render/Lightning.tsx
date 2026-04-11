import { useMemo } from 'react';
import * as THREE from 'three';

// palettes de couleurs
const DAY = {
    sun: '#fffaf0',
    sky: '#87ceeb',
    ground: '#8fbc8f',
    shadow: '#6a7b8c',
    rim: '#fff5e6',
    waterBase: '#1a5f8a',
    waterLine: '#ffffff',
};

const GOLDEN = {
    sun: '#ff8c42',
    glow: '#ffb366',
    salmon: '#ff9e7a',
    violet: '#6b4c9a',
    indigo: '#4a3a6e',
    magenta: '#e84a8a',
    sky: '#2d1b4e',
    waterBase: '#2a3b55',
    waterLine: '#ffccaa',
};

const NIGHT = {
    moon: '#b4c7dc',
    sky: '#0a0a1a',
    star: '#c4d4e8',
    deep: '#141428',
    purple: '#2a1a3a',
    magic: '#4ecdc4',
    waterBase: '#02040a',
    waterLine: '#1a2a3a',
};

// interpolation
function lerpColor(a: string, b: string, t: number): THREE.Color {
    return new THREE.Color(a).lerp(new THREE.Color(b), t);
}

function lerp(a: number, b: number, t: number): number {
    return a + (b - a) * t;
}

const NIGHT_TOTAL_RATIO = 30 / 150;
const NIGHT_EDGE_RATIO = NIGHT_TOTAL_RATIO / 2;
const TRANSITION_RATIO = 15 / 150;
const DAWN_END = NIGHT_EDGE_RATIO + TRANSITION_RATIO;
const DUSK_START = 1 - NIGHT_EDGE_RATIO - TRANSITION_RATIO;
const NIGHT_START = 1 - NIGHT_EDGE_RATIO;

// phases du cycle
function getPhase(t: number): { phase: 'night' | 'dawn' | 'day' | 'dusk', blend: number } {
    // 150s total: 30s night, 15s dawn, 90s day, 15s dusk
    if (t < NIGHT_EDGE_RATIO || t >= NIGHT_START) return { phase: 'night', blend: 0 };
    if (t < DAWN_END) return { phase: 'dawn', blend: (t - NIGHT_EDGE_RATIO) / TRANSITION_RATIO };
    if (t < DUSK_START) return { phase: 'day', blend: 0 };
    return { phase: 'dusk', blend: (t - DUSK_START) / TRANSITION_RATIO };
}

export function getCelestialPosition(timeOfDay: number): THREE.Vector3 {
    const angle = timeOfDay * Math.PI * 2 - Math.PI / 2;
    const h = Math.abs(Math.sin(angle)) * 40 + 60;
    // on garde une hauteur minimale de sécurité
    return new THREE.Vector3(Math.cos(angle) * 100, Math.max(h, 50), -60);
}

export function getCycleColors(timeOfDay: number) {
    const { phase, blend } = getPhase(timeOfDay);

    if (phase === 'night') {
        return {
            ambient: new THREE.Color(NIGHT.sky),
            sun: new THREE.Color(NIGHT.moon),
            fill: new THREE.Color(NIGHT.star),
            shadow: new THREE.Color(NIGHT.purple),
            hemiSky: new THREE.Color(NIGHT.deep),
            hemiGround: new THREE.Color(NIGHT.purple),
            waterBase: new THREE.Color(NIGHT.waterBase),
            waterLine: new THREE.Color(NIGHT.waterLine),
            sunI: 0.4, ambI: 0.15, fillI: 0.2, shadowI: 0.15, hemiI: 0.2,
        };
    }
    if (phase === 'day') {
        return {
            ambient: new THREE.Color(DAY.sky),
            sun: new THREE.Color(DAY.sun),
            fill: new THREE.Color(DAY.rim),
            shadow: new THREE.Color(DAY.shadow),
            hemiSky: new THREE.Color(DAY.sky),
            hemiGround: new THREE.Color(DAY.ground),
            waterBase: new THREE.Color(DAY.waterBase),
            waterLine: new THREE.Color(DAY.waterLine),
            sunI: 2.0, ambI: 0.5, fillI: 0.4, shadowI: 0.3, hemiI: 0.6,
        };
    }
    if (phase === 'dawn') {
        const t = blend;
        const ease = t * t; // Stay darker longer
        return {
            ambient: lerpColor(NIGHT.sky, DAY.sky, ease),
            sun: lerpColor(NIGHT.moon, DAY.sun, ease),
            fill: lerpColor(NIGHT.star, DAY.rim, ease),
            shadow: lerpColor(NIGHT.purple, DAY.shadow, ease),
            hemiSky: lerpColor(NIGHT.deep, DAY.sky, ease),
            hemiGround: lerpColor(NIGHT.purple, new THREE.Color(DAY.ground).multiplyScalar(0.7).getStyle(), ease), // Darker ground
            waterBase: lerpColor(NIGHT.waterBase, DAY.waterBase, t),
            waterLine: lerpColor(NIGHT.waterLine, DAY.waterLine, t),
            sunI: lerp(0.4, 2.0, ease), ambI: lerp(0.15, 0.5, ease), fillI: lerp(0.2, 0.4, ease),
            shadowI: lerp(0.15, 0.3, ease), hemiI: lerp(0.2, 0.6, ease),
        };
    }
    // dusk
    const t = blend;
    if (t < 0.5) {
        const s = t * 2;
        const ease = s * s;
        return {
            ambient: lerpColor(DAY.sky, GOLDEN.sky, ease),
            sun: lerpColor(DAY.sun, GOLDEN.sun, ease),
            fill: lerpColor(DAY.rim, GOLDEN.glow, ease),
            shadow: lerpColor(DAY.shadow, GOLDEN.violet, ease),
            hemiSky: lerpColor(DAY.sky, GOLDEN.salmon, ease),
            hemiGround: lerpColor(DAY.ground, GOLDEN.indigo, ease),
            waterBase: lerpColor(DAY.waterBase, GOLDEN.waterBase, s),
            waterLine: lerpColor(DAY.waterLine, GOLDEN.waterLine, s),
            sunI: lerp(2.0, 1.8, ease), ambI: lerp(0.5, 0.35, ease), fillI: lerp(0.4, 0.6, ease),
            shadowI: lerp(0.3, 0.4, ease), hemiI: lerp(0.6, 0.5, ease),
        };
    }
    const s = (t - 0.5) * 2;
    const ease = s * s;
    return {
        ambient: lerpColor(GOLDEN.sky, NIGHT.sky, ease),
        sun: lerpColor(GOLDEN.sun, NIGHT.moon, ease),
        fill: lerpColor(GOLDEN.glow, NIGHT.star, ease),
        shadow: lerpColor(GOLDEN.violet, NIGHT.purple, ease),
        hemiSky: lerpColor(GOLDEN.salmon, NIGHT.deep, ease),
        hemiGround: lerpColor(GOLDEN.indigo, NIGHT.purple, ease),
        waterBase: lerpColor(GOLDEN.waterBase, NIGHT.waterBase, s),
        waterLine: lerpColor(GOLDEN.waterLine, NIGHT.waterLine, s),
        sunI: lerp(1.8, 0.4, ease), ambI: lerp(0.35, 0.15, ease), fillI: lerp(0.6, 0.2, ease),
        shadowI: lerp(0.4, 0.15, ease), hemiI: lerp(0.5, 0.2, ease),
    };
}

interface Props {
    timeOfDay?: number;
    intensity?: number;
    shadowMapSize?: number;
}

export function Lightning({
    timeOfDay = 0.75,
    intensity = 1,
    shadowMapSize = 2048,
}: Props) {
    const { phase, blend } = getPhase(timeOfDay);

    // position soleil/lune
    const celestialPos = useMemo(() => {
        const angle = timeOfDay * Math.PI * 2 - Math.PI / 2;
        const h = Math.abs(Math.sin(angle)) * 40 + 60;
        // on garde une hauteur minimale de sécurité
        return [Math.cos(angle) * 100, Math.max(h, 50), -60] as [number, number, number];
    }, [timeOfDay]);

    const c = useMemo(() => {
        if (phase === 'night') {
            return {
                ambient: new THREE.Color(NIGHT.sky),
                sun: new THREE.Color(NIGHT.moon),
                fill: new THREE.Color(NIGHT.star),
                shadow: new THREE.Color(NIGHT.purple),
                hemiSky: new THREE.Color(NIGHT.deep),
                hemiGround: new THREE.Color(NIGHT.purple),
                sunI: 0.4, ambI: 0.15, fillI: 0.2, shadowI: 0.15, hemiI: 0.2,
            };
        }
        if (phase === 'day') {
            return {
                ambient: new THREE.Color(DAY.sky),
                sun: new THREE.Color(DAY.sun),
                fill: new THREE.Color(DAY.rim),
                shadow: new THREE.Color(DAY.shadow),
                hemiSky: new THREE.Color(DAY.sky),
                hemiGround: new THREE.Color(DAY.ground),
                sunI: 2.0, ambI: 0.5, fillI: 0.4, shadowI: 0.3, hemiI: 0.6,
            };
        }
        if (phase === 'dawn') {
            const t = blend;
            return {
                ambient: lerpColor(NIGHT.sky, DAY.sky, t),
                sun: lerpColor(NIGHT.moon, DAY.sun, t),
                fill: lerpColor(NIGHT.star, DAY.rim, t),
                shadow: lerpColor(NIGHT.purple, DAY.shadow, t),
                hemiSky: lerpColor(NIGHT.deep, DAY.sky, t),
                hemiGround: lerpColor(NIGHT.purple, DAY.ground, t),
                sunI: lerp(0.4, 2.0, t), ambI: lerp(0.15, 0.5, t), fillI: lerp(0.2, 0.4, t),
                shadowI: lerp(0.15, 0.3, t), hemiI: lerp(0.2, 0.6, t),
            };
        }
        // dusk
        const t = blend;
        if (t < 0.5) {
            const s = t * 2;
            return {
                ambient: lerpColor(DAY.sky, GOLDEN.sky, s),
                sun: lerpColor(DAY.sun, GOLDEN.sun, s),
                fill: lerpColor(DAY.rim, GOLDEN.glow, s),
                shadow: lerpColor(DAY.shadow, GOLDEN.violet, s),
                hemiSky: lerpColor(DAY.sky, GOLDEN.salmon, s),
                hemiGround: lerpColor(DAY.ground, GOLDEN.indigo, s),
                sunI: lerp(2.0, 1.8, s), ambI: lerp(0.5, 0.35, s), fillI: lerp(0.4, 0.6, s),
                shadowI: lerp(0.3, 0.4, s), hemiI: lerp(0.6, 0.5, s),
            };
        }
        const s = (t - 0.5) * 2;
        return {
            ambient: lerpColor(GOLDEN.sky, NIGHT.sky, s),
            sun: lerpColor(GOLDEN.sun, NIGHT.moon, s),
            fill: lerpColor(GOLDEN.glow, NIGHT.star, s),
            shadow: lerpColor(GOLDEN.violet, NIGHT.purple, s),
            hemiSky: lerpColor(GOLDEN.salmon, NIGHT.deep, s),
            hemiGround: lerpColor(GOLDEN.indigo, NIGHT.purple, s),
            sunI: lerp(1.8, 0.4, s), ambI: lerp(0.35, 0.15, s), fillI: lerp(0.6, 0.2, s),
            shadowI: lerp(0.4, 0.15, s), hemiI: lerp(0.5, 0.2, s),
        };
    }, [phase, blend]);

    return (
        <group name="day-cycle-lighting">
            <ambientLight color={c.ambient} intensity={c.ambI * intensity} />

            <directionalLight
                position={celestialPos}
                color={c.sun}
                intensity={c.sunI * intensity}
                castShadow
                shadow-mapSize-width={shadowMapSize}
                shadow-mapSize-height={shadowMapSize}
                shadow-camera-near={0.5}
                shadow-camera-far={500}
                shadow-camera-left={-200}
                shadow-camera-right={200}
                shadow-camera-top={200}
                shadow-camera-bottom={-200}
                shadow-bias={-0.0003}
                shadow-normalBias={0.02}
                shadow-radius={4}
            />

            <directionalLight position={[60, 50, -40]} color={c.fill} intensity={c.fillI * intensity} />
            <directionalLight position={[-80, 40, 60]} color={c.shadow} intensity={c.shadowI * intensity} />
            <hemisphereLight color={c.hemiSky} groundColor={c.hemiGround} intensity={c.hemiI * intensity} />
        </group>
    );
}
