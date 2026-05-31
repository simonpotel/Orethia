import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls as DreiOrbitControls } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import * as THREE from 'three';
import { useGameState } from '@/hooks/useGameState';
import { FALLBACK_MAP_BOUNDS, getMapBoundsFromTiles, type WorldMapBounds } from '@/game/mapBounds';
import { cameraView } from '@/game/cameraView';

const ISOMETRIC_POLAR_ANGLE = Math.PI / 4;
const EDGE_OCEAN_MARGIN = 12;
const MAX_TARGET_OFFSET_X_FACTOR = 0.38;
const MAX_TARGET_OFFSET_Z_FACTOR = 0.28;
const DEFAULT_FOCUS_DURATION_MS = 900;

interface IsometricControlsProps {
    minZoom?: number;
    maxZoom?: number;
    panSpeed?: number;
}

function clampValue(value: number, min: number, max: number): number {
    return Math.max(min, Math.min(max, value));
}

function moveCameraTarget(camera: THREE.Camera, target: THREE.Vector3, nextX: number, nextZ: number): boolean {
    const shiftX = nextX - target.x;
    const shiftZ = nextZ - target.z;
    if (Math.abs(shiftX) < 0.001 && Math.abs(shiftZ) < 0.001) return false;

    target.x = nextX;
    target.z = nextZ;
    camera.position.x += shiftX;
    camera.position.z += shiftZ;
    return true;
}

function clampCameraTargetToMap(
    camera: THREE.Camera,
    target: THREE.Vector3,
    bounds: WorldMapBounds,
): boolean {
    if (camera.type !== 'OrthographicCamera') return false;

    const maxOffsetX = bounds.width * MAX_TARGET_OFFSET_X_FACTOR + EDGE_OCEAN_MARGIN;
    const maxOffsetZ = bounds.depth * MAX_TARGET_OFFSET_Z_FACTOR + EDGE_OCEAN_MARGIN;

    const nextX = clampValue(target.x, bounds.centerX - maxOffsetX, bounds.centerX + maxOffsetX);
    const nextZ = clampValue(target.z, bounds.centerZ - maxOffsetZ, bounds.centerZ + maxOffsetZ);

    return moveCameraTarget(camera, target, nextX, nextZ);
}

function easeOutCubic(t: number): number {
    return 1 - Math.pow(1 - t, 3);
}

