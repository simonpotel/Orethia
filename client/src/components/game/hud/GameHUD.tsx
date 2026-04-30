import { useGameState } from '@/hooks/useGameState';
import { game } from '@/store/gameStore';
import { ChatWindow } from './ChatWindow';
import { StatusWidget } from './StatusWidget';
import { ActionHotbar } from './ActionHotbar';
import { CampPanel } from './CampPanel';
import { BOAT_INFO } from '@/network/client/messageTypes';
import { Button } from '@/components/ui/Button';
import { ui } from '@/components/ui/theme';

export function GameHUD() {
    const selectedCampId = useGameState(s => s.selectedCampId);
    const camps = useGameState(s => s.camps);
    const selfPlayerId = useGameState(s => s.multiplayer.selfPlayerId);
    const pendingShipLaunch = useGameState(s => s.pendingShipLaunch);
    const pendingShipAttack = useGameState(s => s.pendingShipAttack);

    return (
        <>
            <div className="fixed inset-0 pointer-events-none z-40 flex flex-col justify-between p-4">
                <div className="flex justify-start items-start">
                </div>

                <div className="flex justify-between items-end w-full">
                    <StatusWidget />
                    
                    <div className="absolute left-1/2 -translate-x-1/2 bottom-4">
                        <ActionHotbar />
                    </div>
                </div>
            </div>
            
            <ChatWindow />

            {pendingShipLaunch && (
                <div className="fixed top-4 left-1/2 -translate-x-1/2 z-[2100] pointer-events-auto">
                    <div className={`${ui.panel} px-4 py-3 flex items-center gap-3`}>
                        <div>
                            <div className="text-[9px] font-black uppercase tracking-[0.2em] text-[#60a5fa]">Choose destination port</div>
                            <div className="text-[11px] font-black uppercase text-[#f4eef5]">
                                {BOAT_INFO[pendingShipLaunch.boatType]?.name ?? 'Ship'} from PORT #{pendingShipLaunch.fromPortId}
                            </div>
                        </div>
                        <Button
                            onClick={() => game.cancelShipDestinationSelection()}
                            className="px-2 py-1 bg-[#0d0d0f] border border-[#1e1e24] text-[9px] font-black uppercase tracking-wider shadow-none h-auto"
                        >
                            Cancel
                        </Button>
                    </div>
                </div>
            )}

            {pendingShipAttack && (
                <div className="fixed top-4 left-1/2 -translate-x-1/2 z-[2100] pointer-events-auto">
                    <div className={`${ui.panel} px-4 py-3 flex items-center gap-3`}>
                        <div>
                            <div className="text-[9px] font-black uppercase tracking-[0.2em] text-[#e11d48]">Choose target port to bombard</div>
                            <div className="text-[11px] font-black uppercase text-[#f4eef5]">
                                Frigate #{pendingShipAttack.shipId}
                            </div>
                        </div>
                        <Button
                            onClick={() => game.cancelShipAttack()}
                            className="px-2 py-1 bg-[#0d0d0f] border border-[#1e1e24] text-[9px] font-black uppercase tracking-wider shadow-none h-auto"
                        >
                            Cancel
                        </Button>
                    </div>
                </div>
            )}

            {selectedCampId !== null && camps.has(selectedCampId) && (
                <CampPanel
                    campId={selectedCampId}
                    campData={camps.get(selectedCampId)!}
                    allCamps={camps}
                    selfPlayerId={selfPlayerId}
                    onClose={() => game.selectCamp(null)}
                />
            )}
        </>
    );
}


