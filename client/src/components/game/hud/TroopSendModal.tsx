import { useState, useMemo } from 'react';
import { useGameState } from '@/hooks/useGameState';
import { game } from '@/store/gameStore';
import { TROOP_INFO, TROOP_TYPES, CampType } from '@/network/client/messageTypes';
import { troopAsset } from '@/components/game/uiAssets';
import { Button } from '@/components/ui/Button';
import { ui } from '@/components/ui/theme';
import { useTranslation } from 'react-i18next';

interface TroopSendModalProps {
    fromCampId: number;
    toCampId: number;
}

export function TroopSendModal({ fromCampId, toCampId }: TroopSendModalProps) {
    const { t } = useTranslation();
    const camps = useGameState(s => s.camps);
    const troops = useGameState(s => s.troops);
    const pendingTroopSend = useGameState(s => s.pendingTroopSend);

    const fromCamp = camps.get(fromCampId);
    const toCamp = camps.get(toCampId);

    const availableByType = useMemo(() => {
        const counts: Record<number, number> = {};
        if (!fromCamp) return counts;
        for (const troopId of fromCamp.troopIds) {
            const troop = troops.get(troopId);
            if (!troop) continue;
            counts[troop.troopType] = (counts[troop.troopType] ?? 0) + 1;
        }
        return counts;
    }, [fromCamp, troops]);

    const [selectedCounts, setSelectedCounts] = useState<Record<number, number>>(() => {
        const init: Record<number, number> = {};
        for (const type of TROOP_TYPES) init[type] = 0;
        return init;
    });

    const totalSelected = Object.values(selectedCounts).reduce((a, b) => a + b, 0);
    const availableTypes = TROOP_TYPES.filter(t => (availableByType[t] ?? 0) > 0);
    
    let toLabel = '';
    if (toCampId === -1) {
        toLabel = t('hud.position', {
            x: Math.round(pendingTroopSend?.x ?? 0),
            z: Math.round(pendingTroopSend?.z ?? 0),
            defaultValue: 'POSITION {{x}}, {{z}}',
        });
    } else {
        toLabel = `${toCamp?.campType === CampType.PORT ? t('hud.port', 'PORT') : t('hud.camp', 'CAMP')} #${toCampId}`;
    }

    const handleChange = (type: number, delta: number) => {
        setSelectedCounts(prev => {
            const max = availableByType[type] ?? 0;
            const next = Math.max(0, Math.min(max, (prev[type] ?? 0) + delta));
            return { ...prev, [type]: next };
        });
    };

    if (!fromCamp || (toCampId !== -1 && !toCamp)) return null;

    return (
        <div className="fixed inset-0 z-[2200] flex items-center justify-center pointer-events-none">
            <div className={`${ui.panel} pointer-events-auto w-72 flex flex-col gap-3 p-4`}>
                <div className="flex items-center justify-between pb-2 border-b border-[#1a2325]">
                    <div>
                        <div className="text-[9px] font-black uppercase tracking-[0.2em] text-[#4ade80]">{t('hud.send_troops', 'Send Troops')}</div>
                        <div className="text-[10px] font-black uppercase text-[#f4eef5]">
                            {t('hud.route', { fromCampId, toLabel, defaultValue: 'Camp #{{fromCampId}} -> {{toLabel}}' })}
                        </div>
                    </div>
                    <Button variant="simple" size="sm" onClick={() => game.cancelTroopSend()} className="px-2 min-h-0 h-6">
                        ✕
                    </Button>
                </div>

                {availableTypes.length === 0 ? (
                    <div className="text-[10px] text-[#8b9ba0] text-center py-2">{t('hud.no_troops_available', 'No troops available to send')}</div>
                ) : (
                    <div className="flex flex-col gap-1.5">
                        {availableTypes.map(type => {
                            const info = TROOP_INFO[type];
                            const max = availableByType[type] ?? 0;
                            const count = selectedCounts[type] ?? 0;
                            return (
                                <div key={type} className="flex items-center gap-2 px-2 py-1.5 bg-[#1a2325] rounded-sm border border-[#263335]">
                                    <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-sm" style={{ backgroundColor: `${info.color}22` }}>
                                        <img src={troopAsset(type)} alt={info.name} className="h-5 w-5 object-contain drop-shadow-[0_1px_2px_rgba(0,0,0,0.6)]" />
                                    </div>
                                    <span className="text-[10px] font-black uppercase tracking-wider text-[#f4eef5] flex-1 min-w-0 truncate">{info.name}</span>
                                    <span className="text-[9px] text-[#8b9ba0] shrink-0">/{max}</span>
                                    <div className="flex items-center gap-1 shrink-0">
                                        <Button
                                            variant="simple"
                                            onClick={() => handleChange(type, -1)}
                                            disabled={count === 0}
                                            className="w-5 h-5 flex items-center justify-center text-[11px] font-black rounded-sm bg-[#263335] border border-[#1a2325] text-[#f4eef5] disabled:opacity-30 hover:border-[#4ade80]/40 transition-colors"
                                        >
                                            −
                                        </Button>
                                        <span className="w-5 text-center text-[11px] font-black text-[#f4eef5]">{count}</span>
                                        <Button
                                            variant="simple"
                                            onClick={() => handleChange(type, 1)}
                                            disabled={count >= max}
                                            className="w-5 h-5 flex items-center justify-center text-[11px] font-black rounded-sm bg-[#263335] border border-[#1a2325] text-[#f4eef5] disabled:opacity-30 hover:border-[#4ade80]/40 transition-colors"
                                        >
                                            +
                                        </Button>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}

                <div className="flex gap-2 pt-1">
                    <Button variant="simple" size="sm" className="flex-1" onClick={() => game.cancelTroopSend()}>
                        {t('common.cancel', 'Cancel')}
                    </Button>
                    <Button
                        variant="gold"
                        size="sm"
                        className="flex-1"
                        onClick={() => game.confirmTroopSend(fromCampId, toCampId, selectedCounts, pendingTroopSend?.x, pendingTroopSend?.z)}
                        disabled={totalSelected === 0}
                    >
                        {t('hud.send', 'Send')} {totalSelected > 0 ? `(${totalSelected})` : ''}
                    </Button>
                </div>
            </div>
        </div>
    );
}
