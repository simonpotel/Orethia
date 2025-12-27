// vue principale de l'éditeur de map
// compose les différents panneaux et la scène 3d
import { useState } from 'react';
import { game } from '@/store/gameStore';
import { useGameState } from '@/hooks/useGameState';
import { useAvailableModels } from '@/hooks/useAvailableModels';
import { useEditorKeyboard } from '@/hooks/useEditorKeyboard';
import { ContextMenu } from '@/components/ui/ContextMenu';

// sous-composants de l'éditeur
import { HierarchyPanel } from '@/components/editor/HierarchyPanel';
import { InspectorPanel } from '@/components/editor/InspectorPanel';
import { AssetCatalog } from '@/components/editor/AssetCatalog';
import { EditorScene } from '@/components/editor/EditorScene';

export function EditorView() {
    // état global du jeu
    const state = useGameState();
    const { models, loading } = useAvailableModels();

    // états locaux pour l'interface
    const [contextMenu, setContextMenu] = useState<{ x: number; y: number; entityId: number } | null>(null);
    const [renaming, setRenaming] = useState<number | null>(null);
    const [loadedAsset, setLoadedAsset] = useState<string | null>(null);

    // données dérivées
    const selectedId = state.editor.selectedEntityId;
    const entitiesList = Array.from(state.entities.values());
    const selectedEntity = selectedId !== null ? state.entities.get(selectedId) ?? null : null;

    // raccourcis clavier
    useEditorKeyboard(selectedEntity);

    return (
        <div className="w-screen h-screen bg-[#0a0a0a] text-white flex flex-col font-mono overflow-hidden relative">
            {/* zone principale : hiérarchie + scène + inspecteur */}
            <div className="flex-1 flex overflow-hidden relative">
                <HierarchyPanel
                    entities={entitiesList}
                    selectedId={selectedId}
                    renaming={renaming}
                    onCancelRename={() => setRenaming(null)}
                    onContextMenu={(x, y, entityId) => setContextMenu({ x, y, entityId })}
                />

                <EditorScene
                    entities={state.entities}
                    selectedEntity={selectedEntity}
                    onDrop={model => game.addEntity(model)}
                />

                {/* overlay for keybinds */}
                <div className="absolute bottom-3 left-48 pointer-events-none select-none z-10">
                    <div className="flex flex-wrap gap-x-4 text-[7px] text-white/20 uppercase tracking-[0.2em]">
                        <span>ZQSD move</span>
                        <span>A/E rotY</span>
                        <span>W/X rotX</span>
                        <span>+/- scale</span>
                        <span>Esc deselect</span>
                    </div>
                </div>

                <InspectorPanel
                    entity={selectedEntity}
                />
            </div>

            {/* catalogue d'assets en bas */}
            <AssetCatalog
                models={models}
                loading={loading}
                loadedAsset={loadedAsset}
                onSelectAsset={setLoadedAsset}
            />

            {/* menu contextuel (clic droit) */}
            {contextMenu && (
                <ContextMenu
                    x={contextMenu.x}
                    y={contextMenu.y}
                    items={[
                        {
                            label: 'Rename',
                            onClick: () => {
                                setRenaming(contextMenu.entityId);
                                setContextMenu(null);
                            }
                        },
                        {
                            label: 'Delete',
                            onClick: () => {
                                game.deleteEntity(contextMenu.entityId);
                                setContextMenu(null);
                            },
                            danger: true
                        }
                    ]}
                    onClose={() => setContextMenu(null)}
                />
            )}
        </div>
    );
}
