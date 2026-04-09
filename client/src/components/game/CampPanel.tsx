import { useGameState } from '@/hooks/useGameState';
import { Panel } from '@/components/ui/Panel';
import { Button } from '@/components/ui/Button';
import { ui } from '@/components/ui/theme';
import { game } from '@/store/gameStore';
import { TROOP_TYPES, TROOP_INFO } from '@/network/client/messageTypes';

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

    return (
        <Panel
            title={`Camp ${campId}`}
            initialPosition={{ top: 100, left: window.innerWidth - 320 }}
            onClose={onClose}
            width="w-72"
        >
            <div className="space-y-3">
                <div className={`${ui.card} p-2 rounded`}>
                    <div className={ui.label}>Status</div>
                    <div className={`${ui.textWhite} mt-1`}>
                        {isOwner ? 'Owned by you' : isNeutral ? 'Neutral' : `Player ${campData.ownerId}`}
                    </div>
                    {isBeingCaptured && (
                        <div className="mt-2">
                            <div className="flex justify-between text-xs mb-1">
                                <span className={ui.textWhite}>Capturing</span>
                                <span className={ui.textOrange}>Player {campData.capturingPlayerId}</span>
                            </div>
                            <div className="w-full bg-gray-700 rounded-full h-2 overflow-hidden">
                                <div
                                    className="bg-orange-500 h-full transition-all duration-300"
                                    style={{ width: `${Math.min(100, campData.captureProgress * 100)}%` }}
                                />
                            </div>
                        </div>
                    )}
                </div>

                <div className={`${ui.card} p-2 rounded`}>
                    <div className={ui.label}>Units</div>
                    <div className="flex justify-between mt-1">
                        <span className={ui.textWhite}>Troops</span>
                        <span className={ui.textEmerald}>{campData.troopIds.length}</span>
                    </div>
                    <div className="flex justify-between mt-1">
                        <span className={ui.textWhite}>Structures</span>
                        <span className={ui.textCyan}>{campData.otherIds.length}</span>
                    </div>
                </div>

                {(isOwner || isNeutral) && (
                    <div className={`${ui.card} p-2 rounded`}>
                        <div className={ui.label}>Form Troop</div>
                        <div className="grid grid-cols-2 gap-1.5 mt-2">
                            {TROOP_TYPES.map((type, idx) => {
                                const info = TROOP_INFO[type];
                                const price = troopPrices[idx] ?? 0;
                                return (
                                    <Button
                                        key={type}
                                        onClick={() => game.sendCampInteract(campId, 1, type)}
                                        variant="secondary"
                                        className="flex flex-col items-start gap-0.5 px-3 py-2 rounded text-xs font-medium text-white transition-all hover:brightness-125 hover:scale-105 active:scale-95 group"
                                        style={{ backgroundColor: info.color + '22', borderLeft: `3px solid ${info.color}` }}
                                    >
                                        <div className="flex justify-between w-full items-center">
                                            <span>{info.name}</span>
                                            <span className="text-[10px] text-amber-400 font-bold group-hover:scale-110 transition-transform">{price}G</span>
                                        </div>
                                    </Button>
                                );
                            })}
                        </div>
                    </div>
                )
}

                {isOwner && otherCampIds.length > 0 && (
                    <div className={`${ui.card} p-2 rounded`}>
                        <div className={ui.label}>Send Troops</div>
                        <div className="grid grid-cols-2 gap-1.5 mt-2">
                            {otherCampIds.map(targetCampId => (
                                <Button
                                    key={targetCampId}
                                    onClick={() => game.sendCampSendTroops(campId, targetCampId, 0, 0)}
                                    variant="secondary"
                                    className="flex items-center justify-between gap-2 px-2 py-1.5 rounded text-xs font-medium text-white transition-all hover:brightness-125 hover:scale-105 active:scale-95"
                                    style={{ backgroundColor: '#ffffff11', borderLeft: `3px solid #38bdf8` }}
                                >
                                    <span>To Camp {targetCampId}</span>
                                    <span className={ui.textEmerald}>All</span>
                                </Button>
                            ))}
                        </div>
                    </div>
                )}
            </div>
        </Panel>
    );
}
