import { Suspense, memo, useState, useEffect, type ReactNode } from 'react';
import { Canvas } from '@react-three/fiber';
import { useGLTF, useProgress } from '@react-three/drei';
import { Lightning } from '@/components/game/render/Lightning';
import { FireLight } from '@/components/game/entities/FireLight';
import * as THREE from 'three';

interface CampObjectProps {
    model: string;
    position: [number, number, number];
    rotation?: [number, number, number];
    scale?: number;
}

const CampObject = memo(function CampObject({ model, position, rotation = [0, 0, 0], scale = 1 }: CampObjectProps) {
    const { scene } = useGLTF(`/models/${model}`);
    return (
        <primitive
            object={scene.clone()}
            position={position}
            rotation={rotation}
            scale={[scale, scale, scale]}
        />
    );
});

function CampScene({ onLoaded }: { onLoaded: () => void }) {
    const cx = 0, cy = 0, cz = 0;

    useEffect(() => {
        onLoaded();
    }, [onLoaded]);

    return (
        <group>
            <CampObject model="Campfire_1.glb" position={[cx - 13, cy + 2, cz + 7]} scale={4} />
            <CampObject model="Tent.glb" position={[cx + 17.5, cy + 0.2, cz + 4.5]} rotation={[0, -1, 0]} scale={1.3} />
            <CampObject model="Rocks.glb" position={[cx - 2.5, cy + 0.1, cz + 5]} scale={8} />
            <CampObject model="Rocks.glb" position={[cx - 15.5, cy + 0.1, cz + 16]} rotation={[0, -1.6, 0]} scale={10.9} />
            <CampObject model="Rocks.glb" position={[cx - 11.5, cy + 0.1, cz - 5]} rotation={[0, -3.2, 0]} scale={9.4} />
            <CampObject model="Rocks.glb" position={[cx + 12, cy + 0.1, cz - 7.5]} rotation={[0, -1.2, 0]} scale={8} />
            <CampObject model="Wood_Log_with_Moss.glb" position={[cx - 24, cy, cz + 9]} scale={6} />
            <CampObject model="Tree.glb" position={[cx - 5.5, cy, cz - 4.5]} scale={0.06} />
            <CampObject model="Flower_Group.glb" position={[cx, cy + 0.2, cz + 1.5]} scale={1} />
            <CampObject model="Flower_Group.glb" position={[cx - 6.5, cy + 0.2, cz + 17]} scale={1.3} />
            <CampObject model="Flower_Group.glb" position={[cx + 21, cy + 0.2, cz + 14.5]} rotation={[0, 0.2, 0]} scale={1.4} />
            <CampObject model="Mushroom_1.glb" position={[cx - 1.5, cy + 0.3, cz - 4]} scale={10} />

            <FireLight x={cx - 13} y={cy + 2} z={cz + 7} type="camp" />

            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.1, 0]}>
                <planeGeometry args={[200, 200]} />
                <meshBasicMaterial color="#1a2b1a" />
            </mesh>
        </group>
    );
}

function LoadingIndicator() {
    const { progress } = useProgress();

    return (
        <div className="absolute inset-0 flex items-center justify-center z-50">
            <div className="flex flex-col items-center gap-4">
                <div className="relative">
                    <div className="w-16 h-16 border-4 border-amber-500/20 rounded-full"></div>
                    <div className="absolute inset-0 w-16 h-16 border-4 border-amber-500 border-t-transparent rounded-full animate-spin"></div>
                </div>
                <div className="text-white/60 text-sm font-medium">
                    {Math.round(progress)}%
                </div>
            </div>
        </div>
    );
}

interface LobbySceneProps {
    children?: ReactNode;
    hideLogo?: boolean;
    hideUI?: boolean;
}

export function LobbyScene({ children, hideLogo = false, hideUI = false }: LobbySceneProps) {
    const [sceneReady, setSceneReady] = useState(false);
    const { active, progress } = useProgress();

    const isFullyLoaded = !active && progress === 100 && sceneReady;

    return (
        <div className="relative w-screen h-screen overflow-hidden">
            <div
                className="absolute inset-0"
                style={{
                    background: 'linear-gradient(180deg, #0a0f1a 0%, #121a2e 30%, #1a2a1a 70%, #0d1a0d 100%)'
                }}
            />

            <div className="absolute inset-0">
                <Canvas
                    dpr={1}
                    camera={{
                        position: [-45.6, 9, -13.23],
                        fov: 45,
                        near: 0.1,
                        far: 200,
                        rotation: [0.1, -2.136, 0]
                    }}
                    gl={{
                        powerPreference: "high-performance",
                        antialias: false,
                        stencil: false,
                        depth: true,
                    }}
                    onCreated={({ scene }) => {
                        scene.background = new THREE.Color('#0a0f1a');
                        scene.fog = new THREE.Fog('#0a0f1a', 30, 100);
                    }}
                    frameloop="demand"
                >
                    <Suspense fallback={null}>
                        <Lightning timeOfDay={0.75} />
                        <CampScene onLoaded={() => setSceneReady(true)} />
                    </Suspense>
                </Canvas>
            </div>

            <div
                className="absolute inset-0 pointer-events-none"
                style={{
                    background: 'radial-gradient(ellipse at center, transparent 20%, rgba(10, 15, 26, 0.4) 70%, rgba(10, 15, 26, 0.8) 100%)'
                }}
            />

            {!isFullyLoaded && !hideUI && <LoadingIndicator />}

            <div
                className="absolute inset-0 flex flex-col items-center pointer-events-none transition-opacity duration-500"
                style={{ opacity: isFullyLoaded ? 1 : 0 }}
            >
                {!hideLogo && (
                    <div className="pt-8 md:pt-12">
                        <img
                            src="/Logo_title_orethia.svg"
                            alt="Orethia"
                            className="h-16 md:h-24 lg:h-28 w-auto drop-shadow-2xl"
                            style={{
                                filter: 'drop-shadow(0 0 20px rgba(244, 193, 93, 0.3))'
                            }}
                        />
                    </div>
                )}

                {children && (
                    <div className="flex-1 flex items-center justify-center w-full pointer-events-auto">
                        {children}
                    </div>
                )}
            </div>
        </div>
    );
}

useGLTF.preload('/models/Campfire_1.glb');
useGLTF.preload('/models/Tent.glb');
useGLTF.preload('/models/Rocks.glb');
useGLTF.preload('/models/Wood_Log_with_Moss.glb');
useGLTF.preload('/models/Tree.glb');
useGLTF.preload('/models/Flower_Group.glb');
useGLTF.preload('/models/Mushroom_1.glb');
