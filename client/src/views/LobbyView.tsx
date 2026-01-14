import { useState } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { useEffect } from 'react';
import { useGameState } from '@/hooks/useGameState';
import { Models } from '@/components/game/entities/Models';
import { Terrain } from '@/components/game/world/Terrain';
import { Water } from '@/components/game/world/Water';
import { IsometricCamera } from '@/components/game/render/IsometricCamera';
import { SceneLoader } from '@/components/game/render/SceneLoader';
import { StatsMonitor, GpuStatsCapture } from '@/components/debug/StatsMonitor';
import { ChatWindow } from '@/components/game/ChatWindow';
import { IsometricControls } from '@/components/game/render/IsometricControls';
import { createXRStore, XR, useXR } from '@react-three/xr';
import { Button } from '@/components/ui/Button';
import type { EntityState } from '@/network/client/messageTypes';
import { game } from '@/store/gameStore';

const store = createXRStore();

function GameWorld({ entities }: { entities: Map<number, EntityState> }) {
    const handleEntityClick = (entityId: number) => {
        game.selectEntity(entityId);
        console.log('Selected entity:', entityId);
    };

    return (
        <SceneLoader>
            <Terrain />
            <Water />
            <group position={[0, 0.2, 0]}>
                <Models entities={entities} onSelect={handleEntityClick} />
            </group>
        </SceneLoader>
    );
}

function DesktopScene({ entities }: { entities: Map<number, EntityState> }) {
    return (
        <>
            <StatsMonitor />
            <GpuStatsCapture />
            <IsometricCamera zoom={10} />
            <ambientLight intensity={0.4} />
            {/* lumière directionnelle avec ombres - intensity réduite car on a des ombres */}
            <directionalLight
                position={[50, 150, 50]}
                intensity={1.2}
                castShadow
                shadow-mapSize-width={2048}
                shadow-mapSize-height={2048}
                shadow-camera-near={0.5}
                shadow-camera-far={500}
                shadow-camera-left={-200}
                shadow-camera-right={200}
                shadow-camera-top={200}
                shadow-camera-bottom={-200}
                shadow-bias={-0.0005}
            />
            <GameWorld entities={entities} />
            <IsometricControls minZoom={1} maxZoom={100} />
        </>
    );
}

function ARScene({ entities }: { entities: Map<number, EntityState> }) {
    const isPresenting = useXR((state) => state.session !== null);
    const { scene } = useThree();

    useEffect(() => {
        if (isPresenting) {
            scene.background = null;
        }
    }, [isPresenting, scene]);

    const sceneScale = 0.35;
    const scenePosition: [number, number, number] = [0, -0.6, -1.2];

    return (
        <>
            <ambientLight intensity={1} />
            <group scale={sceneScale} position={scenePosition}>
                <GameWorld entities={entities} />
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
        return (
            <div className="relative w-screen h-screen bg-black overflow-hidden">
                <div className="absolute top-4 right-4 z-50">
                    <Button
                        onClick={handleEnterAR}
                        className="opacity-50 hover:opacity-100 transition-opacity"
                    >
                        AR
                    </Button>
                </div>

                <div className="absolute inset-0">
                    <Canvas
                        shadows
                        dpr={[1, 2]}
                        gl={{
                            powerPreference: "high-performance",
                            antialias: true,
                        }}
                    >
                        <DesktopScene entities={gameState.entities} />
                    </Canvas>
                </div>

                <ChatWindow />
            </div>
        );
    }

    return (
        <div className="relative w-screen h-screen bg-black overflow-hidden">
            <div className="absolute top-4 right-4 z-50">
                <Button
                    onClick={() => setArMode(false)}
                    className="opacity-50 hover:opacity-100 transition-opacity"
                >
                    Desktop
                </Button>
            </div>

            <div className="absolute inset-0">
                <Canvas
                    shadows
                    dpr={[1, 2]}
                    gl={{
                        powerPreference: "high-performance",
                        antialias: true,
                        alpha: true,
                    }}
                >
                    <XR store={store}>
                        <ARScene entities={gameState.entities} />
                    </XR>
                </Canvas>
            </div>
        </div>
    );
}
