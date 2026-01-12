import { Canvas } from '@react-three/fiber';
import { useGameState } from '@/hooks/useGameState';
import { Models } from '@/components/game/entities/Models';
import { Terrain } from '@/components/game/world/Terrain';
import { Water } from '@/components/game/world/Water';
import { IsometricCamera } from '@/components/game/render/IsometricCamera';
import { DynamicLighting } from '@/components/game/render/DynamicLighting';
import { SceneLoader } from '@/components/game/render/SceneLoader';
import { StatsMonitor, GpuStatsCapture } from '@/components/debug/StatsMonitor';
import { ChatWindow } from '@/components/game/ChatWindow';
{/* import { OrbitControls } from '@react-three/drei'; */ }
import { IsometricControls } from '@/components/game/render/IsometricControls';

// vue principale 3d du lobby
export function LobbyView() {
    // récupère l'état du jeu (positions des entités)
    const gameState = useGameState();

    return (
        <div className="relative w-screen h-screen bg-black overflow-hidden">
            <div className="absolute inset-0">
                <Canvas
                    dpr={Math.min(window.devicePixelRatio, 1.5)} // limite le dpr pour perf
                    performance={{ min: 0.5 }}
                    gl={{
                        powerPreference: "high-performance",
                        antialias: false, // désactivé pour perf
                    }}
                    shadows="soft"  // PCF soft shadows pour low-poly
                >
                    {/* stats.js (fps/ms/mb) et capture gpu */}
                    <StatsMonitor />
                    <GpuStatsCapture />

                    {/* configuration de la caméra isométrique */}
                    <IsometricCamera zoom={10} />


                    {/* configuration des lumières dynamiques jour/nuit */}
                    <DynamicLighting cycleDuration={60} />

                    {/* chargement des éléments de la scène */}
                    <SceneLoader>
                        {/* sol simple */}
                        <Terrain />
                        <Water />
                        {/* groupe décalé pour poser les modèles sur l'île */}
                        <group position={[0, 0.2, 0]}>
                            {/* rendu instancié des entités */}
                            <Models entities={gameState.entities} />
                        </group>
                    </SceneLoader>

                    {/* contrôles de navigation (rotation uniquement horizontale) */}
                    <IsometricControls minZoom={1} maxZoom={100} />

                    {/* contrôles de navigation libres pour l'éditeur */}
                    {/*<OrbitControls makeDefault />*/}
                </Canvas>
            </div>
            <ChatWindow />
        </div >
    );
}
