import { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Canvas, useThree, useFrame } from '@react-three/fiber';
import { useGameState } from '@/hooks/useGameState';
import { Models } from '@/components/game/entities/Models';
import { Terrain } from '@/components/game/world/Terrain';
import { Water } from '@/components/game/world/Water';
import { Wind } from '@/components/game/world/Wind';
import { Rain } from '@/components/game/world/Rain';
import { Snow } from '@/components/game/world/Snow';
import { Birds } from '@/components/game/world/Birds';
import { Sun } from '@/components/game/world/Sun';
import { IsometricCamera } from '@/components/game/render/IsometricCamera';
import { SceneLoader } from '@/components/game/render/SceneLoader';
import { Lightning } from '@/components/game/render/Lightning';
//import { CampBoundaries } from '@/components/game/render/CampBoundaries';
import { StatsMonitor, GpuStatsCapture } from '@/components/debug/StatsMonitor';
import { IsometricControls } from '@/components/game/render/IsometricControls';
import { CampMarkers } from '@/components/game/render/CampMarkers';
import { TroopIndicators } from '@/components/game/render/TroopIndicators';
import { SelectionRings } from '@/components/game/render/SelectionRings';
import { TroopOutlines } from '@/components/game/render/TroopOutlines';
import { SelectionBox } from '@/components/game/render/SelectionBox';
import { WorldPostFX } from '@/components/game/render/WorldPostFX';
import { TroopSelectionBar } from '@/components/game/hud/TroopSelectionBar';
import { Text as DreiText } from '@react-three/drei';
import { XR, useXR, XROrigin } from '@react-three/xr';
import { xrStore as store } from '@/store/xrStore';
import { Button } from '@/components/ui/Button';
import { ParticlesWrapper } from '@/components/ui/UIParticle';
import { ui } from '@/components/ui/theme';
import { GameHUD } from '@/components/game/hud/GameHUD';
import { MapLoadingOverlay } from '@/components/game/hud/MapLoadingOverlay';
import { CampType, type EntityState, type PacketVRPlayerUpdate } from '@/network/client/messageTypes';
import type { CampState } from '@/store/stateTypes';
import { game } from '@/store/gameStore';
import { EffectOverlay } from '@/components/editor/EffectOverlay';
import { CollisionDebug } from '@/components/debug/CollisionDebug';
import { InterpolationVisualizer } from '@/components/debug/InterpolationVisualizer';
import { EntityInterpolationManager } from '@/components/game/entities/EntityInterpolationManager';
import { useRTSControls } from '@/hooks/useRTSControls';
import { getMapBoundsFromTiles } from '@/game/mapBounds';
import { useInterpolationVisualizerEnabled } from '@/hooks/useInterpolationDebug';
import * as THREE from 'three';
const LOCOMOTION_CONFIG = {
    SPEED: 4.0,
    SPEED_BOOST: 10.0,
    SNAP_TURN_ANGLE: Math.PI / 4,
    DEADZONE: 0.1,
};

const AR_SCALE = 0.35;
const AR_OFFSET = new THREE.Vector3(0, -0.6, -1.2);

