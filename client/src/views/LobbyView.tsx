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
import { StatsMonitor, GpuStatsCapture } from '@/components/debug/StatsMonitor';
import { ChatWindow } from '@/components/game/ChatWindow';
import { IsometricControls } from '@/components/game/render/IsometricControls';
import { CampMarkers } from '@/components/game/render/CampMarkers';
import { Text as DreiText } from '@react-three/drei';
import { createXRStore, XR, useXR, XROrigin } from '@react-three/xr';
import { Button } from '@/components/ui/Button';
import { CampPanel } from '@/components/game/CampPanel';
import { UnitStatsPanel } from '@/components/game/UnitStatsPanel';
import type { EntityState, PacketVRPlayerUpdate } from '@/network/client/messageTypes';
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
    if (!vrPlayers) return null;

    return (
        <group>
            {Array.from(vrPlayers.values()).map(player => {
                if (player.playerId === selfPlayerId) return null;
                return (
                    <group key={player.playerId} position={[player.x, player.y, player.z]} rotation={[player.rotX, player.rotY, player.rotZ]}>
                        <mesh>
                            <boxGeometry args={[5, 5, 5]} />
                            <meshStandardMaterial color="#ffffff" transparent opacity={0.6} side={THREE.DoubleSide} />
                        </mesh>
                        <mesh position={[0, 0, -0.3]} scale={[0.1, 0.1, 0.5]}>
                            <boxGeometry />
                            <meshStandardMaterial color="yellow" />
                        </mesh>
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

function GameWorld({ entities, camps, selfPlayerId, showWater = true, timeOfDay, showClimaticEffects = true, weatherCurrent }: {
    entities: Map<number, EntityState>;
    camps: Map<number, { x: number; y: number; z: number; troopIds: number[]; otherIds: number[]; ownerId: number; captureProgress: number; capturingPlayerId: number }>;
    selfPlayerId: number | null;
    showWater?: boolean;
    timeOfDay?: number;
    showClimaticEffects?: boolean;
    weatherCurrent: number;
}) {
    const handleEntityClick = (entityId: number) => {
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

function DesktopScene({ entities, camps, selfPlayerId, vrPlayers, weatherCurrent, timeOfDay }: {
    entities: Map<number, EntityState>;
    camps: Map<number, { x: number; y: number; z: number; troopIds: number[]; otherIds: number[]; ownerId: number; captureProgress: number; capturingPlayerId: number }>;
    selfPlayerId: number | null;
    vrPlayers?: Map<number, PacketVRPlayerUpdate>;
    weatherCurrent: number;
    timeOfDay: number;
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
            <GameWorld entities={entities} camps={camps} selfPlayerId={selfPlayerId} showWater={true} timeOfDay={interpolatedTime} showClimaticEffects={true} weatherCurrent={weatherCurrent} />
            <VRPlayers vrPlayers={vrPlayers} selfPlayerId={selfPlayerId} />
            <IsometricControls minZoom={1} maxZoom={100} />
        </>
    );
}

function ARScene({ entities, camps, selfPlayerId, vrPlayers, weatherCurrent, timeOfDay }: {
    entities: Map<number, EntityState>;
    camps: Map<number, { x: number; y: number; z: number; troopIds: number[]; otherIds: number[]; ownerId: number; captureProgress: number; capturingPlayerId: number }>;
    selfPlayerId: number | null;
    vrPlayers?: Map<number, PacketVRPlayerUpdate>;
    weatherCurrent: number;
    timeOfDay: number;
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
                <GameWorld entities={entities} camps={camps} selfPlayerId={selfPlayerId} showWater={true} timeOfDay={interpolatedTime} showClimaticEffects={true} weatherCurrent={weatherCurrent} />
                <VRPlayers vrPlayers={vrPlayers} selfPlayerId={selfPlayerId} />
            </group>
        </>
    );
}

export function LobbyView() {
    const entities = useGameState(s => s.entities);
    const camps = useGameState(s => s.camps);
    const vrPlayers = useGameState(s => s.vrPlayers);
    const selfPlayerId = useGameState(s => s.multiplayer.selfPlayerId);
    const showStartMessage = useGameState(s => s.showStartMessage);
    const winnerId = useGameState(s => s.winnerId);
    const selectedCampId = useGameState(s => s.selectedCampId);
    const players = useGameState(s => s.players);
    const weatherCurrent = useGameState(s => s.weather.current);
    const troops = useGameState(s => s.troops);
    const timeOfDay = useGameState(s => s.timeOfDay || 0.75);
    
    const income = selfPlayerId !== null ? (Array.from(camps.values()).filter(c => c.ownerId === selfPlayerId).length * 10) : 0;
    const selectedTroopId = useGameState(s => s.editor.selectedEntityId);
    const selectedTroop = (selectedTroopId !== null && troops) ? troops.get(selectedTroopId) : undefined;

    const [arMode, setArMode] = useState(false);

    const handleEnterAR = () => {
        setArMode(true);
        store.enterAR();
    };

    if (!arMode) {
        const selfPlayer = selfPlayerId !== null ? players?.get(selfPlayerId) : undefined;
        const gold = selfPlayer?.gold ?? 0;
        const troopCount = selfPlayerId !== null ? Array.from(camps.values()).filter(c => c.ownerId === selfPlayerId).reduce((acc, c) => acc + c.troopIds.length, 0) : 0;

        return (
            <div className="relative w-screen h-screen bg-black overflow-hidden">
                {/* Overlays */}
                {showStartMessage && (
                    <div className="absolute inset-0 z-50 flex items-center justify-center pointer-events-none medieval-overlay animate-fade-in">
                        <h2 className="text-white text-7xl font-cinzel font-bold tracking-[0.5em] animate-pulse drop-shadow-[0_0_30px_rgba(203,168,93,0.5)] uppercase">
                            Bataille Engagée
                        </h2>
                    </div>
                )}
                
                {winnerId !== null && (
                    <div className="absolute inset-0 z-[70] flex items-center justify-center medieval-overlay animate-fade-in pointer-events-auto">
                        <div className="max-w-md w-full medieval-scroll p-10 shadow-[0_0_50px_rgba(0,0,0,0.8)] text-center">
                            <h2 className="text-[#dfbe73] text-5xl font-cinzel font-bold mb-4 uppercase">Victoire</h2>
                            <div className="mb-10 text-white/80 text-3xl font-cinzel font-bold">Seigneur {winnerId}</div>
                            <button onClick={() => game.returnToLobby()} className="gold-button-engraved w-full h-16 text-sm flex items-center justify-center">
                                RETOUR AU LOBBY
                            </button>
                        </div>
                    </div>
                )}

                {/* Side Controls (Top Right) */}
                <div className="absolute top-6 right-6 z-50 flex flex-col items-end gap-3 pointer-events-auto font-cinzel">
                    <button
                        onClick={() => game.onToggleMenu?.()}
                        className="medieval-scroll p-4 shadow-xl hover:brightness-110 transition-all group scale-90"
                        title="Menu (Esc)"
                    >
                        <svg className="w-6 h-6 text-[#dfbe73] group-hover:scale-110 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                        </svg>
                    </button>
                    <button onClick={handleEnterAR} className="gold-button-engraved py-2 px-6 text-[10px]">
                        IMMERSION AR
                    </button>
                </div>

                {/* BOTTOM HUD CONTAINER */}
                <div className="absolute bottom-0 left-0 w-full h-40 z-50 pointer-events-none flex items-end justify-between px-10 pb-8">
                    
                    {/* LEFT: Resources */}
                    <div className="w-80 flex flex-col items-start gap-3 pointer-events-auto">
                        <div className="medieval-scroll p-4 min-w-[240px] shadow-2xl">
                            <div className="flex items-center justify-between gap-6">
                                {/* Gold */}
                                <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 bg-white/5 rounded-full flex items-center justify-center border border-[#b38e40]/20">
                                        <img src="/Gold.png" alt="Gold" className="w-6 h-6" />
                                    </div>
                                    <div className="flex flex-col">
                                        <div className="flex items-center gap-2">
                                            <span className="text-xl font-cinzel font-bold text-[#dfbe73] tracking-wider">{gold}</span>
                                            <span className="text-[6px] text-white/10 font-mono">v1.0.1</span>
                                        </div>
                                        <div className="flex items-center gap-1.5">
                                            <span className="text-[#dfbe73]/60 text-[8px] font-bold uppercase tracking-widest">Trésor</span>
                                            {income > 0 && <span className="text-green-500 text-[8px] font-extrabold">+{income}/s</span>}
                                        </div>
                                    </div>
                                </div>
                                <div className="w-px h-8 bg-[#b38e40]/20" />
                                {/* Units */}
                                <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 bg-white/5 rounded-full flex items-center justify-center border border-[#b38e40]/20">
                                        <span className="text-lg">⚔️</span>
                                    </div>
                                    <div className="flex flex-col">
                                        <span className="text-xl font-cinzel font-bold text-[#dfbe73] tracking-wider">{troopCount}</span>
                                        <span className="text-[#dfbe73]/60 text-[8px] font-bold uppercase tracking-widest">Armée</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* CENTER: Circular Minimap */}
                    <div className="flex flex-col items-center gap-3">
                        <div className="w-44 h-44 rounded-full bg-black/20 backdrop-blur-xl border-4 border-[#b38e40] shadow-[0_0_30px_rgba(203,168,93,0.3)] overflow-hidden pointer-events-auto relative group hover:brightness-110 transition-all duration-300">
                             {/* Mock Map Texture/Visual */}
                             <div className="absolute inset-0 bg-black/40" />
                             <div className="absolute inset-0 flex items-center justify-center">
                                <span className="text-[10px] font-cinzel font-bold text-[#dfbe73] tracking-[0.3em] uppercase opacity-60 group-hover:opacity-100 transition-opacity">Tactique</span>
                             </div>
                             {/* Scanner effect */}
                             <div className="absolute w-full h-px bg-[#b38e40]/40 top-0 left-0 animate-[scan_3s_linear_infinite]" />
                        </div>
                    </div>

                    {/* RIGHT: Selection Info */}
                    <div className="w-80 flex items-end justify-end pointer-events-auto">
                        {selectedTroop ? (
                            <UnitStatsPanel troop={selectedTroop} onClose={() => game.selectEntity(null)} />
                        ) : selectedCampId !== null && camps.has(selectedCampId) ? (
                            <CampPanel
                                campId={selectedCampId}
                                campData={camps.get(selectedCampId)!}
                                allCamps={camps}
                                selfPlayerId={selfPlayerId}
                                onClose={() => game.selectCamp(null)}
                            />
                        ) : null}
                    </div>
                </div>

                <ChatWindow />

                {/* Main 3D Canvas */}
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
                        />
                    </Canvas>
                </div>

                <style dangerouslySetInnerHTML={{ __html: `
                    @keyframes scan {
                        from { top: 0; }
                        to { top: 100%; }
                    }
                `}} />
            </div>
        );
    }

    return (
        <div className="relative w-screen h-screen bg-black overflow-hidden pointer-events-auto">
            <div className="absolute top-10 right-4 z-50">
                <Button variant="gold" onClick={() => setArMode(false)}>DESKTOP MODE</Button>
            </div>
            <div className="absolute inset-0">
                <Canvas shadows="soft" dpr={2} gl={{ powerPreference: "high-performance", antialias: true, alpha: true }} frameloop="always">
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
