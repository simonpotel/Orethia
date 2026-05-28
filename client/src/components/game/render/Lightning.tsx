import { useMemo, useRef, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

const NIGHT = {
    sky: '#07111f',
    deep: '#0b1424',
    moon: '#c9dcff',
    star: '#7fdcff',
    aurora: '#63d6ff',
    rim: '#5f7dff',
    ground: '#111928',
    waterBase: '#07152c',
    waterLine: '#e8fbff',
};

const DAWN = {
    sky: '#41265f',
    low: '#ff7a3d',
    sun: '#ffd27a',
    rim: '#ff4fa3',
    ground: '#4b3458',
    mist: '#9d5b89',
    waterBase: '#123f66',
    waterLine: '#fff0d8',
};

const DAY = {
    sky: '#66a5c4',
    sun: '#fff1c8',
    rim: '#ffbf72',
    ground: '#5b6b55',
    shadow: '#331b5f',
    mist: '#8fc8d4',
    waterBase: '#155a78',
    waterLine: '#f2fbff',
};

const DUSK = {
    sky: '#24123d',
    fire: '#ff7a2f',
    blood: '#7b245f',
    sun: '#ffb84a',
    violet: '#331b5f',
    indigo: '#100a22',
    rim: '#ff4fa3',
    ground: '#1f132b',
    waterBase: '#0b1837',
    waterLine: '#ffe8f6',
};

const c = (hex: string) => new THREE.Color(hex);

function lerpColor(a: string, b: string, t: number): THREE.Color {
    return c(a).lerp(c(b), t);
}

function lerp(a: number, b: number, t: number): number {
    return a + (b - a) * t;
}

function smoothstep(e0: number, e1: number, x: number): number {
    const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
    return t * t * (3 - 2 * t);
}

const NIGHT_RATIO = 30 / 150;
const EDGE = NIGHT_RATIO / 2;
const TRANS = 15 / 150;
const DAWN_END = EDGE + TRANS;
const DUSK_START = 1 - EDGE - TRANS;
const NIGHT_START = 1 - EDGE;

export function getCelestialPosition(t: number): THREE.Vector3 {
    const a = t * Math.PI * 2 - Math.PI / 2;
    const h = Math.abs(Math.sin(a)) * 45 + 35;
    return new THREE.Vector3(Math.cos(a) * 120, Math.max(h, 30), Math.sin(a * 0.5) * 60 - 40);
}

function getPhase(t: number): { phase: 'night' | 'dawn' | 'day' | 'dusk'; blend: number } {
    if (t < EDGE || t >= NIGHT_START) return { phase: 'night', blend: 0 };
    if (t < DAWN_END) return { phase: 'dawn', blend: (t - EDGE) / TRANS };
    if (t < DUSK_START) return { phase: 'day', blend: 0 };
    return { phase: 'dusk', blend: (t - DUSK_START) / TRANS };
}

export interface CycleColors {
    ambient: THREE.Color;
    sun: THREE.Color;
    fill: THREE.Color;
    shadow: THREE.Color;
    hemiSky: THREE.Color;
    hemiGround: THREE.Color;
    fog: THREE.Color;
    rim: THREE.Color;
    waterBase: THREE.Color;
    waterLine: THREE.Color;
    sunI: number;
    ambI: number;
    fillI: number;
    shadowI: number;
    hemiI: number;
    rimI: number;
    fogDensity: number;
    auroraI: number;
}

function nightColors(): CycleColors {
    return {
        ambient: c(NIGHT.deep),
        sun: c(NIGHT.moon),
        fill: c(NIGHT.star),
        shadow: c(NIGHT.rim),
        hemiSky: c(NIGHT.sky),
        hemiGround: c(NIGHT.ground),
        fog: c(NIGHT.deep),
        rim: c(NIGHT.aurora),
        waterBase: c(NIGHT.waterBase),
        waterLine: c(NIGHT.waterLine),
        sunI: 0.48, ambI: 0.34, fillI: 0.24, shadowI: 0.1, hemiI: 0.5, rimI: 0.36, fogDensity: 0.0017, auroraI: 1.0,
    };
}

function dayColors(): CycleColors {
    return {
        ambient: c(DAY.sky),
        sun: c(DAY.sun),
        fill: c(DAY.rim),
        shadow: c(DAY.shadow),
        hemiSky: c(DAY.sky),
        hemiGround: c(DAY.ground),
        fog: c(DAY.mist),
        rim: c(DAY.rim),
        waterBase: c(DAY.waterBase),
        waterLine: c(DAY.waterLine),
        sunI: 1.9, ambI: 0.48, fillI: 0.42, shadowI: 0.28, hemiI: 0.62, rimI: 0.28, fogDensity: 0.0012, auroraI: 0.0,
    };
}

function dawnColors(blend: number): CycleColors {
    const e = smoothstep(0, 1, blend);
    return {
        ambient: lerpColor(NIGHT.deep, DAWN.sky, e),
        sun: lerpColor(NIGHT.moon, DAWN.sun, e),
        fill: lerpColor(NIGHT.star, DAWN.rim, e),
        shadow: lerpColor(NIGHT.rim, DAY.shadow, e),
        hemiSky: lerpColor(NIGHT.sky, DAWN.low, e),
        hemiGround: lerpColor(NIGHT.ground, DAWN.ground, e),
        fog: lerpColor(NIGHT.deep, DAWN.mist, e),
        rim: lerpColor(NIGHT.aurora, DAWN.rim, e),
        waterBase: lerpColor(NIGHT.waterBase, DAWN.waterBase, e),
        waterLine: lerpColor(NIGHT.waterLine, DAWN.waterLine, e),
        sunI: lerp(0.48, 1.75, e),
        ambI: lerp(0.34, 0.48, e),
        fillI: lerp(0.24, 0.46, e),
        shadowI: lerp(0.1, 0.3, e),
        hemiI: lerp(0.5, 0.58, e),
        rimI: lerp(0.36, 0.78, e),
        fogDensity: lerp(0.0017, 0.0017, e),
        auroraI: lerp(1.0, 0.0, e),
    };
}

function duskColors(blend: number): CycleColors {
    if (blend < 0.55) {
        const s = blend / 0.55;
        const e = smoothstep(0, 1, s);
        return {
            ambient: lerpColor(DAY.sky, DUSK.fire, e),
            sun: lerpColor(DAY.sun, DUSK.sun, e),
            fill: lerpColor(DAY.rim, DUSK.rim, e),
            shadow: lerpColor(DAY.shadow, DUSK.violet, e),
            hemiSky: lerpColor(DAY.sky, DUSK.blood, e),
            hemiGround: lerpColor(DAY.ground, DUSK.indigo, e),
            fog: lerpColor(DAY.mist, DUSK.fire, e * 0.7),
            rim: lerpColor(DAY.rim, DUSK.rim, e),
            waterBase: lerpColor(DAY.waterBase, DUSK.waterBase, s),
            waterLine: lerpColor(DAY.waterLine, DUSK.waterLine, s),
            sunI: lerp(1.9, 1.65, e),
            ambI: lerp(0.48, 0.36, e),
            fillI: lerp(0.42, 0.56, e),
            shadowI: lerp(0.28, 0.36, e),
            hemiI: lerp(0.62, 0.46, e),
            rimI: lerp(0.28, 0.9, e),
            fogDensity: lerp(0.0012, 0.0032, e),
            auroraI: 0.0,
        };
    }
    const s = (blend - 0.55) / 0.45;
    const e = smoothstep(0, 1, s);
    return {
        ambient: lerpColor(DUSK.fire, NIGHT.deep, e),
        sun: lerpColor(DUSK.sun, NIGHT.moon, e),
        fill: lerpColor(DUSK.rim, NIGHT.star, e),
        shadow: lerpColor(DUSK.violet, NIGHT.rim, e),
        hemiSky: lerpColor(DUSK.blood, NIGHT.sky, e),
        hemiGround: lerpColor(DUSK.indigo, NIGHT.ground, e),
        fog: lerpColor(DUSK.fire, NIGHT.deep, e),
        rim: lerpColor(DUSK.rim, NIGHT.aurora, e),
        waterBase: lerpColor(DUSK.waterBase, NIGHT.waterBase, e),
        waterLine: lerpColor(DUSK.waterLine, NIGHT.waterLine, e),
        sunI: lerp(1.65, 0.48, e),
        ambI: lerp(0.36, 0.34, e),
        fillI: lerp(0.56, 0.24, e),
        shadowI: lerp(0.36, 0.1, e),
        hemiI: lerp(0.46, 0.5, e),
        rimI: lerp(1.05, 0.36, e),
        fogDensity: lerp(0.0034, 0.0017, e),
        auroraI: lerp(0.0, 1.0, e),
    };
}

export function getCycleColors(timeOfDay: number): CycleColors {
    const { phase, blend } = getPhase(timeOfDay);
    if (phase === 'night') return nightColors();
    if (phase === 'day') return dayColors();
    if (phase === 'dawn') return dawnColors(blend);
    return duskColors(blend);
}

interface Props {
    timeOfDay?: number;
    intensity?: number;
    shadowMapSize?: number;
    enableFog?: boolean;
    shadowsEnabled?: boolean;
}

export function Lightning({
    timeOfDay = 0.75,
    intensity = 1,
    shadowMapSize = 2048,
    enableFog = true,
    shadowsEnabled = true,
}: Props) {
    const quantT = Math.round(timeOfDay * 600) / 600;
    const colors = useMemo(() => getCycleColors(quantT), [quantT]);
    const celestial = useMemo(() => {
        const p = getCelestialPosition(quantT);
        return [p.x, p.y, p.z] as [number, number, number];
    }, [quantT]);

    const groupRef = useRef<THREE.Group>(null);
    const ambientRef = useRef<THREE.AmbientLight>(null);
    const sunRef = useRef<THREE.DirectionalLight>(null);
    const fillRef = useRef<THREE.DirectionalLight>(null);
    const shadowRef = useRef<THREE.DirectionalLight>(null);
    const hemiRef = useRef<THREE.HemisphereLight>(null);
    const rimRef = useRef<THREE.DirectionalLight>(null);
    const fogRef = useRef<THREE.FogExp2 | null>(null);
    const sceneFogBoundRef = useRef<THREE.Scene | null>(null);
    const auroraPulse = useRef(0);

    useFrame((state, delta) => {
        const s = 6 * delta;
        auroraPulse.current += delta;

        if (ambientRef.current) {
            ambientRef.current.color.lerp(colors.ambient, s);
            ambientRef.current.intensity = lerp(ambientRef.current.intensity, colors.ambI * intensity, s);
        }
        if (sunRef.current) {
            sunRef.current.color.lerp(colors.sun, s);
            sunRef.current.intensity = lerp(sunRef.current.intensity, colors.sunI * intensity, s);
        }
        if (fillRef.current) {
            fillRef.current.color.lerp(colors.fill, s);
            fillRef.current.intensity = lerp(fillRef.current.intensity, colors.fillI * intensity, s);
        }
        if (shadowRef.current) {
            shadowRef.current.color.lerp(colors.shadow, s);
            shadowRef.current.intensity = lerp(shadowRef.current.intensity, colors.shadowI * intensity, s);
        }
        if (hemiRef.current) {
            hemiRef.current.color.lerp(colors.hemiSky, s);
            hemiRef.current.groundColor.lerp(colors.hemiGround, s);
            hemiRef.current.intensity = lerp(hemiRef.current.intensity, colors.hemiI * intensity, s);
        }
        if (rimRef.current) {
            rimRef.current.color.lerp(colors.rim, s);
            const auroraFlicker = 1 + Math.sin(auroraPulse.current * 0.8) * 0.15 + Math.sin(auroraPulse.current * 2.3) * 0.08;
            const pulse = colors.auroraI > 0.01 ? auroraFlicker : 1;
            rimRef.current.intensity = lerp(rimRef.current.intensity, colors.rimI * intensity * pulse, s);
        }

        if (enableFog) {
            const scene = state.scene;
            if (sceneFogBoundRef.current !== scene) {
                if (!(scene.fog instanceof THREE.FogExp2)) {
                    scene.fog = new THREE.FogExp2(colors.fog.getHex(), colors.fogDensity);
                }
                fogRef.current = scene.fog as THREE.FogExp2;
                sceneFogBoundRef.current = scene;
            }
            const f = fogRef.current;
            if (f) {
                f.color.lerp(colors.fog, s);
                f.density = lerp(f.density, colors.fogDensity, s);
            }
        }
    });

    useEffect(() => {
        return () => {
            if (sceneFogBoundRef.current) {
                sceneFogBoundRef.current.fog = null;
            }
        };
    }, []);


    return (
        <group ref={groupRef} name="viking-day-cycle">
            <ambientLight ref={ambientRef} color={colors.ambient} intensity={colors.ambI * intensity} />

            <directionalLight
                ref={sunRef}
                position={celestial}
                color={colors.sun}
                intensity={colors.sunI * intensity}
                castShadow={shadowsEnabled}
                shadow-mapSize-width={shadowMapSize}
                shadow-mapSize-height={shadowMapSize}
                shadow-camera-near={0.5}
                shadow-camera-far={600}
                shadow-camera-left={-235}
                shadow-camera-right={235}
                shadow-camera-top={235}
                shadow-camera-bottom={-235}
                shadow-bias={0.0001}
                shadow-normalBias={0.04}
                shadow-radius={6}
            />

            <directionalLight
                ref={fillRef}
                position={[80, 40, -50]}
                color={colors.fill}
                intensity={colors.fillI * intensity}
            />

            <directionalLight
                ref={shadowRef}
                position={[-90, 35, 70]}
                color={colors.shadow}
                intensity={colors.shadowI * intensity}
            />

            <directionalLight
                ref={rimRef}
                position={[-20, 70, 110]}
                color={colors.rim}
                intensity={colors.rimI * intensity}
            />

            <hemisphereLight
                ref={hemiRef}
                color={colors.hemiSky}
                groundColor={colors.hemiGround}
                intensity={colors.hemiI * intensity}
            />
        </group>
    );
}
