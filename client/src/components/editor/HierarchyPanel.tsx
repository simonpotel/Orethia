// panneau hiérarchie à gauche - liste des entités dans la scène
import { game } from '@/store/gameStore';
import type { EntityState } from '@/network/client/messageTypes';

import { getDefaultWorldEntities } from './defaultWorld';

interface HierarchyPanelProps {
    entities: EntityState[];
    selectedId: number | null;
    renaming: number | null;
    onCancelRename: () => void;
    onContextMenu: (x: number, y: number, entityId: number) => void;
    onExport: () => void;
    onImport: (entities: EntityState[]) => void;
}

export function HierarchyPanel({
    entities,
    selectedId,
    renaming,
    onCancelRename,
    onContextMenu,
    onExport,
    onImport
}: HierarchyPanelProps) {
    const handleImportClick = () => {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = 'application/json';
        input.onchange = (e: any) => {
            const file = e.target.files[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = (e) => {
                try {
                    const data = JSON.parse(e.target?.result as string);
                    if (Array.isArray(data)) {
                        onImport(data);
                    }
                } catch (err) {
                    console.error('Failed to parse import file:', err);
                }
            };
            reader.readAsText(file);
        };
        input.click();
    };

    return (
        <div className="w-80 shrink-0 h-full border-r border-white/10 bg-[#111] flex flex-col">
            {/* titre du panneau */}
            <div className="px-2 py-1.5 text-[8px] text-gray-600 uppercase border-b border-white/5 flex justify-between items-center shrink-0">
                <span>hierarchy ({entities.length})</span>
                <div className="flex gap-2">
                    <button
                        onClick={() => {
                            if (window.confirm('Replace current entries with default world?')) {
                                onImport(getDefaultWorldEntities());
                            }
                        }}
                        className="text-yellow-400 bg-yellow-500/10 hover:bg-yellow-500/20 hover:text-yellow-300 px-2 rounded cursor-pointer transition-colors"
                        title="Load Default World"
                    >
                        DEFAULT
                    </button>
                    <button
                        onClick={handleImportClick}
                        className="text-green-400 bg-green-500/10 hover:bg-green-500/20 hover:text-green-300 px-2 rounded cursor-pointer transition-colors"
                        title="Import from JSON"
                    >
                        IMPORT
                    </button>
                    <button
                        onClick={onExport}
                        className="text-blue-400 bg-blue-500/10 hover:bg-blue-500/20 hover:text-blue-300 px-2 rounded cursor-pointer transition-colors"
                        title="Export to JSON"
                    >
                        EXPORT
                    </button>
                </div>
            </div>

            {/* liste des entités avec scroll */}
            <div className="flex-1 overflow-y-auto">
                {entities.map(e => (
                    <div
                        key={e.id}
                        onClick={() => game.updateState(s => { s.editor.selectedEntityId = e.id; })}
                        onContextMenu={ev => {
                            ev.preventDefault();
                            onContextMenu(ev.clientX, ev.clientY, e.id);
                        }}
                        className={`px-2 py-1 text-[9px] cursor-pointer border-l-2 truncate ${selectedId === e.id
                            ? 'border-blue-500 bg-blue-500/10 text-blue-400'
                            : 'border-transparent text-gray-600 hover:bg-white/5'
                            }`}
                    >
                        {renaming === e.id ? (
                            <input
                                autoFocus
                                defaultValue={e.modelPath.replace(/\.glb$/, '')}
                                onBlur={ev => {
                                    game.renameEntity(e.id, ev.target.value);
                                    onCancelRename();
                                }}
                                onKeyDown={ev => {
                                    if (ev.key === 'Enter') ev.currentTarget.blur();
                                    if (ev.key === 'Escape') onCancelRename();
                                }}
                                className="bg-black/40 border border-white/20 px-1 w-full rounded text-[9px] outline-none"
                            />
                        ) : (
                            e.modelPath.replace(/\.glb$/, '')
                        )}
                    </div>
                ))}
            </div>
        </div>
    );
}
