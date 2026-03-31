// vue principale de l'éditeur de map
// compose les différents panneaux et la scène 3d
import { useState } from 'react';
import { game } from '@/store/gameStore';
import { useGameState } from '@/hooks/useGameState';
import { useAvailableModels } from '@/hooks/useAvailableModels';
import { useEditorKeyboard } from '@/hooks/useEditorKeyboard';
import { ContextMenu } from '@/components/ui/ContextMenu';

import type { EntityState } from '@/network/client/messageTypes';

// sous-composants de l'éditeur
import { HierarchyPanel } from '@/components/editor/HierarchyPanel';
import { InspectorPanel } from '@/components/editor/InspectorPanel';
import { AssetCatalog } from '@/components/editor/AssetCatalog';
import { EditorScene } from '@/components/editor/EditorScene';
import { EffectTester } from '@/components/editor/EffectTester';

export function EditorView() {
    // état global du jeu (sélectionné pour éviter les re-renders inutiles)
    const entities = useGameState(s => s.entities);
    const selectedId = useGameState(s => s.editor.selectedEntityId);
    
    const { models, loading } = useAvailableModels();
    
    // états locaux pour l'interface
    const [contextMenu, setContextMenu] = useState<{ x: number; y: number; entityId: number } | null>(null);
    const [renaming, setRenaming] = useState<number | null>(null);
    const [loadedAsset, setLoadedAsset] = useState<string | null>(null);
    const [showHitboxes, setShowHitboxes] = useState(false);
    
    // données dérivées
    const entitiesList = Array.from(entities.values());
    const selectedEntity = selectedId !== null ? entities.get(selectedId) ?? null : null;

    // raccourcis clavier
    useEditorKeyboard(selectedEntity);

    const handleExport = () => {
        const data = JSON.stringify(entitiesList, null, 2);
        const blob = new Blob([data], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `map_export_${new Date().toISOString().slice(0, 10)}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    };

    const handleImport = (newEntities: EntityState[]) => {
        game.updateState(s => {
            s.entities = new Map(newEntities.map(e => [e.id, e]));
            s.editor.selectedEntityId = null;
        });
    };

    return (
        <div className="w-screen h-screen bg-[#0a0a0a] text-white/80 flex flex-col font-cinzel overflow-hidden relative">
            <EffectTester selectedEntityId={selectedId} />
            {/* zone principale : hiérarchie + scène + inspecteur */}
            <div className="flex-1 flex overflow-hidden relative">
                 <EditorScene
                    entities={entities}
                    selectedEntity={selectedEntity}
                    onDrop={model => game.addEntity(model)}
                    showHitboxes={showHitboxes}
                />

                {/* overlay for keybinds */}
                <div className="absolute bottom-3 left-4 pointer-events-none select-none z-10">
                    <div className="flex flex-wrap gap-x-4 text-[7px] text-[#dfbe73]/60 uppercase tracking-[0.2em] font-bold">
                        <span>ZQSD move</span>
                        <span>Space/Ctrl+Z/S vert</span>
                        <span>A/E rotY</span>
                        <span>W/X rotX</span>
                        <span>+/- scale</span>
                        <span>Esc deselect</span>
                    </div>
                </div>

                {/* hitbox toggle button */}
                <div className="absolute top-4 right-4 z-10">
                    <button
                        onClick={() => setShowHitboxes(!showHitboxes)}
                        className={`px-3 py-2 text-[9px] uppercase tracking-wider rounded border transition-colors ${
                            showHitboxes 
                                ? 'bg-green-500/20 border-green-500/50 text-green-400' 
                                : 'bg-black/60 border-white/10 text-white/40 hover:text-white/60'
                        }`}
                    >
                        Hitboxes {showHitboxes ? 'ON' : 'OFF'}
                    </button>
                </div>

                <InspectorPanel
                    entity={selectedEntity}
                />
            </div>

            {/* zone du bas : hiérarchie + catalogue d'assets */}
            <div className="h-52 border-t border-[#b38e40]/20 flex medieval-scroll rounded-none shadow-none">
                <HierarchyPanel
                    entities={entitiesList}
                    selectedId={selectedId}
                    renaming={renaming}
                    onCancelRename={() => setRenaming(null)}
                    onContextMenu={(x, y, entityId) => setContextMenu({ x, y, entityId })}
                    onExport={handleExport}
                    onImport={handleImport}
                />

                <AssetCatalog
                    models={models}
                    loading={loading}
                    loadedAsset={loadedAsset}
                    onSelectAsset={setLoadedAsset}
                />
            </div>

            {/* menu contextuel (clic droit) */}
            {contextMenu && (
                <ContextMenu
                    x={contextMenu.x}
                    y={contextMenu.y}
                    items={[
                        {
                            label: 'Duplicate',
                            onClick: () => {
                                if (contextMenu) {
                                    game.duplicateEntity(contextMenu.entityId);
                                    setContextMenu(null);
                                }
                            }
                        },
                        {
                            label: 'Rename',
                            onClick: () => {
                                if (contextMenu) {
                                    setRenaming(contextMenu.entityId);
                                    setContextMenu(null);
                                }
                            }
                        },
                        {
                            label: 'Delete',
                            onClick: () => {
                                if (contextMenu) {
                                    game.deleteEntity(contextMenu.entityId);
                                    setContextMenu(null);
                                }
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
