import { useGameState } from '@/hooks/useGameState';
import { useTranslation } from 'react-i18next';
import { game } from '@/store/gameStore';
import { TROOP_INFO } from '@/network/client/messageTypes';
import { Button } from '@/components/ui/Button';
import { ui } from '@/components/ui/theme';

export function TroopSelectionBar() {
    const { t } = useTranslation();
    const selectedTroopIds = useGameState(s => s.selectedTroopIds);
    const troops = useGameState(s => s.troops);
    const troopGroups = useGameState(s => s.troopGroups);

    if (selectedTroopIds.size === 0) return null;

    const selectedTroops = Array.from(selectedTroopIds)
        .map(id => troops.get(id))
        .filter(Boolean) as NonNullable<ReturnType<typeof troops.get>>[];

    if (selectedTroops.length === 0) return null;

    // regroupe par type pour l'affichage compact
    const byType: Record<number, { count: number; totalHp: number; maxHp: number }> = {};
    for (const t of selectedTroops) {
        const e = byType[t.troopType] ?? { count: 0, totalHp: 0, maxHp: 0 };
        e.count++;
        e.totalHp += t.hp;
        e.maxHp += t.maxHp;
        byType[t.troopType] = e;
    }

    // groupe assigné affiché
    const assignedGroups = Object.entries(troopGroups)
        .filter(([, ids]) => ids.some(id => selectedTroopIds.has(id)))
        .map(([num]) => Number(num));

    return (
        <div className="fixed bottom-20 left-1/2 -translate-x-1/2 z-[900] pointer-events-none">
            <div className={`${ui.panel} px-3 py-2 flex items-center gap-3 pointer-events-none`}>
                {/* Count badge */}
                <div className="flex flex-col items-center min-w-[2rem]">
                    <span className="text-[18px] font-black text-[#22c55e] leading-none tabular-nums">
                        {selectedTroops.length}
                    </span>
                    <span className="text-[7px] font-bold uppercase tracking-widest text-[#8b9ba0]">{t('hud.selected_short', 'SEL')}</span>
                </div>

                <div className="w-px h-8 bg-[#1e1e24]" />

                {/* Composition par type */}
                <div className="flex items-center gap-2 flex-wrap max-w-[380px]">
                    {Object.entries(byType).map(([typeStr, data]) => {
                        const type = Number(typeStr);
                        const info = TROOP_INFO[type];
                        const hpPct = data.maxHp > 0 ? data.totalHp / data.maxHp : 0;
                        const hpColor = hpPct > 0.6 ? '#22c55e' : hpPct > 0.3 ? '#f59e0b' : '#e11d48';
                        return (
                            <div key={type} className="flex flex-col items-center gap-0.5">
                                <div className="flex items-center gap-1">
                                    <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: info?.color ?? '#fff' }} />
                                    <span className="text-[9px] font-bold text-[#f4eef5]">{data.count}×{info?.name ?? type}</span>
                                </div>
                                {/* barre HP */}
                                <div className="w-full h-1 bg-[#0d0d0f] rounded-full overflow-hidden">
                                    <div className="h-full rounded-full transition-all" style={{ width: `${hpPct * 100}%`, backgroundColor: hpColor }} />
                                </div>
                            </div>
                        );
                    })}
                </div>

                {/* Groupes assignés */}
                {assignedGroups.length > 0 && (
                    <>
                        <div className="w-px h-8 bg-[#1e1e24]" />
                        <div className="flex gap-1">
                            {assignedGroups.map(n => (
                                <span
                                    key={n}
                                    className="w-5 h-5 rounded bg-[#1e1e24] text-[9px] font-black text-[#60a5fa] flex items-center justify-center"
                                >
                                    {n}
                                </span>
                            ))}
                        </div>
                    </>
                )}

                <div className="w-px h-8 bg-[#1e1e24]" />

                <div className="hidden min-w-[8rem] text-[8px] font-black uppercase tracking-[0.14em] text-[#8b9ba0] sm:block">
                    {t('hud.selection_move_hint')}
                </div>

                <div className="w-px hidden h-8 bg-[#1e1e24] sm:block" />

                {/* Commandes rapides */}
                <div className="flex gap-1.5">
                    <Button
                        variant="simple"
                        onClick={() => game.stopSelectedTroops()}
                        className="pointer-events-auto px-2 py-1 bg-[#0d0d0f] border border-[#1e1e24] hover:border-[#e11d48]/60 text-[8px] font-black uppercase tracking-widest text-[#8b9ba0] hover:text-[#e11d48] transition-colors rounded-sm"
                        title={t('hud.stop_shortcut', 'Stop [S]')}
                    >
                        {t('hud.stop', 'STOP')}
                    </Button>
                    <Button
                        variant="simple"
                        onClick={() => game.clearTroopSelection()}
                        className="pointer-events-auto px-2 py-1 bg-[#0d0d0f] border border-[#1e1e24] hover:border-[#8b9ba0]/60 text-[8px] font-black uppercase tracking-widest text-[#8b9ba0] hover:text-[#f4eef5] transition-colors rounded-sm"
                        title={t('hud.deselect_shortcut', 'Deselect [Esc]')}
                    >
                        ✕
                    </Button>
                </div>
            </div>
        </div>
    );
}
