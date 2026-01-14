import { Canvas } from '@react-three/fiber';
import { game } from '@/store/gameStore';
import type { EntityState } from '@/network/client/messageTypes';
import { PerspectiveCamera, OrbitControls } from '@react-three/drei';
import { SceneLoader } from '@/components/game/render/SceneLoader';
import { Terrain } from '@/components/game/world/Terrain';
import { Water } from '@/components/game/world/Water';
import { Models } from '@/components/game/entities/Models';
import { SelectionIndicator } from '@/components/editor/SelectionIndicator';

interface EditorSceneProps {
    entities: Map<number, EntityState>;
    selectedEntity: EntityState | null;
    onDrop: (model: string) => void;
}

export function EditorScene({ entities, selectedEntity, onDrop }: EditorSceneProps) {
    return (
        <div
            className="flex-1 bg-[#0d0d0d] relative"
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
            >
                <PerspectiveCamera makeDefault position={[30, 30, 30]} far={8000} />
                <ambientLight intensity={1} />
                <SceneLoader>
                    <Terrain />
                    <Water />
                    <group position={[0, 0.2, 0]}>
                        <Models entities={entities} onSelect={id => game.updateState(s => { s.editor.selectedEntityId = id; })} />
                    </group>
                    {selectedEntity && <SelectionIndicator entity={selectedEntity} />}
                </SceneLoader>
                <OrbitControls makeDefault />
            </Canvas>
        </div>
    );
}
