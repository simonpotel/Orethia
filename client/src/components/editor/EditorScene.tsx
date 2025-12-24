// scène 3d de l'éditeur - réutilise les composants de game/render
import { Canvas } from '@react-three/fiber';
import { game } from '@/store/gameStore';
import type { EntityState } from '@/network/client/messageTypes';

// composants de rendu partagés avec le jeu
import { IsometricCamera } from '@/components/game/render/IsometricCamera';
import { IsometricControls } from '@/components/game/render/IsometricControls';
import { SceneLoader } from '@/components/game/render/SceneLoader';
import { Terrain } from '@/components/game/world/Terrain';
import { Models } from '@/components/game/entities/Models';

// composant spécifique à l'éditeur
import { SelectionIndicator } from '@/components/editor/SelectionIndicator';

interface EditorSceneProps {
    entities: Map<number, EntityState>;
    selectedEntity: EntityState | null;
    onDrop: (model: string) => void;
}

// éclairage simple pour l'éditeur
function EditorLighting() {
    return (
        <>
            <ambientLight intensity={0.6} />
            <directionalLight position={[10, 20, 10]} intensity={1.2} castShadow />
        </>
    );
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
            <Canvas shadows>
                {/* caméra isométrique partagée avec le jeu */}
                <IsometricCamera zoom={40} />

                {/* éclairage simple pour l'éditeur */}
                <EditorLighting />

                {/* chargement des assets avec suspense */}
                <SceneLoader>
                    <Terrain />
                    <Models entities={entities} onSelect={id => game.selectEntity(id)} />
                    {selectedEntity && <SelectionIndicator entity={selectedEntity} />}
                </SceneLoader>

                {/* contrôles de navigation partagés */}
                <IsometricControls minZoom={20} maxZoom={100} />
            </Canvas>
        </div>
    );
}
