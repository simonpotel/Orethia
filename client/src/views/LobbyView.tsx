import { Canvas } from '@react-three/fiber';
import { useGameState } from '@/hooks/useGameState';
import { Models } from '@/components/game/entities/Models';
import { Terrain } from '@/components/game/world/Terrain';
import { Water } from '@/components/game/world/Water';
import { IsometricCamera } from '@/components/game/render/IsometricCamera';
import { IsometricControls } from '@/components/game/render/IsometricControls';
import { DynamicLighting } from '@/components/game/render/DynamicLighting';
import { SceneLoader } from '@/components/game/render/SceneLoader';
import { StatsMonitor, GpuStatsCapture } from '@/components/debug/StatsMonitor';
import { ChatWindow } from '@/components/game/ChatWindow';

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
                    <IsometricCamera zoom={20} />

                    {/* couleur de fond du monde (ciel bleu tropical) */}
                    <color attach="background" args={['#e7e7e7ff']} />

                    {/* configuration des lumières dynamiques jour/nuit */}
                    <DynamicLighting cycleDuration={60} />

                    {/* chargement des éléments de la scène */}
                    <SceneLoader>
                        {/* océan infini */}
                        <Water />
                        <Terrain />
                        {/* groupe décalé pour poser les modèles sur l'île */}
                        <group position={[0, 0.2, 0]}>
                            {/* rendu instancié des entités */}
                            <Models entities={gameState.entities} />
                        </group>
                    </SceneLoader>

                    {/* contrôles de navigation (rotation uniquement horizontale) */}
                    <IsometricControls minZoom={10} maxZoom={60} />
                </Canvas>
            </div>
            <ChatWindow />
        </div >
    );
}
