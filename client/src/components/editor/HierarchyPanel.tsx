import { game } from '@/store/gameStore';
import type { EntityState } from '@/network/client/messageTypes';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { ui } from '@/components/ui/theme';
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
        <div className={`w-80 shrink-0 h-full border-r-2 border-[#0d0d0f] bg-[#0a0a0c] flex flex-col z-30`}>
            <div className="px-5 py-4 bg-[#0d0d0f]/60 border-b-2 border-[#0d0d0f] flex flex-col gap-4">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <h3 className={ui.label}>Hierarchy</h3>
                    </div>
                    <span className="text-[10px] font-black text-[#2a2a35] tracking-widest uppercase bg-[#050507] px-2 py-0.5 rounded-full border border-[#1e1e24]">{entities.length} INSTANCES</span>
                </div>
                
                <div className="grid grid-cols-3 gap-2">
                    <Button
                        onClick={() => {
                            if (window.confirm('Reset to default scenario?')) {
                                onImport(getDefaultWorldEntities());
                            }
                        }}
                        variant="secondary"
                        className="py-1.5 px-0 h-auto text-[8px] bg-[#1e1e24]/30 border-[#1e1e24] hover:bg-[#e89a42]/10 hover:border-[#e89a42]/30 flex flex-col gap-1 items-center"
                    >
                        RESET
                    </Button>
                    <Button
                        onClick={handleImportClick}
                        variant="secondary"
                        className="py-1.5 px-0 h-auto text-[8px] bg-[#1e1e24]/30 border-[#1e1e24] hover:bg-[#4ade80]/10 hover:border-[#4ade80]/30 flex flex-col gap-1 items-center"
                    >
                        IMPORT
                    </Button>
                    <Button
                        onClick={onExport}
                        variant="secondary"
                        className="py-1.5 px-0 h-auto text-[8px] bg-[#1e1e24]/30 border-[#1e1e24] hover:bg-[#60a5fa]/10 hover:border-[#60a5fa]/30 flex flex-col gap-1 items-center"
                    >
                        EXPORT
                    </Button>
                </div>
            </div>

            <div className="flex-1 overflow-y-auto chat-scrollbar p-2">
                <div className="space-y-1">
                    {entities.map(e => (
                        <div
                            key={e.id}
                            onClick={() => game.updateState(s => { s.editor.selectedEntityId = e.id; })}
                            onContextMenu={ev => {
                                ev.preventDefault();
                                onContextMenu(ev.clientX, ev.clientY, e.id);
                            }}
                            className={`group relative flex items-center gap-3 px-3 py-2 rounded-sm cursor-pointer border-2 transition-all ${selectedId === e.id
                                ? 'bg-[#e89a42]/10 border-[#e89a42]/40 shadow-[inset_0_0_10px_rgba(232,154,66,0.05)]'
                                : 'bg-transparent border-transparent hover:bg-[#0d0d0f] hover:border-[#1e1e24]'
                                }`}
                        >
                            <div className="flex-1 min-w-0">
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
                                        className="w-full py-0.5 px-1 h-6 text-[10px]"
                                    />
                                ) : (
                                    <div className={`text-[11px] font-bold truncate ${selectedId === e.id ? 'text-[#f4eef5]' : 'text-[#f4eef5]/60'}`}>
                                        {e.modelPath.replace(/\.glb$/, '')}
                                    </div>
                                )}
                            </div>
                            
                            <div className={`text-[9px] font-mono ${selectedId === e.id ? 'text-[#e5c158]/60' : 'text-[#2a2a35]'}`}>
                                #{e.id}
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}