function XRLocomotion() {
    const originRef = useRef<THREE.Group>(null);
    const keysPressed = useRef<Set<string>>(new Set());
    const snapTurnCooldown = useRef(false);
    const { camera, gl } = useThree();
    const lastSendTime = useRef(0);

    useEffect(() => {
        const hDown = (e: KeyboardEvent) => keysPressed.current.add(e.key.toLowerCase());
        const hUp = (e: KeyboardEvent) => keysPressed.current.delete(e.key.toLowerCase());
        window.addEventListener('keydown', hDown);
        window.addEventListener('keyup', hUp);
        return () => {
            window.removeEventListener('keydown', hDown);
            window.removeEventListener('keyup', hUp);
        };
    }, []);

    useFrame((state, delta) => {
        if (!originRef.current) return;

        const session = gl.xr.getSession();
        const keys = keysPressed.current;
        let moveX = 0, moveZ = 0, moveY = 0;
        let isBoosting = keys.has('control');

        if (keys.has('z') || keys.has('w') || keys.has('arrowup')) moveZ -= 1;
        if (keys.has('s') || keys.has('arrowdown')) moveZ += 1;
        if (keys.has('q') || keys.has('a') || keys.has('arrowleft')) moveX -= 1;
        if (keys.has('d') || keys.has('arrowright')) moveX += 1;
        if (keys.has(' ')) moveY += 1;
        if (keys.has('shift')) moveY -= 1;

        if (session) {
            for (const source of session.inputSources) {
                const gp = source.gamepad;
                if (!gp) continue;

                if (gp.buttons[0]?.pressed || gp.buttons[1]?.pressed) isBoosting = true;

                const axes = gp.axes;
                const sx = axes.length > 2 ? axes[2] : axes[0];
                const sy = axes.length > 2 ? axes[3] : axes[1];

                if (source.handedness === 'left') {
                    if (Math.abs(sx) > LOCOMOTION_CONFIG.DEADZONE) moveX += sx;
                    if (Math.abs(sy) > LOCOMOTION_CONFIG.DEADZONE) moveZ += sy;
                } else if (source.handedness === 'right') {
                    if (Math.abs(sy) > LOCOMOTION_CONFIG.DEADZONE) moveY -= sy;
                    if (Math.abs(sx) > 0.7 && !snapTurnCooldown.current) {
                        originRef.current.rotation.y += sx > 0 ? -LOCOMOTION_CONFIG.SNAP_TURN_ANGLE : LOCOMOTION_CONFIG.SNAP_TURN_ANGLE;
                        snapTurnCooldown.current = true;
                    } else if (Math.abs(sx) <= 0.7) {
                        snapTurnCooldown.current = false;
                    }
                }
            }
        }

        const forward = new THREE.Vector3();
        camera.getWorldDirection(forward);
        forward.y = 0;
        forward.normalize();

        const right = new THREE.Vector3().crossVectors(forward, new THREE.Vector3(0, 1, 0)).negate();
        const inputMag = Math.min(1, new THREE.Vector2(moveX, moveZ).length());
        const moveDir = new THREE.Vector3().addScaledVector(forward, -moveZ).addScaledVector(right, moveX);

        if (moveDir.length() > 0) moveDir.normalize().multiplyScalar(inputMag);

        const finalMove = new THREE.Vector3(moveDir.x, moveY, moveDir.z);
        const speed = isBoosting ? LOCOMOTION_CONFIG.SPEED_BOOST : LOCOMOTION_CONFIG.SPEED;
        originRef.current.position.add(finalMove.multiplyScalar(speed * delta));

        const now = state.clock.elapsedTime;
        if (now - lastSendTime.current > 0.05) {
            lastSendTime.current = now;

            const worldPos = new THREE.Vector3();
            camera.getWorldPosition(worldPos);

            // Conversion World -> Game Space
            // P_reel = P_jeu * SCALE + OFFSET
            // P_jeu = (P_reel - OFFSET) / SCALE
            worldPos.sub(AR_OFFSET).divideScalar(AR_SCALE);

            const worldRot = new THREE.Quaternion();
            camera.getWorldQuaternion(worldRot);
            const euler = new THREE.Euler().setFromQuaternion(worldRot);

            game.sendVRPosition(
                worldPos.x, worldPos.y, worldPos.z,
                euler.x, euler.y, euler.z,
                true
            );
        }
    });

    return <XROrigin ref={originRef} />;
}

/* store is now imported */

function VRPlayers({ vrPlayers, selfPlayerId }: { vrPlayers?: Map<number, PacketVRPlayerUpdate>, selfPlayerId: number | null }) {
    // Debug log throttled
    useFrame((state) => {
        if (state.clock.elapsedTime % 2 < 0.1 && vrPlayers) {
            // console.log("VRPlayers:", vrPlayers.size, Array.from(vrPlayers.values()).map(p => ({id: p.playerId, pos: [p.x, p.y, p.z]})));
        }
    });

    if (!vrPlayers) return null;

    return (
        <group>
            {Array.from(vrPlayers.values()).map(player => {
                if (player.playerId === selfPlayerId) return null;
                return (
                    <group key={player.playerId} position={[player.x, player.y, player.z]} rotation={[player.rotX, player.rotY, player.rotZ]}>
                        {/* Main Cube */}
                        <mesh>
                            <boxGeometry args={[5, 5, 5]} />
                            <meshStandardMaterial color="#ffffffff" transparent opacity={0.6} side={THREE.DoubleSide} />
                        </mesh>
                        {/* Direction indicator (Nose) */}
                        <mesh position={[0, 0, -0.3]} scale={[0.1, 0.1, 0.5]}>
                            <boxGeometry />
                            <meshStandardMaterial color="yellow" />
                        </mesh>
                        {/* Altitude Debug */}
                        <mesh position={[0, 0.6, 0]}>
                            <sphereGeometry args={[0.1]} />
                            <meshBasicMaterial color="white" />
                        </mesh>
                        <axesHelper args={[5]} />
                        <DreiText
                            position={[0, 10, 0]}
                            fontSize={15}
                            color="white"
                            anchorX="center"
                            anchorY="middle"
                        >
                            VR
                        </DreiText>
                    </group>
                );
            })}
        </group>
    );
}

const CAMP_SCREEN_HIT_MIN_PX = 48;
const CAMP_SCREEN_HIT_MAX_PX = 96;
const CAMP_SCREEN_BOX_PAD_PX = 18;
const _campScreenHitVec = new THREE.Vector3();

