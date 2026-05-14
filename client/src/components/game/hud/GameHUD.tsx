import { useGameState } from '@/hooks/useGameState';
import { game } from '@/store/gameStore';
import { ChatWindow } from './ChatWindow';
import { StatusWidget } from './StatusWidget';
import { ActionHotbar } from './ActionHotbar';
import { TroopSendModal } from './TroopSendModal';
import { BOAT_INFO } from '@/network/client/messageTypes';
import { Button } from '@/components/ui/Button';
import { ui } from '@/components/ui/theme';

export function GameHUD() {
    const pendingShipLaunch = useGameState(s => s.pendingShipLaunch);
    const pendingShipAttack = useGameState(s => s.pendingShipAttack);
    const pendingTroopSend = useGameState(s => s.pendingTroopSend);

    return (
        <>
            <div className="fixed inset-0 pointer-events-none z-40 p-3 sm:p-4">
                <div className="flex h-full flex-col justify-between gap-4">
                    <StatusWidget />

                    <div className="flex justify-center">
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
                                {BOAT_INFO[pendingShipLaunch.boatType]?.name ?? 'Ship'} from PORT #{pendingShipLaunch.fromPortId} / CREW {pendingShipLaunch.troopIds.length}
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

            {pendingTroopSend && pendingTroopSend.toCampId === null && (
                <div className="fixed top-4 left-1/2 -translate-x-1/2 z-[2100] pointer-events-auto">
                    <div className={`${ui.panel} px-4 py-3 flex items-center gap-3`}>
                        <div>
                            <div className="text-[9px] font-black uppercase tracking-[0.2em] text-[#4ade80]">
                                Choose destination camp
                            </div>
                            <div className="text-[11px] font-black uppercase text-[#f4eef5]">
                                Sending troops from Camp #{pendingTroopSend.fromCampId}
                            </div>
                        </div>
                        <Button
                            onClick={() => game.cancelTroopSend()}
                            className="px-2 py-1 bg-[#0d0d0f] border border-[#1e1e24] text-[9px] font-black uppercase tracking-wider shadow-none h-auto"
                        >
                            Cancel
                        </Button>
                    </div>
                </div>
            )}

            {pendingTroopSend?.toCampId != null && (
                <TroopSendModal fromCampId={pendingTroopSend.fromCampId} toCampId={pendingTroopSend.toCampId} />
            )}

            {game.state.pendingTroopSendReverse && (
                <div className="fixed top-4 left-1/2 -translate-x-1/2 z-[2100] pointer-events-auto">
                    <div className={`${ui.panel} px-4 py-3 flex items-center gap-3`}>
                        <div>
                            <div className="text-[9px] font-black uppercase tracking-[0.2em] text-[#f59e0b]">
                                Choose source camp
                            </div>
                            <div className="text-[11px] font-black uppercase text-[#f4eef5]">
                                Send troops to Camp #{game.state.pendingTroopSendReverse.toCampId}
                            </div>
                        </div>
                        <Button
                            onClick={() => game.cancelTroopSend()}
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
                            <div className="text-[9px] font-black uppercase tracking-[0.2em] text-[#e11d48]">Choose water destination</div>
                            <div className="text-[11px] font-black uppercase text-[#f4eef5]">
                                Ship #{pendingShipAttack.shipId}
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
        </>
    );
}