export function IsometricControls({
    minZoom = 4,
    maxZoom = 60,
    panSpeed = 1.5,
}: IsometricControlsProps) {
    const controlsRef = useRef<OrbitControlsImpl>(null);
    const { camera } = useThree();
    const mapTiles = useGameState(s => s.map.tiles);
    const mapSeed = useGameState(s => s.map.seed);
    const mapRadius = useGameState(s => s.map.radius);
    const totalTiles = useGameState(s => s.mapLoad.totalTiles);
    const mapBounds = useMemo(() => getMapBoundsFromTiles(mapTiles, 8, false), [mapTiles]);
    const mapReady = mapTiles.length > 0 && (totalTiles <= 0 || mapTiles.length >= totalTiles);
    const clampBounds = mapReady ? mapBounds : FALLBACK_MAP_BOUNDS;
    const mapKey = useMemo(() => {
        if (!mapReady) return null;
        return [mapSeed, mapRadius, totalTiles].join(':');
    }, [mapReady, mapSeed, mapRadius, totalTiles]);
    const centeredMapKeyRef = useRef<string | null>(null);
    const keys = useRef<Record<string, boolean>>({});
    const focusAnimationRef = useRef<{
        startTime: number;
        durationMs: number;
        fromX: number;
        fromZ: number;
        toX: number;
        toZ: number;
        fromZoom: number;
        toZoom: number;
    } | null>(null);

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

    useEffect(() => {
        if (!controlsRef.current || !mapKey || centeredMapKeyRef.current === mapKey) return;
        centeredMapKeyRef.current = mapKey;
        moveCameraTarget(camera, controlsRef.current.target, mapBounds.centerX, mapBounds.centerZ);
        controlsRef.current.update();
    }, [camera, mapBounds, mapKey]);

    useEffect(() => {
        const handleCenter = (e: Event) => {
            if (!controlsRef.current) return;
            const { x, z } = (e as CustomEvent<{ x: number; z: number }>).detail;
            const target = controlsRef.current.target;

            moveCameraTarget(camera, target, x, z);
            clampCameraTargetToMap(camera, target, clampBounds);
            controlsRef.current.update();
        };

        window.addEventListener('rts-camera-center', handleCenter);
        return () => window.removeEventListener('rts-camera-center', handleCenter);
    }, [camera, clampBounds]);

    useEffect(() => {
        const handleFocus = (e: Event) => {
            if (!controlsRef.current || camera.type !== 'OrthographicCamera') return;
            const detail = (e as CustomEvent<{ x: number; z: number; zoom?: number; durationMs?: number }>).detail;
            if (!detail || !Number.isFinite(detail.x) || !Number.isFinite(detail.z)) return;

            const target = controlsRef.current.target;
            const requestedZoom = typeof detail.zoom === 'number' ? detail.zoom : (camera as THREE.OrthographicCamera).zoom;
            focusAnimationRef.current = {
                startTime: performance.now(),
                durationMs: Math.max(120, detail.durationMs ?? DEFAULT_FOCUS_DURATION_MS),
                fromX: target.x,
                fromZ: target.z,
                toX: detail.x,
                toZ: detail.z,
                fromZoom: (camera as THREE.OrthographicCamera).zoom,
                toZoom: clampValue(requestedZoom, minZoom, maxZoom),
            };
        };

        window.addEventListener('rts-camera-focus', handleFocus);
        return () => window.removeEventListener('rts-camera-focus', handleFocus);
    }, [camera, maxZoom, minZoom]);

    useFrame((_, delta) => {
        if (!controlsRef.current) return;

        (camera as any)._target = controlsRef.current.target;

        // publie la vue caméra pour les overlays (minimap rotative).
        // on prend les axes locaux de la caméra projetés sur xz pour garder
        // exactement la même orientation que ce que voit le joueur.
        const tgt = controlsRef.current.target;
        const right = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion);
        const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
        const rLen = Math.hypot(right.x, right.z) || 1;
        const fLen = Math.hypot(forward.x, forward.z) || 1;
        cameraView.targetX = tgt.x;
        cameraView.targetZ = tgt.z;
        cameraView.rightX = right.x / rLen;
        cameraView.rightZ = right.z / rLen;
        cameraView.forwardX = forward.x / fLen;
        cameraView.forwardZ = forward.z / fLen;
        cameraView.zoom = (camera as THREE.OrthographicCamera).zoom || cameraView.zoom;

        const focusAnimation = focusAnimationRef.current;
        if (focusAnimation) {
            const elapsed = performance.now() - focusAnimation.startTime;
            const t = Math.min(1, elapsed / focusAnimation.durationMs);
            const eased = easeOutCubic(t);
            const target = controlsRef.current.target;
            const nextX = THREE.MathUtils.lerp(focusAnimation.fromX, focusAnimation.toX, eased);
            const nextZ = THREE.MathUtils.lerp(focusAnimation.fromZ, focusAnimation.toZ, eased);

            moveCameraTarget(camera, target, nextX, nextZ);
            if (camera.type === 'OrthographicCamera') {
                const ortho = camera as THREE.OrthographicCamera;
                ortho.zoom = THREE.MathUtils.lerp(focusAnimation.fromZoom, focusAnimation.toZoom, eased);
                ortho.updateProjectionMatrix();
            }
            clampCameraTargetToMap(camera, target, clampBounds);
            controlsRef.current.update();

            if (t >= 1) {
                focusAnimationRef.current = null;
            }
            return;
        }

        const speed = 15 * delta * (camera.type === 'OrthographicCamera' ? 10 / (camera as THREE.OrthographicCamera).zoom : 1);
        const moveX = (keys.current['d'] || keys.current['arrowright'] ? 1 : 0) - (keys.current['q'] || keys.current['a'] || keys.current['arrowleft'] ? 1 : 0);
        const moveZ = (keys.current['s'] || keys.current['arrowdown'] ? 1 : 0) - (keys.current['z'] || keys.current['w'] || keys.current['arrowup'] ? 1 : 0);

        if (moveX !== 0 || moveZ !== 0) {
            const target = controlsRef.current.target;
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

        if (clampCameraTargetToMap(camera, controlsRef.current.target, clampBounds)) {
            controlsRef.current.update();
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
            minPolarAngle={ISOMETRIC_POLAR_ANGLE}
            maxPolarAngle={ISOMETRIC_POLAR_ANGLE}
            minAzimuthAngle={-Infinity}
            maxAzimuthAngle={Infinity}
            mouseButtons={{
                LEFT: (isShiftHeld && !isSpaceHeld) ? undefined : 2,
                MIDDLE: 2,
                RIGHT: 0,
            }}
            touches={{
                ONE: undefined,
                TWO: 2,
            }}
        />
    );
}
