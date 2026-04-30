import { useGameState } from '@/hooks/useGameState';
import { ui } from '@/components/ui/theme';
import { game } from '@/store/gameStore';
import { TROOP_TYPES, TROOP_INFO } from '@/network/client/messageTypes';
import { Button } from '@/components/ui/Button';

interface CampPanelProps {
    campId: number;
    campData: {
        x: number;
        y: number;
        z: number;
        troopIds: number[];
        otherIds: number[];
        ownerId: number;
        captureProgress: number;
        capturingPlayerId: number;
    };
    allCamps: Map<number, { x: number; y: number; z: number; troopIds: number[]; otherIds: number[]; ownerId: number; captureProgress: number; capturingPlayerId: number }>;
    selfPlayerId: number | null;
    onClose: () => void;
}

export function CampPanel({ campId, campData, allCamps, selfPlayerId, onClose }: CampPanelProps) {
    const isOwner = campData.ownerId === selfPlayerId;
    const isNeutral = campData.ownerId === 0;
    const otherCampIds = Array.from(allCamps.keys()).filter(id => id !== campId).sort((a, b) => a - b);
    const isBeingCaptured = campData.captureProgress > 0;
    const troopPrices = useGameState(s => s.gameConfig?.troopPrices || []);
    const regions = useGameState(s => s.regions);

    // retrouve la region rattachée à ce camp pour afficher son statut de contrôle
    type RegionEntry = { regionId: number; color: string; campIds: number[]; controllingPlayerId: number };
    let regionEntry: RegionEntry | null = null;
    for (const [regionId, region] of regions) {
        if (!region.campIds.includes(campId)) continue;
        const r = Math.round(Math.min(1, Math.max(0, region.colorR)) * 255);
        const g = Math.round(Math.min(1, Math.max(0, region.colorG)) * 255);
        const b = Math.round(Math.min(1, Math.max(0, region.colorB)) * 255);
        regionEntry = { regionId, color: `rgb(${r}, ${g}, ${b})`, campIds: region.campIds, controllingPlayerId: region.controllingPlayerId };
        break;
    }
    // décompte des camps déjà détenus par le joueur local dans la region
    let regionOwnedByMe = 0;
    if (regionEntry) {
        for (const cid of regionEntry.campIds) {
            const c = allCamps.get(cid);
            if (c && c.ownerId === selfPlayerId) regionOwnedByMe++;
        }
    }

    return (
        <div className="fixed inset-0 flex items-center justify-center bg-black/40 backdrop-blur-[1px] z-[2000] pointer-events-auto">
            <div className={`${ui.panel} w-[320px] animate-in zoom-in-95 duration-200`}>
                <div className="flex items-center justify-between px-4 py-2.5 border-b border-[#0d0d0f] bg-[#0d0d0f]/60">
                    <h2 className="text-[10px] font-black uppercase tracking-[0.2em] text-[#e5c158]">CAMP #{campId}</h2>
                    <Button 
                        onClick={onClose}
                        className="text-[#2a2a35] hover:text-[#e89a42] font-black text-sm transition-colors px-1 bg-transparent border-none shadow-none min-w-0 h-auto"
                    >
                        ✕
                    </Button>
                </div>

                <div className="p-4 flex flex-col gap-3">
                    <div className="bg-[#050507] border-2 border-[#0d0d0f] p-3 rounded-sm">
                        <div className="flex justify-between items-center mb-1">
                            <span className="text-[9px] font-black text-[#2a2a35] uppercase tracking-wider">STATUS</span>
                            <span className="text-[11px] font-black text-[#f4eef5] uppercase">
                                {isOwner ? 'OWNED' : isNeutral ? 'NEUTRAL' : 'HOSTILE'}
                            </span>
                        </div>
                        
                        {isBeingCaptured && (
                            <div className="mt-2 space-y-1">
                                <div className="flex justify-between items-center text-[8px] font-black uppercase tracking-widest text-[#e89a42]">
                                    <span>CONTESTING</span>
                                    <span>{Math.round(campData.captureProgress * 100)}%</span>
                                </div>
                                <div className="w-full bg-[#0d0d0f] h-1 rounded-full overflow-hidden border border-[#1e1e24]">
                                    <div
                                        className="bg-gradient-to-r from-[#e89a42] to-amber-300 h-full transition-all duration-500"
                                        style={{ width: `${Math.min(100, campData.captureProgress * 100)}%` }}
                                    />
                                </div>
                            </div>
                        )}
                    </div>

                    {regionEntry && (
                        <div className="bg-[#050507] border-2 border-[#0d0d0f] p-3 rounded-sm">
                            <div className="flex items-center justify-between mb-1">
                                <span className="text-[9px] font-black text-[#2a2a35] uppercase tracking-wider">REGION #{regionEntry.regionId}</span>
                                <span className="w-3 h-3 rounded-sm border border-[#1e1e24]" style={{ backgroundColor: regionEntry.color }} />
                            </div>
                            <div className="flex justify-between items-center text-[9px] font-black uppercase tracking-wider">
                                <span className="text-[#f4eef5]/70">CONTROL</span>
                                <span className={regionEntry.controllingPlayerId === selfPlayerId && selfPlayerId !== null ? 'text-[#4ade80]' : 'text-[#f4eef5]'}>
                                    {regionOwnedByMe} / {regionEntry.campIds.length}
                                </span>
                            </div>
                            {regionEntry.controllingPlayerId === selfPlayerId && selfPlayerId !== null && (
                                <div className="mt-1 text-[8px] font-black uppercase tracking-wider text-[#4ade80]">
                                    BONUS ACTIVE
                                </div>
                            )}
                        </div>
                    )}

                    <div className="grid grid-cols-2 gap-2">
                        <div className="bg-[#050507] border-2 border-[#0d0d0f] p-2.5 rounded-sm flex flex-col items-center">
                            <div className="text-[8px] font-black text-[#2a2a35] uppercase tracking-wider mb-0.5">TROOPS</div>
                            <div className="text-lg font-black text-[#4ade80] leading-none">{campData.troopIds.length}</div>
                        </div>
                        <div className="bg-[#050507] border-2 border-[#0d0d0f] p-2.5 rounded-sm flex flex-col items-center">
                            <div className="text-[8px] font-black text-[#2a2a35] uppercase tracking-wider mb-0.5">DEFENSE</div>
                            <div className="text-lg font-black text-[#60a5fa] leading-none">{campData.otherIds.length}</div>
                        </div>
                    </div>

                    {isOwner && (
                        <div className="bg-[#050507] border-2 border-[#0d0d0f] p-3 rounded-sm">
                            <div className="text-[8px] font-black text-[#2a2a35] uppercase tracking-[0.2em] mb-3">MOBILIZATION</div>
                            <div className="grid grid-cols-1 gap-1.5">
                                {TROOP_TYPES.map((type, idx) => {
                                    const info = TROOP_INFO[type];
                                    const price = troopPrices[idx] ?? 0;
                                    return (
                                        <Button
                                            key={type}
                                            onClick={() => game.sendCampInteract(campId, 1, type)}
                                            className="group flex items-center justify-between p-2 bg-[#0d0d0f] border border-[#1e1e24] hover:border-[#e89a42]/50 transition-all rounded-sm shadow-none h-auto"
                                        >
                                            <div className="flex items-center gap-2">
                                                <div className="w-1 h-4 rounded-full" style={{ backgroundColor: info.color }} />
                                                <span className="text-[9px] font-black text-[#f4eef5] uppercase tracking-wider group-hover:text-[#e5c158]">{info.name}</span>
                                            </div>
                                            <span className="text-[9px] font-black text-amber-300 opacity-70 group-hover:opacity-100">{price} CR</span>
                                        </Button>
                                    );
                                })}
                            </div>
                        </div>
                    )}

                    {isOwner && otherCampIds.length > 0 && (
                        <div className="bg-[#050507] border-2 border-[#0d0d0f] p-3 rounded-sm">
                            <div className="text-[8px] font-black text-[#2a2a35] uppercase tracking-[0.2em] mb-2">LOGISTICS</div>
                            <div className="grid grid-cols-2 gap-1.5">
                                {otherCampIds.map(targetCampId => (
                                    <Button
                                        key={targetCampId}
                                        onClick={() => game.sendCampSendTroops(campId, targetCampId, 0, 0)}
                                        className="flex items-center justify-between px-2 py-1.5 bg-[#0d0d0f] border border-[#1e1e24] hover:border-[#60a5fa]/50 transition-all rounded-sm group overflow-hidden shadow-none h-auto"
                                    >
                                        <span className="text-[8px] font-black text-[#f4eef5]/60 group-hover:text-[#60a5fa]">CAMP #{targetCampId}</span>
                                        <span className="text-[8px] text-[#2a2a35] group-hover:text-[#60a5fa] font-bold">»</span>
                                    </Button>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

