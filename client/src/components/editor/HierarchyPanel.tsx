// panneau hiérarchie à gauche - liste des entités dans la scène
import { game } from '@/store/gameStore';
import type { EntityState } from '@/network/client/messageTypes';

interface HierarchyPanelProps {
    entities: EntityState[];
    selectedId: number | null;
    renaming: number | null;
    onCancelRename: () => void;
    onContextMenu: (x: number, y: number, entityId: number) => void;
}

export function HierarchyPanel({
    entities,
    selectedId,
    renaming,
    onCancelRename,
    onContextMenu
}: HierarchyPanelProps) {
    return (
        <div className="w-44 border-r border-white/5 bg-[#0d0d0d] overflow-y-auto">
            {/* titre du panneau */}
            <div className="px-2 py-1.5 text-[8px] text-gray-600 uppercase border-b border-white/5">
                hierarchy ({entities.length})
            </div>

            {/* liste des entités */}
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
    );
}
