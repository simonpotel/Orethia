// scène 3d de l'éditeur - réutilise les composants de game/render
import { Canvas } from '@react-three/fiber';
import { game } from '@/store/gameStore';
import type { EntityState } from '@/network/client/messageTypes';

// composants de rendu partagés avec le jeu
import { PerspectiveCamera, OrbitControls } from '@react-three/drei';
import { SunsetLighting } from '@/components/game/render/SunsetLighting';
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
    return (
        <div
            className="flex-1 bg-[#0d0d0d]"
            onDragOver={e => e.preventDefault()}
            onDrop={e => {
                const model = e.dataTransfer.getData('model');
                if (model) onDrop(model);
            }}
        >
            <Canvas
                dpr={window.devicePixelRatio}
                performance={{ min: 0.5 }}
                gl={{
                    powerPreference: "high-performance",
                    antialias: true,
                }}
                shadows="soft"  // PCF soft shadows pour low-poly
            >
                <PerspectiveCamera makeDefault position={[30, 30, 30]} />

                {/* couleur de fond du monde (ciel coucher de soleil) */}
                <color attach="background" args={['#ffa07a']} />

                {/* configuration des lumières scene (sunset avec shadows) */}
                <SunsetLighting />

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

