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
    let regionOwnedByMe = 0;
    if (regionEntry) {
        for (const cid of regionEntry.campIds) {
            const c = allCamps.get(cid);
            if (c && c.ownerId === selfPlayerId) regionOwnedByMe++;
        }
    }

    return (
        <div className="fixed inset-0 flex items-center justify-center bg-black/40 backdrop-blur-[1px] z-[2000] pointer-events-auto p-3 sm:p-4">
            <div
                className={`${ui.panel} w-full flex flex-col max-h-[calc(100vh-1.5rem)] overflow-hidden animate-in zoom-in-95 duration-200`}
                style={{ width: 'min(20rem, 100%)' }}
            >
                <div className={`flex items-center justify-between px-3 py-2 ${ui.panelHeader}`}>
                    <h2 className={ui.label}>CAMP #{campId}</h2>
                    <Button variant="simple" size="sm" onClick={onClose} className="px-2 min-h-0 h-6">
                        ✕
                    </Button>
                </div>

                <div className="p-3 sm:p-4 flex flex-col gap-3 overflow-y-auto">
                    <div className={`${ui.card} p-3`}>
                        <div className="flex justify-between items-center">
                            <span className={ui.label}>STATUS</span>
                            <span className="text-xs font-bold uppercase tracking-wider text-[#f4eef5]">
                                {isOwner ? 'OWNED' : isNeutral ? 'NEUTRAL' : 'HOSTILE'}
                            </span>
                        </div>

                        {isBeingCaptured && (
                            <div className="mt-2 space-y-1">
                                <div className="flex justify-between items-center text-[10px] font-bold uppercase tracking-widest text-[#F5D76E]">
                                    <span>CONTESTING</span>
                                    <span>{Math.round(campData.captureProgress * 100)}%</span>
                                </div>
                                <div className={ui.progressBase}>
                                    <div
                                        className={`${ui.progressFill} bg-[#F5D76E]`}
                                        style={{ width: `${Math.min(100, campData.captureProgress * 100)}%` }}
                                    />
                                </div>
                            </div>
                        )}
                    </div>

                    {regionEntry && (
                        <div className={`${ui.card} p-3`}>
                            <div className="flex items-center justify-between mb-1">
                                <span className={ui.label}>REGION #{regionEntry.regionId}</span>
                                <span className="w-3 h-3 rounded-sm border border-[#1a2325]" style={{ backgroundColor: regionEntry.color }} />
                            </div>
                            <div className="flex justify-between items-center text-[10px] font-bold uppercase tracking-wider">
                                <span className="text-[#8b9ba0]">CONTROL</span>
                                <span className={regionEntry.controllingPlayerId === selfPlayerId && selfPlayerId !== null ? 'text-[#4ade80]' : 'text-[#f4eef5]'}>
                                    {regionOwnedByMe} / {regionEntry.campIds.length}
                                </span>
                            </div>
                            {regionEntry.controllingPlayerId === selfPlayerId && selfPlayerId !== null && (
                                <div className="mt-1 text-[10px] font-bold uppercase tracking-wider text-[#4ade80]">
                                    BONUS ACTIVE
                                </div>
                            )}
                        </div>
                    )}

                    <div className="grid grid-cols-2 gap-2">
                        <div className={`${ui.card} p-2.5 flex flex-col items-center`}>
                            <div className={`${ui.label} mb-0.5`}>TROOPS</div>
                            <div className="text-lg font-bold text-[#4ade80] leading-none">{campData.troopIds.length}</div>
                        </div>
                        <div className={`${ui.card} p-2.5 flex flex-col items-center`}>
                            <div className={`${ui.label} mb-0.5`}>DEFENSE</div>
                            <div className="text-lg font-bold text-[#60a5fa] leading-none">{campData.otherIds.length}</div>
                        </div>
                    </div>

                    {isOwner && (
                        <div className={`${ui.card} p-3`}>
                            <div className={`${ui.label} mb-2`}>MOBILIZATION</div>
                            <div className="flex flex-col gap-1.5">
                                {TROOP_TYPES.map((type, idx) => {
                                    const info = TROOP_INFO[type];
                                    const price = troopPrices[idx] ?? 0;
                                    return (
                                        <Button
                                            key={type}
                                            variant="simple"
                                            size="sm"
                                            onClick={() => game.sendCampInteract(campId, 1, type)}
                                            className="w-full justify-between"
                                        >
                                            <span className="flex items-center gap-2">
                                                <span className="w-1 h-3 rounded-full" style={{ backgroundColor: info.color }} />
                                                <span>{info.name}</span>
                                            </span>
                                            <span className="text-[#F5D76E]">{price} CR</span>
                                        </Button>
                                    );
                                })}
                            </div>
                        </div>
                    )}

                    {isOwner && otherCampIds.length > 0 && (
                        <div className={`${ui.card} p-3`}>
                            <div className={`${ui.label} mb-2`}>LOGISTICS</div>
                            <div className="grid grid-cols-2 gap-1.5">
                                {otherCampIds.map(targetCampId => (
                                    <Button
                                        key={targetCampId}
                                        variant="simple"
                                        size="sm"
                                        onClick={() => game.sendCampSendTroops(campId, targetCampId, 0, 0)}
                                        className="justify-between"
                                    >
                                        <span>#{targetCampId}</span>
                                        <span>»</span>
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