function getScreenHitRadius(camera: THREE.Camera): number {
    const orthoZoom = (camera as THREE.OrthographicCamera).isOrthographicCamera
        ? Math.max(1, (camera as THREE.OrthographicCamera).zoom)
        : 1;
    return THREE.MathUtils.clamp(320 / orthoZoom, CAMP_SCREEN_HIT_MIN_PX, CAMP_SCREEN_HIT_MAX_PX);
}

function distanceSqToProjectedPoint(
    x: number,
    y: number,
    worldX: number,
    worldY: number,
    worldZ: number,
    camera: THREE.Camera,
    width: number,
    height: number,
): number | null {
    _campScreenHitVec.set(worldX, worldY, worldZ).project(camera);
    if (_campScreenHitVec.z < -1 || _campScreenHitVec.z > 1) return null;

    const sx = (_campScreenHitVec.x * 0.5 + 0.5) * width;
    const sy = (-_campScreenHitVec.y * 0.5 + 0.5) * height;
    const dx = sx - x;
    const dy = sy - y;
    return dx * dx + dy * dy;
}

function distanceSqToProjectedEntityBox(
    x: number,
    y: number,
    entity: EntityState,
    camera: THREE.Camera,
    width: number,
    height: number,
): number | null {
    const hx = entity.bbHalfX;
    const hy = entity.bbHalfY;
    const hz = entity.bbHalfZ;
    if (hx <= 0 || hy <= 0 || hz <= 0) {
        return distanceSqToProjectedPoint(
            x,
            y,
            entity.x,
            entity.y + Math.max(2, hy),
            entity.z,
            camera,
            width,
            height,
        );
    }

    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    let projected = false;

    for (const ox of [-hx, hx]) {
        for (const oy of [0.05, hy * 2 + 0.05]) {
            for (const oz of [-hz, hz]) {
                _campScreenHitVec.set(entity.x + ox, entity.y + oy, entity.z + oz).project(camera);
                if (_campScreenHitVec.z < -1 || _campScreenHitVec.z > 1) continue;

                const sx = (_campScreenHitVec.x * 0.5 + 0.5) * width;
                const sy = (-_campScreenHitVec.y * 0.5 + 0.5) * height;
                minX = Math.min(minX, sx);
                maxX = Math.max(maxX, sx);
                minY = Math.min(minY, sy);
                maxY = Math.max(maxY, sy);
                projected = true;
            }
        }
    }

    if (!projected) return null;

    minX -= CAMP_SCREEN_BOX_PAD_PX;
    maxX += CAMP_SCREEN_BOX_PAD_PX;
    minY -= CAMP_SCREEN_BOX_PAD_PX;
    maxY += CAMP_SCREEN_BOX_PAD_PX;

    const dx = x < minX ? minX - x : x > maxX ? x - maxX : 0;
    const dy = y < minY ? minY - y : y > maxY ? y - maxY : 0;
    return dx * dx + dy * dy;
}

function findCampAtScreenPoint(
    clientX: number,
    clientY: number,
    camera: THREE.Camera,
    gl: THREE.WebGLRenderer,
    camps: Map<number, CampState>,
    entities: Map<number, EntityState>,
): number | null {
    const rect = gl.domElement.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    const width = rect.width || gl.domElement.clientWidth;
    const height = rect.height || gl.domElement.clientHeight;
    const hitRadius = getScreenHitRadius(camera);
    let bestCampId: number | null = null;
    let bestDistSq = hitRadius * hitRadius;

    for (const [campId, camp] of camps) {
        const centerDistSq = distanceSqToProjectedPoint(
            x,
            y,
            camp.x,
            camp.y + 3,
            camp.z,
            camera,
            width,
            height,
        );
        if (centerDistSq !== null && centerDistSq < bestDistSq) {
            bestDistSq = centerDistSq;
            bestCampId = campId;
        }

        for (const entityId of camp.otherIds) {
            const entity = entities.get(entityId);
            if (!entity) continue;
            const entityDistSq = distanceSqToProjectedEntityBox(
                x,
                y,
                entity,
                camera,
                width,
                height,
            );
            if (entityDistSq !== null && entityDistSq < bestDistSq) {
                bestDistSq = entityDistSq;
                bestCampId = campId;
            }
        }
    }

    return bestCampId;
}

