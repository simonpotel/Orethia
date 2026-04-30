import { useState, useRef, useEffect, useCallback } from 'react';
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
import { Text as DreiText } from '@react-three/drei';
import { XR, useXR, XROrigin } from '@react-three/xr';
import { xrStore as store } from '@/store/xrStore';
import { Button } from '@/components/ui/Button';
import { ParticlesWrapper } from '@/components/ui/UIParticle';
import { ui } from '@/components/ui/theme';
import { GameHUD } from '@/components/game/hud/GameHUD';
import { CampType, type EntityState, type PacketVRPlayerUpdate } from '@/network/client/messageTypes';
import type { CampState } from '@/store/stateTypes';
import { game } from '@/store/gameStore';
import { EffectOverlay } from '@/components/editor/EffectOverlay';
import { CollisionDebug } from '@/components/debug/CollisionDebug';
import { InterpolationVisualizer } from '@/components/debug/InterpolationVisualizer';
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

function GameWorld({ entities, camps, selfPlayerId, timeOfDay, weatherCurrent }: {
    entities: Map<number, EntityState>;
    camps: Map<number, CampState>;
    selfPlayerId: number | null;
    timeOfDay?: number;
    weatherCurrent: number;
}) {
    const handleEntityClick = useCallback((entityId: number) => {
        const entity = game.state.entities.get(entityId);
        if (entity && entity.modelPath === 'frigates_boat.glb') {
            game.selectShipForAttack(entityId);
        } else {
            game.selectEntity(entityId);
        }
    }, []);

    const handleCampClick = useCallback((campId: number) => {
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
        game.selectCamp(campId);
    }, []);

    return (
        <SceneLoader>
            <Terrain />
            <Water timeOfDay={timeOfDay} />
            <Wind />
            <Birds />
            {/*<CampBoundaries camps={camps} entities={entities} selfPlayerId={selfPlayerId} />*/}
            {weatherCurrent === 1 && <Rain />}
            {weatherCurrent === 2 && <Snow />}
            <group position={[0, 0.2, 0]}>
                <Models entities={entities} onSelect={handleEntityClick} />
            </group>
            <CampMarkers
                camps={camps}
                selfPlayerId={selfPlayerId}
                onCampClick={handleCampClick}
            />
            <EffectOverlay />
        </SceneLoader>
    );
}

function DesktopScene({ entities, camps, selfPlayerId, vrPlayers, weatherCurrent, timeOfDay }: {
    entities: Map<number, EntityState>;
    camps: Map<number, CampState>;
    selfPlayerId: number | null;
    vrPlayers?: Map<number, PacketVRPlayerUpdate>;
    weatherCurrent: number;
    timeOfDay: number;
}) {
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

    return (
        <>
            {isDev && debugExpanded && (
                <>
                    <StatsMonitor />
                    <GpuStatsCapture />
                    <CollisionDebug entities={entities} />
                    {Array.from(entities.keys()).map(id => (
                        <InterpolationVisualizer key={id} entityId={id} />
                    ))}
                </>
            )}
            <IsometricCamera zoom={4} />
            <Lightning timeOfDay={interpolatedTime} intensity={1} />
            <GameWorld
                entities={entities}
                camps={camps}
                selfPlayerId={selfPlayerId}
                timeOfDay={interpolatedTime}
                weatherCurrent={weatherCurrent}
            />
            <VRPlayers vrPlayers={vrPlayers} selfPlayerId={selfPlayerId} />
            <IsometricControls minZoom={4} maxZoom={100} />
        </>
    );
}

function ARScene({ entities, camps, selfPlayerId, vrPlayers, weatherCurrent, timeOfDay }: {
    entities: Map<number, EntityState>;
    camps: Map<number, CampState>;
    selfPlayerId: number | null;
    vrPlayers?: Map<number, PacketVRPlayerUpdate>;
    weatherCurrent: number;
    timeOfDay: number;
}) {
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
                <Lightning timeOfDay={interpolatedTime} intensity={0.8} shadowMapSize={512} />
                <Sun />
                <GameWorld
                    entities={entities}
                    camps={camps}
                    selfPlayerId={selfPlayerId}
                    timeOfDay={interpolatedTime}
                    weatherCurrent={weatherCurrent}
                />
                <VRPlayers vrPlayers={vrPlayers} selfPlayerId={selfPlayerId} />
            </group>
        </>
    );
}



