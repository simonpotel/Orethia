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
import { Thunder } from '@/components/game/world/Thunder';
import { IsometricCamera } from '@/components/game/render/IsometricCamera';
import { SceneLoader } from '@/components/game/render/SceneLoader';
import { Lightning } from '@/components/game/render/Lightning';
//import { CampBoundaries } from '@/components/game/render/CampBoundaries';
import { StatsMonitor, GpuStatsCapture } from '@/components/debug/StatsMonitor';
import { ChatWindow } from '@/components/game/ChatWindow';
import { IsometricControls } from '@/components/game/render/IsometricControls';
import { CampMarkers } from '@/components/game/render/CampMarkers';
import { Text as DreiText } from '@react-three/drei';
import { createXRStore, XR, useXR, XROrigin } from '@react-three/xr';
import { Button } from '@/components/ui/Button';
import { CampPanel } from '@/components/game/CampPanel';
import type { EntityState, PacketVRPlayerUpdate } from '@/network/client/messageTypes';
import { GameHUD } from '@/views/GameHUD';
import { Scoreboard } from '@/views/Scoreboard';
import { game } from '@/store/gameStore';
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

function GameWorld({ entities, camps, selfPlayerId, showWater = true, timeOfDay, showClimaticEffects = true }: {
    entities: Map<number, EntityState>;
    camps: Map<number, { x: number; y: number; z: number; troopIds: number[]; otherIds: number[]; ownerId: number }>;
    selfPlayerId: number | null;
    showWater?: boolean;
    timeOfDay?: number;
    showClimaticEffects?: boolean;
}) {
    const handleEntityClick = (entityId: number) => {
        const entity = entities.get(entityId);
        if (!entity) return;

        // Filter out props/environment objects
        const ignoredKeywords = ['tent', 'lamp', 'prop', 'tree', 'rock', 'environment', 'decor'];
        const path = entity.modelPath.toLowerCase();

        if (ignoredKeywords.some(kw => path.includes(kw))) {
            console.log('Ignored selection of prop:', path);
            return;
        }

        game.selectEntity(entityId);
    };

    const handleCampClick = (campId: number) => {
        game.selectCamp(campId);
    };

    return (
        <SceneLoader>
            <Terrain />
            {showWater && <Water timeOfDay={timeOfDay} />}
            <Wind />
            <Birds />
            {/*<CampBoundaries camps={camps} entities={entities} selfPlayerId={selfPlayerId} />*/}
            {game.state.weather.current === 1 && showClimaticEffects && <Rain />}
            {game.state.weather.current === 2 && showClimaticEffects && <Snow />}
            {game.state.weather.current === 3 && showClimaticEffects && <Thunder />}
            <group position={[0, 0.2, 0]}>
                <Models entities={entities} onSelect={handleEntityClick} />
            </group>
            <CampMarkers
                camps={camps}
                selfPlayerId={selfPlayerId}
                onCampClick={handleCampClick}
            />
        </SceneLoader>
    );
}

function DesktopScene({ entities, camps, selfPlayerId, vrPlayers }: {
    entities: Map<number, EntityState>;
    camps: Map<number, { x: number; y: number; z: number; troopIds: number[]; otherIds: number[]; ownerId: number }>;
    selfPlayerId: number | null;
    vrPlayers?: Map<number, PacketVRPlayerUpdate>;
}) {
    const [timeOfDay, setTimeOfDay] = useState(0.75);

    useFrame((_, delta) => {
        setTimeOfDay(prev => (prev + delta * 0.008) % 1);
    });

    return (
        <>
            <StatsMonitor />
            <GpuStatsCapture />
            <IsometricCamera zoom={10} />
            <Lightning timeOfDay={timeOfDay} intensity={1} />
            <GameWorld entities={entities} camps={camps} selfPlayerId={selfPlayerId} showWater={true} timeOfDay={timeOfDay} showClimaticEffects={true} />
            <VRPlayers vrPlayers={vrPlayers} selfPlayerId={selfPlayerId} />
            <IsometricControls minZoom={1} maxZoom={100} />
        </>
    );
}