function GroundClickPlane() {
    const tiles = useGameState(s => s.map.tiles);
    const camps = useGameState(s => s.camps);
    const entities = useGameState(s => s.entities);
    const { camera, gl } = useThree();
    const bounds = useMemo(() => getMapBoundsFromTiles(tiles, 90), [tiles]);
    const groundPlaneGeometry = useMemo(() => {
        const geometry = new THREE.PlaneGeometry(
            Math.max(400, bounds.width + 180),
            Math.max(400, bounds.depth + 180),
        );
        geometry.rotateX(-Math.PI / 2);
        return geometry;
    }, [bounds]);

    useEffect(() => () => groundPlaneGeometry.dispose(), [groundPlaneGeometry]);

    const handlePointerUp = useCallback((e: any) => {
        if (e.button === 2 && e.delta <= 5) {
            e.nativeEvent.preventDefault();
            if (game.state.pendingShipAttack) {
                game.sendShipMoveTo(e.point.x, e.point.z);
                return;
            }
            if (game.state.selectedTroopIds.size > 0) {
                game.sendTroopMoveTo(e.point.x, e.point.z, 0);
                window.dispatchEvent(new CustomEvent('orethia-tutorial-move-order'));
            }
        }
    }, []);

    return (
        <mesh
            geometry={groundPlaneGeometry}
            position={[bounds.centerX, -0.05, bounds.centerZ]}
            castShadow={false}
            receiveShadow={false}
            onPointerUp={handlePointerUp}
            onClick={(e) => {
                const screenCampId = findCampAtScreenPoint(
                    e.nativeEvent.clientX,
                    e.nativeEvent.clientY,
                    camera,
                    gl,
                    camps,
                    entities,
                );
                if (screenCampId !== null) {
                    window.dispatchEvent(new CustomEvent('rts-camp-click', { detail: { campId: screenCampId } }));
                    return;
                }
                if (game.state.pendingShipAttack) {
                    game.sendShipMoveTo(e.point.x, e.point.z);
                    return;
                }
                const pendingTroopSend = game.state.pendingTroopSend;
                if (pendingTroopSend && pendingTroopSend.fromCampId === -1 && pendingTroopSend.toCampId === null) {
                    game.sendTroopMoveTo(e.point.x, e.point.z, 0);
                    game.cancelTroopSend();
                    return; // Do not clear selection after issuing move
                }
                if (Date.now() - ((window as any).__lastBoxSelect || 0) < 100) {
                    return; // Do not clear selection if a box select just completed
                }
                if (Date.now() - ((window as any).__lastCampClick || 0) < 120) {
                    return;
                }
                if (!e.nativeEvent.shiftKey && !e.nativeEvent.ctrlKey) {
                    game.clearTroopSelection();
                    game.selectGroundPoint(e.point.x, e.point.z);
                }
            }}
        >
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>
    );
}

function CanvasCampClickFallback({ camps, entities, enabled }: {
    camps: Map<number, CampState>;
    entities: Map<number, EntityState>;
    enabled: boolean;
}) {
    const { camera, gl } = useThree();

    useEffect(() => {
        if (!enabled) return;

        const canvas = gl.domElement;
        const handlePointerDown = (ev: PointerEvent) => {
            if (ev.button !== 0 || ev.shiftKey) return;

            const campId = findCampAtScreenPoint(
                ev.clientX,
                ev.clientY,
                camera,
                gl,
                camps,
                entities,
            );
            if (campId === null) return;

            ev.preventDefault();
            ev.stopImmediatePropagation();
            window.dispatchEvent(new CustomEvent('rts-camp-click', { detail: { campId } }));
        };

        canvas.addEventListener('pointerdown', handlePointerDown, { capture: true });
        return () => canvas.removeEventListener('pointerdown', handlePointerDown, { capture: true });
    }, [camera, gl, camps, entities, enabled]);

    return null;
}

