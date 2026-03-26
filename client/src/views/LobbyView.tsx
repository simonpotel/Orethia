import { useState, useRef, useEffect } from 'react';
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
import { ProceduralZones } from '@/components/game/render/ProceduralZones';
//import { CampBoundaries } from '@/components/game/render/CampBoundaries';
import { StatsMonitor, GpuStatsCapture } from '@/components/debug/StatsMonitor';
import { ChatWindow } from '@/components/game/ChatWindow';
import { IsometricControls } from '@/components/game/render/IsometricControls';
import { CampMarkers } from '@/components/game/render/CampMarkers';
import { Text as DreiText, useProgress } from '@react-three/drei';
import { createXRStore, XR, useXR, XROrigin } from '@react-three/xr';
import { Button } from '@/components/ui/Button';
import { CampPanel } from '@/components/game/CampPanel';
import type { EntityState, PacketVRPlayerUpdate } from '@/network/client/messageTypes';
import { game } from '@/store/gameStore';
import { SplashLoader } from '@/components/ui/SplashLoader';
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

const store = createXRStore({
    frameRate: 'high',
    foveation: 1,
    depthSensing: false,
});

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

function GameWorld({ entities, camps, selfPlayerId, showWater = true, timeOfDay, showClimaticEffects = true, weatherCurrent, worldSeed, worldCampPositions, lobbyId }: {
    entities: Map<number, EntityState>;
    camps: Map<number, { x: number; y: number; z: number; troopIds: number[]; otherIds: number[]; ownerId: number; captureProgress: number; capturingPlayerId: number }>;
    selfPlayerId: number | null;
    showWater?: boolean;
    timeOfDay?: number;
    showClimaticEffects?: boolean;
    weatherCurrent: number;
    worldSeed: number | null;
    worldCampPositions: { x: number; z: number }[];
    lobbyId: number | null;
}) {
    const handleEntityClick = (entityId: number) => {
        game.selectEntity(entityId);
    };

    const handleCampClick = (campId: number) => {
        game.selectCamp(campId);
    };

    return (
        <SceneLoader>
            {lobbyId !== 2 && <Terrain />}
            {worldSeed !== null && worldCampPositions.length > 0 && lobbyId !== 2 && (
                <ProceduralZones seed={worldSeed} campPositions={worldCampPositions} />
            )}
            {showWater && <Water timeOfDay={timeOfDay} />}
            <Wind />
            <Birds />
            {/*<CampBoundaries camps={camps} entities={entities} selfPlayerId={selfPlayerId} />*/}
            {weatherCurrent === 1 && showClimaticEffects && <Rain />}
            {weatherCurrent === 2 && showClimaticEffects && <Snow />}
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

function DesktopScene({ entities, camps, selfPlayerId, vrPlayers, weatherCurrent, timeOfDay, worldSeed, worldCampPositions }: {
    entities: Map<number, EntityState>;
    camps: Map<number, { x: number; y: number; z: number; troopIds: number[]; otherIds: number[]; ownerId: number; captureProgress: number; capturingPlayerId: number }>;
    selfPlayerId: number | null;
    vrPlayers?: Map<number, PacketVRPlayerUpdate>;
    weatherCurrent: number;
    timeOfDay: number;
    worldSeed: number | null;
    worldCampPositions: { x: number; z: number }[];
}) {
    const [interpolatedTime, setInterpolatedTime] = useState(timeOfDay);
    const localTimeRef = useRef(timeOfDay);

    useFrame((_, delta) => {
        localTimeRef.current = (localTimeRef.current + delta * 0.008) % 1;
        let diff = timeOfDay - localTimeRef.current;
        if (diff > 0.5) diff -= 1.0;
        if (diff < -0.5) diff += 1.0;
        localTimeRef.current = (localTimeRef.current + diff * 0.02) % 1;
        if (localTimeRef.current < 0) localTimeRef.current += 1.0;
        setInterpolatedTime(localTimeRef.current);
    });

    const isDev = import.meta.env.DEV;
    return (
        <>
            {isDev && (
                <>
                    <StatsMonitor />
                    <GpuStatsCapture />
                    <CollisionDebug entities={entities} />
                    {Array.from(entities.keys()).map(id => (
                        <InterpolationVisualizer key={id} entityId={id} />
                    ))}
                </>
            )}
            <IsometricCamera zoom={10} />
            <Lightning timeOfDay={interpolatedTime} intensity={1} />
            <GameWorld entities={entities} camps={camps} selfPlayerId={selfPlayerId} showWater={true} timeOfDay={interpolatedTime} showClimaticEffects={true} weatherCurrent={weatherCurrent} worldSeed={worldSeed} worldCampPositions={worldCampPositions} lobbyId={useGameState(s => s.multiplayer.lobbyId)} />
            <VRPlayers vrPlayers={vrPlayers} selfPlayerId={selfPlayerId} />
            <IsometricControls minZoom={1} maxZoom={100} />
        </>
    );
}

function ARScene({ entities, camps, selfPlayerId, vrPlayers, weatherCurrent, timeOfDay, worldSeed, worldCampPositions }: {
    entities: Map<number, EntityState>;
    camps: Map<number, { x: number; y: number; z: number; troopIds: number[]; otherIds: number[]; ownerId: number; captureProgress: number; capturingPlayerId: number }>;
    selfPlayerId: number | null;
    vrPlayers?: Map<number, PacketVRPlayerUpdate>;
    weatherCurrent: number;
    timeOfDay: number;
    worldSeed: number | null;
    worldCampPositions: { x: number; z: number }[];
}) {
    const [interpolatedTime, setInterpolatedTime] = useState(timeOfDay);
    const localTimeRef = useRef(timeOfDay);

    useFrame((_, delta) => {
        localTimeRef.current = (localTimeRef.current + delta * 0.008) % 1;
        let diff = timeOfDay - localTimeRef.current;
        if (diff > 0.5) diff -= 1.0;
        if (diff < -0.5) diff += 1.0;
        localTimeRef.current = (localTimeRef.current + diff * 0.02) % 1;
        if (localTimeRef.current < 0) localTimeRef.current += 1.0;
        setInterpolatedTime(localTimeRef.current);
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
                <GameWorld entities={entities} camps={camps} selfPlayerId={selfPlayerId} showWater={true} timeOfDay={interpolatedTime} showClimaticEffects={true} weatherCurrent={weatherCurrent} worldSeed={worldSeed} worldCampPositions={worldCampPositions} lobbyId={useGameState(s => s.multiplayer.lobbyId)} />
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
    const selectedCampId = useGameState(s => s.selectedCampId);
    const players = useGameState(s => s.players);
    const weatherCurrent = useGameState(s => s.weather.current);
    const timeOfDay = useGameState(s => s.timeOfDay);
    const worldSeed = useGameState(s => s.worldSeed);
    const worldCampPositions = useGameState(s => s.worldCampPositions);
    const worldSyncComplete = useGameState(s => s.worldSyncComplete);

    const [arMode, setArMode] = useState(false);
    const handleEnterAR = () => {
        setArMode(true);
        store.enterAR();
    };

    const { progress, active } = useProgress();
    const [minTimeElapsed, setMinTimeElapsed] = useState(false);
    const [isFullyLoaded, setIsFullyLoaded] = useState(false);

    useEffect(() => {
        const timer = setTimeout(() => setMinTimeElapsed(true), 1500);
        return () => clearTimeout(timer);
    }, []);

    useEffect(() => {

        if (!isFullyLoaded && worldSyncComplete && minTimeElapsed) {
            if (!active && progress === 100) {
                // Attente de stabilité 300ms
                const timer = setTimeout(() => {
                    setIsFullyLoaded(true);
                }, 300);
                return () => clearTimeout(timer);
            }
        }
    }, [worldSyncComplete, active, progress, minTimeElapsed, isFullyLoaded]);

    const selfPlayer = selfPlayerId !== null ? players?.get(selfPlayerId) : undefined;

    return (
        <div className="relative w-screen h-screen bg-black overflow-hidden">
            {!isFullyLoaded && <SplashLoader message="LOADING ORETHIA WORLD..." />}

            {!arMode ? (
                <>
                    {isFullyLoaded && selfPlayer && (
                        <div className="absolute bottom-4 left-4 z-50 p-4 bg-black/50 rounded-lg text-white">
                            <div className="text-2xl font-bold flex items-center gap-2">
                                <img src="/Gold.png" alt="Gold" className="w-8 h-8" />
                                <span>{selfPlayer.gold} Gold</span>
                            </div>
                        </div>
                    )}
                    {isFullyLoaded && showStartMessage && (
                        <div className="absolute inset-0 z-50 flex items-center justify-center pointer-events-none">
                            <div className="text-white text-6xl font-bold animate-pulse">
                                Game Started!
                            </div>
                        </div>
                    )}
                    {isFullyLoaded && winnerId !== null && (
                        <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/50">
                            <div className="text-white text-4xl font-bold text-center">
                                <div>Game Over!</div>
                                <div className="text-2xl mt-2">Winner: Player {winnerId}</div>
                                <Button onClick={() => game.returnToLobby()} className="mt-6 pointer-events-auto">
                                    Return to Lobby
                                </Button>
                            </div>
                        </div>
                    )}
                    {isFullyLoaded && (
                        <div className="absolute top-10 right-4 z-50 flex flex-col items-end gap-2">
                            <Button onClick={handleEnterAR} variant="danger">
                                AR
                            </Button>
                        </div>
                    )}
                    <div className="absolute inset-0">
                        <Canvas
                            shadows
                            dpr={[1, 2]}
                            gl={{ powerPreference: "high-performance", antialias: true }}
                        >
                            <DesktopScene
                                entities={entities}
                                camps={camps}
                                selfPlayerId={selfPlayerId}
                                vrPlayers={vrPlayers}
                                weatherCurrent={weatherCurrent}
                                timeOfDay={timeOfDay}
                                worldSeed={worldSeed}
                                worldCampPositions={worldCampPositions}
                            />
                        </Canvas>
                    </div>
                    {isFullyLoaded && <ChatWindow />}
                    {isFullyLoaded && selectedCampId !== null && camps.has(selectedCampId) && (
                        <CampPanel
                            campId={selectedCampId}
                            campData={camps.get(selectedCampId)!}
                            allCamps={camps}
                            selfPlayerId={selfPlayerId}
                            onClose={() => game.selectCamp(null)}
                        />
                    )}
                </>
            ) : (
                <>
                    <div className="absolute top-10 right-4 z-50 flex flex-col gap-2">
                        <Button onClick={() => setArMode(false)} variant="danger">
                            Desktop
                        </Button>
                    </div>
                    <div className="absolute inset-0">
                        <Canvas
                            shadows="soft"
                            dpr={2}
                            gl={{
                                powerPreference: "high-performance",
                                antialias: true,
                                alpha: true,
                            }}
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
                                    worldSeed={worldSeed}
                                    worldCampPositions={worldCampPositions}
                                />
                            </XR>
                        </Canvas>
                    </div>
                </>
            )}
        </div>
    );
}