export function LobbyView() {
    // On n'utilise plus gameState entier pour éviter de tout re-rendre quand un effet pop
    const entities = useGameState(s => s.entities);
    const camps = useGameState(s => s.camps);
    const vrPlayers = useGameState(s => s.vrPlayers);
    const selfPlayerId = useGameState(s => s.multiplayer.selfPlayerId);
    const showStartMessage = useGameState(s => s.showStartMessage);
    const winnerId = useGameState(s => s.winnerId);
    const lobbyCountdown = useGameState(s => s.lobbyCountdown);
    const weatherCurrent = useGameState(s => s.weather.current);
    const timeOfDay = useGameState(s => s.timeOfDay);
    const arMode = useGameState(s => s.arMode);

    if (!arMode) {
        return (
            <div className="relative w-screen h-screen bg-black overflow-hidden">
                <GameHUD />
                {lobbyCountdown !== null && !showStartMessage && (
                    <div className="absolute top-12 left-1/2 -translate-x-1/2 z-[100] pointer-events-none animate-in fade-in slide-in-from-top-4 duration-700">
                        <div className={`${ui.panel} px-10 py-6 text-center border-t-2 border-t-[#F5D76E] shadow-[0_20px_50px_rgba(0,0,0,0.8)]`}>
                            <div className="text-[#8b9ba0] text-[10px] font-bold uppercase tracking-[0.4em] mb-2">Synchronization in Progress</div>
                            <div className="text-[#F5D76E] text-6xl font-black tabular-nums tracking-tighter drop-shadow-[0_0_20px_rgba(245,215,110,0.4)]">{lobbyCountdown}</div>
                        </div>
                    </div>
                )}
                {showStartMessage && (
                    <div className="absolute inset-0 z-[200] flex items-center justify-center pointer-events-none bg-black/40 backdrop-blur-md animate-in fade-in duration-1000">
                        <div className="flex flex-col items-center">
                            <div className="text-[#F5D76E] text-[12vw] font-black uppercase tracking-tighter animate-in zoom-in-50 duration-500 [text-shadow:0_0_50px_rgba(245,215,110,0.5)] italic">
                                ENGAGE
                            </div>
                            <div className="h-1 w-full bg-gradient-to-r from-transparent via-[#F5D76E] to-transparent mt-4 scale-x-0 animate-in slide-in-from-left duration-1000 delay-300" />
                        </div>
                    </div>
                )}
                {winnerId !== null && (
                    <div className="absolute inset-0 z-[300] flex items-center justify-center bg-[#080c0e]/90 backdrop-blur-xl animate-in fade-in duration-1000">
                        <div className={`${ui.panel} p-12 text-center max-w-lg border-t-4 border-t-[#F5D76E] shadow-[0_0_100px_rgba(245,215,110,0.1)]`}>
                            <div className="text-[#F5D76E] text-[10px] font-bold uppercase tracking-[0.6em] mb-6">Operation Concluded</div>
                            <h2 className="text-[#f4eef5] text-5xl font-black mb-2 uppercase tracking-tight">VICTORY</h2>
                            <div className="text-[#60a5fa] text-xl font-bold mb-10 tracking-widest uppercase">
                                COMMANDER {winnerId} TRIUMPHANT
                            </div>
                            <div className="flex justify-center">
                                <ParticlesWrapper theme="gold" density={35}>
                                    <Button variant="gold" onClick={() => game.returnToLobby()}>
                                        DEPLOY TO BASE
                                    </Button>
                                </ParticlesWrapper>
                            </div>
                        </div>
                    </div>
                )}
                <div className="absolute inset-0">
                    <Canvas
                        shadows={false}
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
                        />
                    </Canvas>
                </div>
            </div>
        );
    }

    return (
        <div className="relative w-screen h-screen bg-black overflow-hidden">
            <div className="absolute top-10 right-4 z-50 flex flex-col gap-2">
                <Button onClick={() => game.toggleAr(false)} variant="danger">
                    Desktop
                </Button>
            </div>
            <div className="absolute inset-0">
                <Canvas
                    shadows={false}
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
                        />
                    </XR>
                </Canvas>
            </div>
        </div>
    );
}

