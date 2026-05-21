import { useGameState } from '@/hooks/useGameState';
import { useTranslation } from 'react-i18next';
import { ui } from '@/components/ui/theme';
import { game } from '@/store/gameStore';
import { BOAT_INFO, BOAT_TYPES, BoatType, CampType, TROOP_TYPES, TROOP_INFO } from '@/network/client/messageTypes';
import { Button } from '@/components/ui/Button';
import type { CampState } from '@/store/stateTypes';

interface CampPanelProps {
    campId: number;
    campData: CampState;
    allCamps: Map<number, CampState>;
    selfPlayerId: number | null;
    onClose: () => void;
}

export function CampPanel({ campId, campData, allCamps, selfPlayerId, onClose }: CampPanelProps) {
    const { t } = useTranslation();
    const isOwner = campData.ownerId === selfPlayerId;
    const isNeutral = campData.ownerId === 0;
    const isBeingCaptured = campData.captureProgress > 0;
    const troopPrices = useGameState(s => s.gameConfig?.troopPrices || []);
    const isPort = campData.campType === CampType.PORT;
    const regions = useGameState(s => s.regions);
    const troops = useGameState(s => s.troops);
    const selectedTroopIds = useGameState(s => s.selectedTroopIds);
    const selectedPortTroopCount = isPort
        ? Array.from(selectedTroopIds).filter((troopId) => {
            const troop = troops.get(troopId);
            const entity = game.state.entities.get(troopId);
            const isAttachedToPort = troop?.campId === campId && campData.troopIds.includes(troopId);
            if (isAttachedToPort) return true;
            if (!troop || !entity || troop.campId !== -1) return false;
            const dx = entity.x - campData.x;
            const dz = entity.z - campData.z;
            return dx * dx + dz * dz <= 18 * 18;
        }).length
        : 0;
    const availablePortTroopCount = isPort
        ? game.selectedTroopsOnCamp(campId).length
        : 0;
    const shipCrewCount = selectedPortTroopCount > 0 ? selectedPortTroopCount : availablePortTroopCount;
    const canLaunchShip = isOwner && isPort && shipCrewCount > 0;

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
        <div className="fixed inset-x-3 bottom-3 z-[1200] flex justify-center pointer-events-none sm:inset-x-auto sm:right-4 sm:top-24 sm:bottom-4 sm:justify-end">
            <div
                className={`${ui.panel} pointer-events-auto w-full flex flex-col overflow-hidden animate-in slide-in-from-right-4 duration-200`}
                style={{ width: 'min(24rem, 100%)', maxHeight: 'min(calc(100vh - 7rem), 44rem)' }}
            >
                <div className={`flex items-center justify-between px-3 py-2 ${ui.panelHeader}`}>
                    <h2 className={ui.label}>{isPort ? t('hud.port') : t('hud.camp')} #{campId}</h2>
                    <Button variant="simple" size="sm" onClick={onClose} className="px-2 min-h-0 h-6">
                        ✕
                    </Button>
                </div>

                <div className="p-3 sm:p-4 flex flex-col gap-3 overflow-y-auto">
                    <div className={`${ui.card} p-3`}>
                        <div className="flex justify-between items-center">
                            <span className={ui.label}>{t('hud.status')}</span>
                            <span className="text-xs font-bold uppercase tracking-wider text-[#f4eef5]">
                                {isOwner ? t('hud.owned') : isNeutral ? t('hud.neutral') : t('hud.hostile')}
                            </span>
                        </div>

                        {isBeingCaptured && (
                            <div className="mt-2 space-y-1">
                                <div className="flex justify-between items-center text-[10px] font-bold uppercase tracking-widest text-[#F5D76E]">
                                    <span>{t('hud.contesting')}</span>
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
                                <span className={ui.label}>{t('hud.region_number', { id: regionEntry.regionId })}</span>
                                <span className="w-3 h-3 rounded-sm border border-[#1a2325]" style={{ backgroundColor: regionEntry.color }} />
                            </div>
                            <div className="flex justify-between items-center text-[10px] font-bold uppercase tracking-wider">
                                <span className="text-[#8b9ba0]">{t('hud.control')}</span>
                                <span className={regionEntry.controllingPlayerId === selfPlayerId && selfPlayerId !== null ? 'text-[#4ade80]' : 'text-[#f4eef5]'}>
                                    {regionOwnedByMe} / {regionEntry.campIds.length}
                                </span>
                            </div>
                            {regionEntry.controllingPlayerId === selfPlayerId && selfPlayerId !== null && (
                                <div className="mt-1 text-[10px] font-bold uppercase tracking-wider text-[#4ade80]">
                                    {t('hud.bonus_active')}
                                </div>
                            )}
                        </div>
                    )}

                    <div className="grid grid-cols-2 gap-2">
                        <div className={`${ui.card} p-2.5 flex flex-col items-center`}>
                            <div className={`${ui.label} mb-0.5`}>{t('hud.troops')}</div>
                            <div className="text-lg font-bold text-[#4ade80] leading-none">{campData.troopIds.length}</div>
                        </div>
                        <div className={`${ui.card} p-2.5 flex flex-col items-center`}>
                            <div className={`${ui.label} mb-0.5`}>{t('hud.defense')}</div>
                            <div className="text-lg font-bold text-[#60a5fa] leading-none">{campData.otherIds.length}</div>
                        </div>
                    </div>

                    {isOwner && !isPort && (
                        <div className={`${ui.card} p-3`}>
                            <div className={`${ui.label} mb-2`}>{t('hud.mobilization')}</div>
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

                    {isOwner && isPort && (
                        <div className="bg-[#050507] border-2 border-[#0d0d0f] p-3 rounded-sm">
                            <div className="text-[8px] font-black text-[#2a2a35] uppercase tracking-[0.2em] mb-3">{t('hud.shipyard')}</div>
                            <div className="grid grid-cols-1 gap-1.5">
                                {BOAT_TYPES.map((type) => {
                                    const info = BOAT_INFO[type];
                                    return (
                                        <Button
                                            key={type}
                                            disabled={!canLaunchShip}
                                            onClick={() => {
                                                if (!canLaunchShip) return;
                                                if (type === BoatType.TRANSPORT) {
                                                    game.startShipDestinationSelection(campId, type);
                                                } else {
                                                    game.launchShipFromPort(campId, type);
                                                    onClose(); // Optional: close the panel when buying a combat ship
                                                }
                                            }}
                                            className="group flex items-center justify-between p-2 bg-[#0d0d0f] border border-[#1e1e24] hover:border-[#60a5fa]/50 transition-all rounded-sm shadow-none h-auto"
                                        >
                                            <div className="flex items-center gap-2 min-w-0">
                                                <div className="w-1 h-4 rounded-full shrink-0" style={{ backgroundColor: info.color }} />
                                                <span className="text-[9px] font-black text-[#f4eef5] uppercase tracking-wider group-hover:text-[#93c5fd] truncate">{info.name}</span>
                                            </div>
                                            <span className="text-[8px] font-black text-[#60a5fa] opacity-70 group-hover:opacity-100 truncate max-w-[110px]">{info.model}</span>
                                        </Button>
                                    );
                                })}
                            </div>
                        </div>
                    )}

                    {isOwner && campData.troopIds.length > 0 && (
                        <div className={`${ui.card} p-3`}>
                            <div className={`${ui.label} mb-2`}>{t('hud.logistics')}</div>
                            <Button
                                variant="gold"
                                size="sm"
                                className="w-full"
                                onClick={() => { game.startTroopSendSelection(campId); onClose(); }}
                            >
                                {t('hud.send_troops')}
                            </Button>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
