// scène 3d de l'éditeur - réutilise les composants de game/render
import { useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { game } from '@/store/gameStore';
import type { EntityState } from '@/network/client/messageTypes';

// composants de rendu partagés avec le jeu
import { PerspectiveCamera, OrbitControls } from '@react-three/drei';
import { DynamicLighting } from '@/components/game/render/DynamicLighting';
import { SceneLoader } from '@/components/game/render/SceneLoader';
import { Terrain } from '@/components/game/world/Terrain';
import { Water } from '@/components/game/world/Water';
import { Models } from '@/components/game/entities/Models';

// composant spécifique à l'éditeur
import { SelectionIndicator } from '@/components/editor/SelectionIndicator';

interface EditorSceneProps {
    entities: Map<number, EntityState>;
    selectedEntity: EntityState | null;
    onDrop: (model: string) => void;
}

export function EditorScene({ entities, selectedEntity, onDrop }: EditorSceneProps) {
    const [timeOfDay, setTimeOfDay] = useState(0.2);

    return (
        <div
            className="flex-1 bg-[#0d0d0d] relative"
            onDragOver={e => e.preventDefault()}
            onDrop={e => {
                const model = e.dataTransfer.getData('model');
                if (model) onDrop(model);
            }}
        >
            <div className="absolute top-6 right-4 z-20 bg-black/40 px-2 py-1 rounded shadow-lg backdrop-blur-sm">
                <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.01"
                    value={timeOfDay}
                    onChange={e => setTimeOfDay(parseFloat(e.target.value))}
                    className="w-32 cursor-pointer accent-blue-500"
                />
            </div>

            <Canvas
                dpr={window.devicePixelRatio}
                performance={{ min: 0.5 }}
                gl={{
                    powerPreference: "high-performance",
                    antialias: true,
                }}
                shadows="soft"
            >
                <PerspectiveCamera makeDefault position={[30, 30, 30]} />

                {/* couleur de fond du monde (géré par DynamicLighting) */}
                <color attach="background" args={['#87ceeb']} />

                {/* éclairage avec temps manuel */}
                <DynamicLighting manualTime={timeOfDay} />

                {/* chargement des assets avec suspense */}
                <SceneLoader>
                    {/* océan infini */}
                    <Water />
                    {/* île flottante au centre */}
                    <Terrain />
                    {/* groupe décalé pour poser les modèles sur l'île */}
                    <group position={[0, 0.2, 0]}>
                        <Models entities={entities} onSelect={id => game.updateState(s => { s.editor.selectedEntityId = id; })} />
                    </group>
                    {selectedEntity && <SelectionIndicator entity={selectedEntity} />}
                </SceneLoader>

                {/* contrôles de navigation libres pour l'éditeur */}
                <OrbitControls makeDefault />
            </Canvas>
        </div>
    );
}