function GameWorld({ entities, camps, selfPlayerId, timeOfDay, weatherCurrent, waterEnabled, terrainEnabled, entitiesEnabled, markersEnabled }: {
    entities: Map<number, EntityState>;
    camps: Map<number, CampState>;
    selfPlayerId: number | null;
    timeOfDay?: number;
    weatherCurrent: number;
    waterEnabled: boolean;
    terrainEnabled: boolean;
    entitiesEnabled: boolean;
    markersEnabled: boolean;
}) {
    const handleEntityClick = useCallback((entityId: number, shiftKey: boolean) => {
        const entity = game.state.entities.get(entityId);
        if (!entity) return;

        if (entity.modelPath === 'frigates_boat.glb' || entity.modelPath === 'destroyer_boat.glb') {
            game.selectShipForAttack(entityId);
            return;
        }

        if (entity.modelPath === 'transports_boat.glb') {
            game.selectEntity(entityId);
            return;
        }

        if (game.state.troops.has(entityId)) {
            if (shiftKey) {
                game.toggleTroopSelection(entityId);
            } else {
                game.selectTroops([entityId]);
            }
            window.dispatchEvent(new CustomEvent('orethia-tutorial-troop-selected'));
            return;
        }

        // les assets de camp/tuile doivent suivre le meme flux que l'overlay cliquable,
        // sinon le resultat depend du mesh touche par le rayon.
        for (const [campId, camp] of game.state.camps) {
            if (camp.otherIds.includes(entityId)) {
                window.dispatchEvent(new CustomEvent('rts-camp-click', { detail: { campId } }));
                return;
            }
        }

        game.selectEntity(entityId);
    }, []);

    const handleCampClick = useCallback((campId: number) => {
        (window as any).__lastCampClick = Date.now();

        const pendingAttack = game.state.pendingShipAttack;
        if (pendingAttack) {
            game.sendShipOrder(campId);
            return;
        }
        const pending = game.state.pendingShipLaunch;
        if (pending) {
            const target = game.state.camps.get(campId);
            if (target?.campType === CampType.PORT && campId !== pending.fromPortId) {
                game.sendShipToPort(campId);
            }
            return;
        }

        const pendingReverse = game.state.pendingTroopSendReverse;
        if (pendingReverse) {
            if (campId !== pendingReverse.toCampId) {
                game.setTroopSendReverseSource(campId);
            }
            return;
        }

        const pendingTroopSend = game.state.pendingTroopSend;
        if (pendingTroopSend && pendingTroopSend.toCampId === null) {
            if (pendingTroopSend.fromCampId === -1) {
                const target = game.state.camps.get(campId);
                if (target) {
                    game.sendTroopMoveTo(target.x, target.z, 0);
                    game.cancelTroopSend();
                }
            } else if (campId !== pendingTroopSend.fromCampId) {
                game.setTroopSendDestination(campId);
            }
            return;
        }
        game.selectCamp(campId);
        window.dispatchEvent(new CustomEvent('orethia-tutorial-camp-selected'));
    }, []);

    useEffect(() => {
        const handle = (ev: Event) => {
            const { campId } = (ev as CustomEvent<{ campId: number }>).detail;
            if (typeof campId === 'number') handleCampClick(campId);
        };
        window.addEventListener('rts-camp-click', handle);
        return () => window.removeEventListener('rts-camp-click', handle);
    }, [handleCampClick]);

    return (
        <SceneLoader>
            <EntityInterpolationManager />
            {terrainEnabled && <Terrain />}
            {waterEnabled && <Water timeOfDay={timeOfDay} />}
            <Wind />
            <Birds />
            {/*<CampBoundaries camps={camps} entities={entities} selfPlayerId={selfPlayerId} />*/}
            {weatherCurrent === 1 && <Rain />}
            {weatherCurrent === 2 && <Snow />}
            <GroundClickPlane />
            <group position={[0, 0.2, 0]}>
                {entitiesEnabled && <Models entities={entities} onSelect={handleEntityClick} />}
                {markersEnabled && <TroopIndicators />}
            </group>
            {markersEnabled && (
                <CampMarkers
                    camps={camps}
                    selfPlayerId={selfPlayerId}
                    onCampClick={handleCampClick}
                    terrainEnabled={terrainEnabled}
                />
            )}
            {markersEnabled && <TroopOutlines />}
            {markersEnabled && <SelectionRings />}
            <EffectOverlay />
        </SceneLoader>
    );
}

function BoxSelectProjector() {
    const { camera, size } = useThree();
    useEffect(() => {
        const handle = (ev: Event) => {
            const { minX, maxX, minY, maxY } = (ev as CustomEvent<{ minX: number; maxX: number; minY: number; maxY: number }>).detail;
            const selected: number[] = [];
            const v = new THREE.Vector3();
            game.state.troops.forEach((_, troopId) => {
                const entity = game.state.entities.get(troopId);
                if (!entity) return;
                v.set(entity.x, entity.y + 0.2, entity.z);
                v.project(camera);
                // NDC → pixels
                const sx = (v.x * 0.5 + 0.5) * size.width;
                const sy = (-v.y * 0.5 + 0.5) * size.height;
                if (sx >= minX && sx <= maxX && sy >= minY && sy <= maxY) {
                    selected.push(troopId);
                }
            });
            if (selected.length > 0) game.selectTroops(selected);
        };
        window.addEventListener('rts-box-select', handle);
        return () => window.removeEventListener('rts-box-select', handle);
    }, [camera, size]);
    return null;
}

