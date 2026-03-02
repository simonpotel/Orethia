import { Panel } from '@/components/ui/Panel';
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
    };
    selfPlayerId: number | null;
    onClose: () => void;
}

export function CampPanel({ campId, campData, selfPlayerId, onClose }: CampPanelProps) {
    const isOwner = campData.ownerId === selfPlayerId;
    const isNeutral = campData.ownerId === 0;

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
                            {TROOP_TYPES.map(type => {
                                const info = TROOP_INFO[type];
                                return (
                                    <button
                                        key={type}
                                        onClick={() => game.sendCampInteract(campId, 1, type)}
                                        className="flex items-center gap-1.5 px-2 py-1.5 rounded text-xs font-medium text-white transition-all hover:brightness-125 hover:scale-105 active:scale-95"
                                        style={{ backgroundColor: info.color + '33', borderLeft: `3px solid ${info.color}` }}
                                    >

                                        {info.name}
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                )}
            </div>
        </Panel>
    );
}
