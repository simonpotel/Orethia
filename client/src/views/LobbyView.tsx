import { Canvas } from '@react-three/fiber';
import { useGameState } from '@/hooks/useGameState';
import { Models } from '@/components/game/entities/Models';
import { Island } from '@/components/game/world/Terrain';
import { Water } from '@/components/game/world/Water';
import { IsometricCamera } from '@/components/game/render/IsometricCamera';
import { IsometricControls } from '@/components/game/render/IsometricControls';
import { TropicalLighting } from '@/components/game/render/TropicalLighting';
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
                >
                    {/* stats.js (fps/ms/mb) et capture gpu */}
                    <StatsMonitor />
                    <GpuStatsCapture />

                    {/* configuration de la caméra isométrique */}
                    <IsometricCamera zoom={20} />

                    {/* couleur de fond du monde (bleu ciel tropical) */}
                    <color attach="background" args={['#87ceeb']} />

                    {/* configuration des lumières scene (tropical) */}
                    <TropicalLighting />

                    {/* chargement des éléments de la scène */}
                    <SceneLoader>
                        {/* océan infini */}
                        <Water />
                        {/* île flottante au centre */}
                        <Island radius={20} sandWidth={5} />
                        {/* groupe décalé pour poser les modèles sur l'île */}
                        <group position={[0, 0.5, 0]}>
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