function DesktopScene({ entities, camps, selfPlayerId, vrPlayers, weatherCurrent, timeOfDay, options }: {
    entities: Map<number, EntityState>;
    camps: Map<number, CampState>;
    selfPlayerId: number | null;
    vrPlayers?: Map<number, PacketVRPlayerUpdate>;
    weatherCurrent: number;
    timeOfDay: number;
    options: import('@/store/stateTypes').ClientOptions;
}) {
    const { shadowsEnabled, lightningEnabled, waterEnabled, terrainEnabled, entitiesEnabled, markersEnabled } = options;
    const [interpolatedTime, setInterpolatedTime] = useState(timeOfDay);
    const localTimeRef = useRef(timeOfDay);
    const lastQuantRef = useRef(-1);

    useFrame((_, delta) => {
        localTimeRef.current = (localTimeRef.current + delta * 0.008) % 1;
        let diff = timeOfDay - localTimeRef.current;
        if (diff > 0.5) diff -= 1.0;
        if (diff < -0.5) diff += 1.0;
        localTimeRef.current = (localTimeRef.current + diff * 0.02) % 1;
        if (localTimeRef.current < 0) localTimeRef.current += 1.0;
        // quantize to 1/300 steps — limits React re-renders to ~2-3/sec
        // Lightning and Water already interpolate smoothly in their own useFrame
        const q = Math.round(localTimeRef.current * 300) / 300;
        if (q !== lastQuantRef.current) {
            lastQuantRef.current = q;
            setInterpolatedTime(q);
        }
    });

    const isDev = import.meta.env.DEV;
    const debugExpanded = useGameState(s => s.debugExpanded);
    const showInterpolationVisualizer = useInterpolationVisualizerEnabled();

    return (
        <>
            {isDev && debugExpanded && (
                <>
                    <StatsMonitor />
                    <GpuStatsCapture />
                    <CollisionDebug entities={entities} />
                    {showInterpolationVisualizer && Array.from(entities.keys()).map(id => (
                        <InterpolationVisualizer key={id} entityId={id} />
                    ))}
                </>
            )}
            <IsometricCamera zoom={4} />
            <CanvasCampClickFallback camps={camps} entities={entities} enabled={markersEnabled} />
            {lightningEnabled && (
                <Lightning timeOfDay={interpolatedTime} intensity={1} shadowMapSize={1536} shadowsEnabled={shadowsEnabled} />
            )}
            <GameWorld
                entities={entities}
                camps={camps}
                selfPlayerId={selfPlayerId}
                timeOfDay={interpolatedTime}
                weatherCurrent={weatherCurrent}
                waterEnabled={waterEnabled}
                terrainEnabled={terrainEnabled}
                entitiesEnabled={entitiesEnabled}
                markersEnabled={markersEnabled}
            />
            <VRPlayers vrPlayers={vrPlayers} selfPlayerId={selfPlayerId} />
            <IsometricControls minZoom={4} maxZoom={100} />
            <BoxSelectProjector />
            <WorldPostFX weatherCurrent={weatherCurrent} />
        </>
    );
}

function ARScene({ entities, camps, selfPlayerId, vrPlayers, weatherCurrent, timeOfDay, options }: {
    entities: Map<number, EntityState>;
    camps: Map<number, CampState>;
    selfPlayerId: number | null;
    vrPlayers?: Map<number, PacketVRPlayerUpdate>;
    weatherCurrent: number;
    timeOfDay: number;
    options: import('@/store/stateTypes').ClientOptions;
}) {
    const { shadowsEnabled, lightningEnabled, waterEnabled, terrainEnabled, entitiesEnabled, markersEnabled } = options;
    const [interpolatedTime, setInterpolatedTime] = useState(timeOfDay);
    const localTimeRef = useRef(timeOfDay);
    const lastQuantRef = useRef(-1);

    useFrame((_, delta) => {
        localTimeRef.current = (localTimeRef.current + delta * 0.008) % 1;
        let diff = timeOfDay - localTimeRef.current;
        if (diff > 0.5) diff -= 1.0;
        if (diff < -0.5) diff += 1.0;
        localTimeRef.current = (localTimeRef.current + diff * 0.02) % 1;
        if (localTimeRef.current < 0) localTimeRef.current += 1.0;
        const q = Math.round(localTimeRef.current * 300) / 300;
        if (q !== lastQuantRef.current) {
            lastQuantRef.current = q;
            setInterpolatedTime(q);
        }
    });

    const isPresenting = useXR((state) => state.session !== null);
    const { scene } = useThree();

    useEffect(() => {
        if (isPresenting) {
            scene.background = null;
        }
    }, [isPresenting, scene]);

    return (
        <>
            <XRLocomotion />
            <group scale={AR_SCALE} position={AR_OFFSET}>
                {lightningEnabled && (
                    <Lightning timeOfDay={interpolatedTime} intensity={0.8} shadowMapSize={512} shadowsEnabled={shadowsEnabled} />
                )}
                <Sun />
                <GameWorld
                    entities={entities}
                    camps={camps}
                    selfPlayerId={selfPlayerId}
                    timeOfDay={interpolatedTime}
                    weatherCurrent={weatherCurrent}
                    waterEnabled={waterEnabled}
                    terrainEnabled={terrainEnabled}
                    entitiesEnabled={entitiesEnabled}
                    markersEnabled={markersEnabled}
                />
                <VRPlayers vrPlayers={vrPlayers} selfPlayerId={selfPlayerId} />
            </group>
        </>
    );
}


