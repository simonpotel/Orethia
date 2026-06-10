import { useGameState } from '@/hooks/useGameState';
import { game } from '@/store/gameStore';
import { ChatWindow } from './ChatWindow';
import { StatusWidget } from './StatusWidget';
import { ActionHotbar, SkillHotbar } from './ActionHotbar';
import { TutorialOverlay } from './TutorialOverlay';
import { TroopSendModal } from './TroopSendModal';
import { Minimap } from './Minimap';
import { BOAT_INFO } from '@/network/client/messageTypes';
import { Button } from '@/components/ui/Button';
import { ui } from '@/components/ui/theme';
import { useTranslation } from 'react-i18next';

export function GameHUD() {
    const { t } = useTranslation();
    const pendingShipLaunch = useGameState(s => s.pendingShipLaunch);
    const pendingShipAttack = useGameState(s => s.pendingShipAttack);
    const pendingTroopSend = useGameState(s => s.pendingTroopSend);
    const captureStatusMessage = useGameState(s => s.captureStatusMessage);
    const captureStatusProgress = useGameState(s => s.captureStatusProgress);

    return (
        <>
            <div className="fixed inset-0 pointer-events-none z-40">
                <div className="absolute left-0 top-0">
                    <StatusWidget />
                </div>
                <div className="absolute bottom-[4rem] left-2 right-28 flex justify-center sm:bottom-4 sm:left-1/2 sm:right-auto sm:block sm:translate-x-[-50%]">
                    <ActionHotbar />
                </div>
                <div className="absolute bottom-0 right-0">
                    <SkillHotbar />
                </div>
                <div className="absolute right-3 top-3 sm:right-4 sm:top-4">
                    <Minimap />
                </div>
            </div>

            <ChatWindow />
            <button
                type="button"
                onClick={() => window.dispatchEvent(new CustomEvent('orethia-open-settings'))}
                aria-label={t('hud.settings', 'Settings')}
                className="fixed bottom-3 left-16 z-[1000] h-9 w-9 flex items-center justify-center rounded-md border border-[#314245] bg-[#0d1417]/85 text-[#8b9ba0] text-base leading-none pointer-events-auto transition-colors hover:text-[#F5D76E] hover:border-[#F5D76E]/50 sm:bottom-4 sm:left-[4.5rem]"
            >
                ⚙
            </button>
            <TutorialOverlay />

            {captureStatusMessage && (
                <div className="fixed top-20 left-1/2 -translate-x-1/2 z-[2100] pointer-events-none">
                    <div className={`${ui.panel} px-4 py-3 text-center`}>
                        <div className="text-[9px] font-black uppercase tracking-[0.2em] text-[#F5D76E]">
                            Capture
                        </div>
                        <div className="text-[11px] font-black uppercase text-[#f4eef5]">
                            {captureStatusMessage}
                        </div>
                        <div className="mt-2 h-2 w-64 max-w-[70vw] overflow-hidden rounded-sm border border-[#3a352a] bg-[#0d1417]">
                            <div
                                className="h-full bg-[#F5D76E] transition-[width] duration-100"
                                style={{ width: `${Math.round(captureStatusProgress * 100)}%` }}
                            />
                        </div>
                    </div>
                </div>
            )}

            {pendingShipLaunch && (
                <div className="fixed top-4 left-1/2 -translate-x-1/2 z-[2100] pointer-events-auto">
                    <div className={`${ui.panel} px-4 py-3 flex items-center gap-3`}>
                        <div>
                            <div className="text-[9px] font-black uppercase tracking-[0.2em] text-[#60a5fa]">{t('hud.choose_destination_port', 'Choose destination port')}</div>
                            <div className="text-[11px] font-black uppercase text-[#f4eef5]">
                                {t('hud.ship_from_port', {
                                    ship: BOAT_INFO[pendingShipLaunch.boatType]?.name ?? t('hud.ship', 'Ship'),
                                    portId: pendingShipLaunch.fromPortId,
                                    crew: pendingShipLaunch.troopIds.length,
                                    defaultValue: '{{ship}} from PORT #{{portId}} / CREW {{crew}}',
                                })}
                            </div>
                        </div>
                        <Button
                            onClick={() => game.cancelShipDestinationSelection()}
                            className="px-2 py-1 bg-[#0d0d0f] border border-[#1e1e24] text-[9px] font-black uppercase tracking-wider shadow-none h-auto"
                        >
                            {t('common.cancel', 'Cancel')}
                        </Button>
                    </div>
                </div>
            )}

            {pendingTroopSend && pendingTroopSend.toCampId === null && (
                <div className="fixed top-4 left-1/2 -translate-x-1/2 z-[2100] pointer-events-auto">
                    <div className={`${ui.panel} px-4 py-3 flex items-center gap-3`}>
                        <div>
                            <div className="text-[9px] font-black uppercase tracking-[0.2em] text-[#4ade80]">
                                {t('hud.choose_destination_camp', 'Choose destination camp')}
                            </div>
                            <div className="text-[11px] font-black uppercase text-[#f4eef5]">
                                {t('hud.sending_troops_from', { campId: pendingTroopSend.fromCampId, defaultValue: 'Sending troops from Camp #{{campId}}' })}
                            </div>
                        </div>
                        <Button
                            onClick={() => game.cancelTroopSend()}
                            className="px-2 py-1 bg-[#0d0d0f] border border-[#1e1e24] text-[9px] font-black uppercase tracking-wider shadow-none h-auto"
                        >
                            {t('common.cancel', 'Cancel')}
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
                                {t('hud.choose_source_camp', 'Choose source camp')}
                            </div>
                            <div className="text-[11px] font-black uppercase text-[#f4eef5]">
                                {t('hud.send_troops_to', { campId: game.state.pendingTroopSendReverse.toCampId, defaultValue: 'Send troops to Camp #{{campId}}' })}
                            </div>
                        </div>
                        <Button
                            onClick={() => game.cancelTroopSend()}
                            className="px-2 py-1 bg-[#0d0d0f] border border-[#1e1e24] text-[9px] font-black uppercase tracking-wider shadow-none h-auto"
                        >
                            {t('common.cancel', 'Cancel')}
                        </Button>
                    </div>
                </div>
            )}

            {pendingShipAttack && (
                <div className="fixed top-4 left-1/2 -translate-x-1/2 z-[2100] pointer-events-auto">
                    <div className={`${ui.panel} px-4 py-3 flex items-center gap-3`}>
                        <div>
                            <div className="text-[9px] font-black uppercase tracking-[0.2em] text-[#e11d48]">{t('hud.choose_water_destination', 'Choose water destination')}</div>
                            <div className="text-[11px] font-black uppercase text-[#f4eef5]">
                                {t('hud.ship_number', { id: pendingShipAttack.shipId, defaultValue: 'Ship #{{id}}' })}
                            </div>
                        </div>
                        <Button
                            onClick={() => game.cancelShipAttack()}
                            className="px-2 py-1 bg-[#0d0d0f] border border-[#1e1e24] text-[9px] font-black uppercase tracking-wider shadow-none h-auto"
                        >
                            {t('common.cancel', 'Cancel')}
                        </Button>
                    </div>
                </div>
            )}
        </>
    );
}
