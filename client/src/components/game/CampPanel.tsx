import { Panel } from '@/components/ui/Panel';
import { Button } from '@/components/ui/Button';
import { ui } from '@/components/ui/theme';
import { game } from '@/store/gameStore';

interface CampPanelProps {
    campId: number;
    campData: {
        x: number;
        y: number;
        z: number;
        adventurerIds: number[];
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
            width="w-64"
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
                        <span className={ui.textWhite}>Adventurers</span>
                        <span className={ui.textEmerald}>{campData.adventurerIds.length}</span>
                    </div>
                    <div className="flex justify-between mt-1">
                        <span className={ui.textWhite}>Structures</span>
                        <span className={ui.textCyan}>{campData.otherIds.length}</span>
                    </div>
                </div>

                {(isOwner || isNeutral) && (
                    <Button
                        onClick={() => game.sendCampInteract(campId, 1)}
                        className="w-full"
                        variant="primary"
                    >
                        Form Troop
                    </Button>
                )}
            </div>
        </Panel>
    );
}
