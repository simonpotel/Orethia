// panneau hiérarchie à gauche - liste des entités dans la scène
import { game } from '@/store/gameStore';
import type { EntityState } from '@/network/client/messageTypes';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';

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
                    <Button
                        onClick={() => {
                            if (window.confirm('Replace current entries with default world?')) {
                                onImport(getDefaultWorldEntities());
                            }
                        }}
                        variant="secondary"
                        className="text-[9px] px-2 py-0.5 h-auto text-yellow-400 bg-yellow-500/10 border-yellow-500/20 hover:bg-yellow-500/20"
                    >
                        DEFAULT
                    </Button>
                    <Button
                        onClick={handleImportClick}
                        variant="secondary"
                        className="text-[9px] px-2 py-0.5 h-auto text-green-400 bg-green-500/10 border-green-500/20 hover:bg-green-500/20"
                    >
                        IMPORT
                    </Button>
                    <Button
                        onClick={onExport}
                        variant="secondary"
                        className="text-[9px] px-2 py-0.5 h-auto text-blue-400 bg-blue-500/10 border-blue-500/20 hover:bg-blue-500/20"
                    >
                        EXPORT
                    </Button>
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
                            <Input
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
                                className="px-1 py-0 h-auto text-[9px]"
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