function ARScene({ entities, camps, selfPlayerId, vrPlayers }: {
    entities: Map<number, EntityState>;
    camps: Map<number, { x: number; y: number; z: number; troopIds: number[]; otherIds: number[]; ownerId: number }>;
    selfPlayerId: number | null;
    vrPlayers?: Map<number, PacketVRPlayerUpdate>;
}) {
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
                <Lightning timeOfDay={0.75} intensity={0.8} shadowMapSize={512} />
                <Sun />
                <GameWorld entities={entities} camps={camps} selfPlayerId={selfPlayerId} showWater={true} showClimaticEffects={true} />
                <VRPlayers vrPlayers={vrPlayers} selfPlayerId={selfPlayerId} />
            </group>
        </>
    );
}

import { GameMenu } from '@/components/game/menu/GameMenu';

export function LobbyView() {
    const gameState = useGameState();
    const [arMode, setArMode] = useState(false);
    const [isMenuOpen, setIsMenuOpen] = useState(false);

    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                setIsMenuOpen(prev => !prev);
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, []);

    const handleEnterAR = () => {
        setArMode(true);
        store.enterAR();
    };

    if (!arMode) {
        const selfPlayer = gameState.multiplayer.selfPlayerId !== null ? gameState.players?.get(gameState.multiplayer.selfPlayerId) : undefined;
        return (
            <div className="relative w-screen h-screen bg-black overflow-hidden">
                {selfPlayer && (
                    <div className="absolute bottom-4 left-4 z-50 p-4 bg-black/50 rounded-lg text-white">
                        <div className="text-2xl font-bold flex items-center gap-2">
                            <img src="/Gold.png" alt="Gold" className="w-8 h-8" />
                            <span>{selfPlayer.gold} Gold</span>
                        </div>
                    </div>
                )}
                {gameState.showStartMessage && (
                    <div className="absolute inset-0 z-50 flex items-center justify-center pointer-events-none">
                        <div className="text-white text-6xl font-bold animate-pulse">
                            Game Started!
                        </div>
                    </div>
                )}
                {gameState.winnerId !== null && (
                    <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/50">
                        <div className="text-white text-4xl font-bold text-center">
                            <div>Game Over!</div>
                            <div className="text-2xl mt-2">Winner: Player {gameState.winnerId}</div>
                            <Button onClick={() => game.returnToLobby()} className="mt-6 pointer-events-auto">
                                Return to Lobby
                            </Button>
                        </div>
                    </div>
                )}
                <div className="absolute top-10 right-4 z-50 flex flex-col items-end gap-2">
                    <Button onClick={handleEnterAR} variant="danger">
                        AR
                    </Button>
                    {gameState.weather.current === 3 && gameState.options.epilepticMode && (
                        <div className="p-2 bg-black/50 rounded-lg text-yellow-400 border border-yellow-400/30 animate-pulse" title="Storm Active (Flashes Disabled)">
                            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"></path>
                            </svg>
                        </div>
                    )}
                </div>
                {isMenuOpen && (
                    <GameMenu
                        onClose={() => setIsMenuOpen(false)}
                        onDisconnect={() => game.worker.postMessage({ type: 'DISCONNECT' })}
                    />
                )}
                <div className="absolute inset-0">
                    <Canvas
                        shadows
                        dpr={[1, 2]}
                        gl={{
                            powerPreference: "high-performance",
                            antialias: true,
                        }}
                        onPointerMissed={() => {
                            console.log('Background clicked - Deselecting');
                            game.selectEntity(null);
                        }}
                    >
                        <DesktopScene
                            entities={gameState.entities}
                            camps={gameState.camps}
                            selfPlayerId={gameState.multiplayer.selfPlayerId}
                            vrPlayers={gameState.vrPlayers}
                        />
                    </Canvas>
                </div>

                {/* Camp Selection Panel */}
                {gameState.selectedCampId !== null && gameState.camps.has(gameState.selectedCampId) && (
                    <CampPanel
                        campId={gameState.selectedCampId}
                        campData={gameState.camps.get(gameState.selectedCampId)!}
                        selfPlayerId={gameState.multiplayer.selfPlayerId}
                        onClose={() => game.selectCamp(null)}
                    />
                )}

                <GameHUD />
                <ChatWindow />
                <Scoreboard />
            </div>
        );
    }

    return (
        <div className="relative w-screen h-screen bg-black overflow-hidden">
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
                            entities={gameState.entities}
                            camps={gameState.camps}
                            selfPlayerId={gameState.multiplayer.selfPlayerId}
                            vrPlayers={gameState.vrPlayers}
                        />
                    </XR>
                </Canvas>
            </div>
        </div>
    );
}