function MatchOverlays() {
    const { t } = useTranslation();
    const showStartMessage = useGameState((s) => s.showStartMessage);
    const winnerId = useGameState((s) => s.winnerId);
    const selfPlayerIdHud = useGameState((s) => s.multiplayer.selfPlayerId);
    const eliminatedPlayers = useGameState((s) => s.eliminatedPlayers);
    const isSelfEliminated = selfPlayerIdHud !== null && eliminatedPlayers.has(selfPlayerIdHud);
    const lobbyCountdown = useGameState((s) => s.lobbyCountdown);

    return (
        <>
            {lobbyCountdown !== null && !showStartMessage && (
                <div className="absolute top-4 left-1/2 -translate-x-1/2 z-[100] pointer-events-none">
                    <div className={`${ui.panel} flex items-center gap-4 px-4 py-2 border border-[#314245] bg-[#0d1417]/90`}>
                        <div className="text-[9px] font-black uppercase tracking-[0.22em] text-[#8b9ba0]">
                            {t('hud.match_starts_in', 'match starts in')}
                        </div>
                        <div className="text-2xl font-black tabular-nums text-[#F5D76E]">
                            {lobbyCountdown}
                        </div>
                    </div>
                </div>
            )}

            {showStartMessage && (
                <div className="absolute inset-0 z-[200] flex items-center justify-center pointer-events-none">
                    <div className={`${ui.panel} border border-[#314245] bg-[#0d1417]/92 px-8 py-5 shadow-[0_18px_40px_rgba(0,0,0,0.45)]`}>
                        <div className="text-center">
                            <div className="text-[10px] font-black uppercase tracking-[0.32em] text-[#8b9ba0]">
                                {t('hud.operation_live', 'operation live')}
                            </div>
                            <div className="mt-2 text-3xl font-black uppercase tracking-[0.12em] text-[#F5D76E]">
                                {t('hud.engage', 'engage')}
                            </div>
                        </div>
                    </div>
                </div>
            )}

            <MapLoadingOverlay />

            {isSelfEliminated && winnerId === null && (
                <div className="absolute inset-0 z-[250] flex items-center justify-center pointer-events-none">
                    <div className={`${ui.panel} border border-[#7f1d1d] bg-[#0d1417]/92 px-10 py-6 shadow-[0_18px_40px_rgba(0,0,0,0.55)]`}>
                        <div className="text-center">
                            <div className="text-[10px] font-black uppercase tracking-[0.32em] text-[#fca5a5]">
                                {t('game_end.defeat', 'defeat')}
                            </div>
                            <div className="mt-2 text-3xl font-black uppercase tracking-[0.12em] text-[#ef4444]">
                                {t('game_end.you_lost', 'you lost')}
                            </div>
                            <div className="mt-2 text-[11px] uppercase tracking-[0.18em] text-[#8b9ba0]">
                                {t('game_end.spectate_until_end', 'spectate until the end of the match')}
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {winnerId !== null && (
                <div className="absolute inset-0 z-[300] flex items-center justify-center bg-[#080c0e]/90 backdrop-blur-xl animate-in fade-in duration-1000">
                    <div className={`${ui.panel} p-12 text-center max-w-lg border-t-4 border-t-[#F5D76E] shadow-[0_0_100px_rgba(245,215,110,0.1)]`}>
                        <div className="text-[#F5D76E] text-[10px] font-bold uppercase tracking-[0.6em] mb-6">{t('game_end.operation_concluded', 'Operation Concluded')}</div>
                        <h2 className="text-[#f4eef5] text-5xl font-black mb-2 uppercase tracking-tight">{t('game_end.victory', 'VICTORY')}</h2>
                        <div className="text-[#60a5fa] text-xl font-bold mb-10 tracking-widest uppercase">
                            {t('game_end.commander_triumphant', 'COMMANDER {{id}} TRIUMPHANT', { id: winnerId })}
                        </div>
                        <div className="flex justify-center">
                            <ParticlesWrapper theme="gold" density={35}>
                                <Button variant="gold" onClick={() => game.returnToLobby()}>
                                    {t('game_end.deploy_to_base', 'DEPLOY TO BASE')}
                                </Button>
                            </ParticlesWrapper>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}



interface BoxState {
    active: boolean;
    startX: number; startY: number;
    endX: number; endY: number;
}

export function LobbyView() {
    const { t } = useTranslation();
    // On n'utilise plus gameState entier pour éviter de tout re-rendre quand un effet pop
    const entities = useGameState(s => s.entities);
    const camps = useGameState(s => s.camps);
    const vrPlayers = useGameState(s => s.vrPlayers);
    const selfPlayerId = useGameState(s => s.multiplayer.selfPlayerId);
    const weatherCurrent = useGameState(s => s.weather.current);
    const timeOfDay = useGameState(s => s.timeOfDay);
    const arMode = useGameState(s => s.arMode);
    const options = useGameState(s => s.options);

    // box-select state
    const [boxState, setBoxState] = useState<BoxState>({ active: false, startX: 0, startY: 0, endX: 0, endY: 0 });
    const boxStartRef = useRef<{ x: number; y: number } | null>(null);
    const canvasRef = useRef<HTMLDivElement>(null);

    // raccourcis clavier RTS
    useRTSControls();

    // bloquer le menu contextuel sur le canvas (right-click = ordre de déplacement)
    const spacePressed = useRef(false);
    useEffect(() => {
        const down = (e: KeyboardEvent) => { if (e.code === 'Space') spacePressed.current = true; };
        const up = (e: KeyboardEvent) => { if (e.code === 'Space') spacePressed.current = false; };
        window.addEventListener('keydown', down);
        window.addEventListener('keyup', up);
        return () => {
            window.removeEventListener('keydown', down);
            window.removeEventListener('keyup', up);
        };
    }, []);

    useEffect(() => {
        const el = canvasRef.current;
        if (!el) return;
        const prevent = (e: MouseEvent) => e.preventDefault();
        el.addEventListener('contextmenu', prevent);
        return () => el.removeEventListener('contextmenu', prevent);
    }, []);

    const handleCanvasPointerDown = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
        if (e.button !== 0) return; // seulement clic gauche

        if (spacePressed.current) return;
        
        // La sélection multiple (box select) n'est active que si Shift est maintenu
        if (!e.shiftKey) return;

        boxStartRef.current = { x: e.clientX, y: e.clientY };
    }, []);

    const handleCanvasPointerMove = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
        if (!boxStartRef.current || !(e.buttons & 1)) return;
        const dx = Math.abs(e.clientX - boxStartRef.current.x);
        const dy = Math.abs(e.clientY - boxStartRef.current.y);
        if (dx > 8 || dy > 8) {
            setBoxState({
                active: true,
                startX: boxStartRef.current.x,
                startY: boxStartRef.current.y,
                endX: e.clientX,
                endY: e.clientY
            });
        }
    }, []);

    const handleCanvasPointerUp = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
        if (e.button !== 0) return;
        if (boxState.active) {
            // sélectionne toutes les troupes dans la boîte écran
            const minX = Math.min(boxState.startX, boxState.endX);
            const maxX = Math.max(boxState.startX, boxState.endX);
            const minY = Math.min(boxState.startY, boxState.endY);
            const maxY = Math.max(boxState.startY, boxState.endY);
            // la conversion 3D→2D n'est pas disponible ici; on émet un event DOM
            window.dispatchEvent(new CustomEvent('rts-box-select', { detail: { minX, maxX, minY, maxY } }));
            (window as any).__lastBoxSelect = Date.now();
        }
        boxStartRef.current = null;
        setBoxState(s => ({ ...s, active: false }));
    }, [boxState]);

    if (!arMode) {
        return (
            <div className="relative w-screen h-screen bg-black overflow-hidden">
                <GameHUD />
                <TroopSelectionBar />
                <MatchOverlays />
                <div
                    ref={canvasRef}
                    className="absolute inset-0"
                    onPointerDown={handleCanvasPointerDown}
                    onPointerMove={handleCanvasPointerMove}
                    onPointerUp={handleCanvasPointerUp}
                >
                    <Canvas
                        shadows={options.shadowsEnabled}
                        dpr={1.2}
                        gl={{ powerPreference: "high-performance", antialias: true }}
                    >
                        <DesktopScene
                            entities={entities}
                            camps={camps}
                            selfPlayerId={selfPlayerId}
                            vrPlayers={vrPlayers}
                            weatherCurrent={weatherCurrent}
                            timeOfDay={timeOfDay}
                            options={options}
                        />
                    </Canvas>
                    {boxState.active && (
                        <SelectionBox
                            startX={boxState.startX}
                            startY={boxState.startY}
                            endX={boxState.endX}
                            endY={boxState.endY}
                        />
                    )}
                </div>
            </div>
        );
    }

    return (
        <div className="relative w-screen h-screen bg-black overflow-hidden">
            <div className="absolute top-10 right-4 z-50 flex flex-col gap-2">
                <Button onClick={() => game.toggleAr(false)} variant="danger">
                    {t('game.desktop_view')}
                </Button>
            </div>
            <div className="absolute inset-0">
                <Canvas
                    shadows={options.shadowsEnabled ? "percentage" : false}
                    dpr={1.2}
                    gl={{ powerPreference: "high-performance", antialias: true, alpha: true }}
                    frameloop="always"
                >
                    <XR store={store}>
                        <ARScene
                            entities={entities}
                            camps={camps}
                            selfPlayerId={selfPlayerId}
                            vrPlayers={vrPlayers}
                            weatherCurrent={weatherCurrent}
                            timeOfDay={timeOfDay}
                            options={options}
                        />
                    </XR>
                </Canvas>
            </div>
        </div>
    );
}
