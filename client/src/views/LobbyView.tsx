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
//import { CampBoundaries } from '@/components/game/render/CampBoundaries';
import { StatsMonitor, GpuStatsCapture } from '@/components/debug/StatsMonitor';
import { ChatWindow } from '@/components/game/ChatWindow';
import { IsometricControls } from '@/components/game/render/IsometricControls';
import { createXRStore, XR, useXR, XROrigin } from '@react-three/xr';
import { Button } from '@/components/ui/Button';
import type { EntityState } from '@/network/client/messageTypes';
import { game } from '@/store/gameStore';
import * as THREE from 'three';

const LOCOMOTION_CONFIG = {
    SPEED: 4.0,
    SPEED_BOOST: 10.0,
    SNAP_TURN_ANGLE: Math.PI / 4,
    DEADZONE: 0.1,
};

function XRLocomotion() {
    const originRef = useRef<THREE.Group>(null);
    const keysPressed = useRef<Set<string>>(new Set());
    const snapTurnCooldown = useRef(false);
    const { camera, gl } = useThree();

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

    useFrame((_, delta) => {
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
    });

    return <XROrigin ref={originRef} />;
}

const store = createXRStore({
    frameRate: 'high',
    foveation: 1,
    depthSensing: false,
});

function GameWorld({ entities, camps, selfPlayerId, showWater = true, timeOfDay, showClimaticEffects = true }: {
    entities: Map<number, EntityState>;
    camps: Map<number, { adventurerIds: number[]; otherIds: number[]; ownerId: number }>;
    selfPlayerId: number | null;
    showWater?: boolean;
    timeOfDay?: number;
    showClimaticEffects?: boolean;
}) {
    const handleEntityClick = (entityId: number) => {
        game.selectEntity(entityId);
    };
    console.log(camps, selfPlayerId) //  temp à retirer plus tard pour pouvoir compiler 

    return (
        <SceneLoader>
            <Terrain />
            {showWater && <Water timeOfDay={timeOfDay} />}
            <Wind />
            <Birds />
            {/*<CampBoundaries camps={camps} entities={entities} selfPlayerId={selfPlayerId} />*/}
            {game.state.weather.current === 1 && showClimaticEffects && <Rain />}
            {game.state.weather.current === 2 && showClimaticEffects && <Snow />}
            <group position={[0, 0.2, 0]}>
                <Models entities={entities} onSelect={handleEntityClick} />
            </group>
        </SceneLoader>
    );
}

function DesktopScene({ entities, camps, selfPlayerId }: {
    entities: Map<number, EntityState>;
    camps: Map<number, { adventurerIds: number[]; otherIds: number[]; ownerId: number }>;
    selfPlayerId: number | null;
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
            <IsometricControls minZoom={1} maxZoom={100} />
        </>
    );
}

function ARScene({ entities, camps, selfPlayerId }: {
    entities: Map<number, EntityState>;
    camps: Map<number, { adventurerIds: number[]; otherIds: number[]; ownerId: number }>;
    selfPlayerId: number | null;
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
            <group scale={0.35} position={[0, -0.6, -1.2]}>
                <Lightning timeOfDay={0.75} intensity={0.8} shadowMapSize={512} />
                <Sun />
                <GameWorld entities={entities} camps={camps} selfPlayerId={selfPlayerId} showWater={true} showClimaticEffects={true} />
            </group>
        </>
    );
}

export function LobbyView() {
    const gameState = useGameState();
    const [arMode, setArMode] = useState(false);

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
                <div className="absolute top-4 right-4 z-50 flex flex-col gap-2">
                    <Button onClick={handleEnterAR} variant="danger" size="sm">
                        AR
                    </Button>
                </div>
                <div className="absolute inset-0">
                    <Canvas
                        shadows
                        dpr={[1, 2]}
                        gl={{ powerPreference: "high-performance", antialias: true }}
                    >
                        <DesktopScene
                            entities={gameState.entities}
                            camps={gameState.camps}
                            selfPlayerId={gameState.multiplayer.selfPlayerId}
                        />
                    </Canvas>
                </div>
                <ChatWindow />
            </div>
        );
    }

    return (
        <div className="relative w-screen h-screen bg-black overflow-hidden">
            <div className="absolute top-4 right-4 z-50 flex flex-col gap-2">
                <Button onClick={() => setArMode(false)} variant="danger" size="sm">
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
                        />
                    </XR>
                </Canvas>
            </div>
        </div>
    );
}
