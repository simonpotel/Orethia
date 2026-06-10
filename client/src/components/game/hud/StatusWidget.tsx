import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useGameState } from '@/hooks/useGameState';
import { ui } from '@/components/ui/theme';
import { CampType, TROOP_TYPES } from '@/network/client/messageTypes';
import { troopAsset } from '@/components/game/uiAssets';
import { Button } from '@/components/ui/Button';
import { getPlayerColor } from '@/components/game/playerColors';

type ScoreboardRow = {
    id: number;
    pseudo: string;
    isAI: boolean;
    camps: number;
    ports: number;
    regions: number;
    gold: number;
    troopsTotal: number;
    troopsByType: Record<number, number>;
};

function formatCycle(seconds: number) {
    if (seconds <= 0) return '--';
    if (seconds < 10) return `${seconds.toFixed(1)}s`;
    return `${Math.round(seconds)}s`;
}

function compactGold(value: number) {
    if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`;
    if (value >= 1000) return `${(value / 1000).toFixed(1)}k`;
    return `${value}`;
}

function uiIcon(baseName: string) {
    return `/ui/${baseName}.webp`;
}

export function StatusWidget() {
    const { t } = useTranslation();
    const [isCollapsed, setIsCollapsed] = useState(false);
    const selfPlayerId = useGameState((s) => s.multiplayer.selfPlayerId);
    const lobbyPlayers = useGameState((s) => s.multiplayer.players);
    const maxPlayers = useGameState((s) => s.multiplayer.maxPlayers);
    const camps = useGameState((s) => s.camps);
    const regions = useGameState((s) => s.regions);
    const players = useGameState((s) => s.players);
    const troops = useGameState((s) => s.troops);
    const eliminatedPlayers = useGameState((s) => s.eliminatedPlayers);
    const gameConfig = useGameState((s) => s.gameConfig);
    const nextIncomeIn = useGameState((s) => s.nextIncomeIn);

    const scoreboard = useMemo<ScoreboardRow[]>(() => {
        const ids = new Set<number>();
        const campsByPlayer = new Map<number, number>();
        const portsByPlayer = new Map<number, number>();
        const regionsByPlayer = new Map<number, number>();

        lobbyPlayers.forEach((player) => ids.add(player.id));
        players.forEach((_, playerId) => ids.add(playerId));

        camps.forEach((camp) => {
            if (camp.ownerId <= 0) return;
            ids.add(camp.ownerId);
            campsByPlayer.set(camp.ownerId, (campsByPlayer.get(camp.ownerId) ?? 0) + 1);
            if (camp.campType === CampType.PORT) {
                portsByPlayer.set(camp.ownerId, (portsByPlayer.get(camp.ownerId) ?? 0) + 1);
            }
        });

        regions.forEach((region) => {
            if (region.controllingPlayerId <= 0) return;
            ids.add(region.controllingPlayerId);
            regionsByPlayer.set(
                region.controllingPlayerId,
                (regionsByPlayer.get(region.controllingPlayerId) ?? 0) + 1,
            );
        });

        const troopsByPlayer = new Map<number, Map<number, number>>();
        troops.forEach((troop) => {
            const ownerId = troop.ownerId;
            if (ownerId <= 0) return;
            ids.add(ownerId);
            let byType = troopsByPlayer.get(ownerId);
            if (!byType) { byType = new Map(); troopsByPlayer.set(ownerId, byType); }
            byType.set(troop.troopType, (byType.get(troop.troopType) ?? 0) + 1);
        });

        return Array.from(ids)
            .map((id) => {
                const typeMap = troopsByPlayer.get(id);
                const byType: Record<number, number> = {};
                let total = 0;
                if (typeMap) {
                    typeMap.forEach((count, type) => {
                        byType[type] = count;
                        total += count;
                    });
                }
                return {
                    id,
                    pseudo: lobbyPlayers.find((p) => p.id === id)?.pseudo ?? t('hud.commander', 'Commander {{id}}', { id }),
                    isAI: lobbyPlayers.find((p) => p.id === id)?.isAI ?? false,
                    camps: campsByPlayer.get(id) ?? 0,
                    ports: portsByPlayer.get(id) ?? 0,
                    regions: regionsByPlayer.get(id) ?? 0,
                    gold: players.get(id)?.gold ?? 0,
                    troopsTotal: total,
                    troopsByType: byType,
                };
            })
            .sort((a, b) =>
                b.camps - a.camps ||
                b.regions - a.regions ||
                b.troopsTotal - a.troopsTotal ||
                b.gold - a.gold ||
                a.id - b.id,
            );
    }, [camps, lobbyPlayers, players, regions, troops, t]);

    const totalCampCount = camps.size;
    const totalRegionCount = regions.size;
    const totalPortCount = useMemo(() => {
        let count = 0;
        camps.forEach((camp) => { if (camp.campType === CampType.PORT) count++; });
        return count;
    }, [camps]);

    const activePlayers = scoreboard.filter(
        (row) => !eliminatedPlayers.has(row.id) && (row.camps > 0 || row.troopsTotal > 0)
    ).length;

    return (
        <div className={`pointer-events-auto flex items-center transition-transform duration-300 ease-out ${isCollapsed ? '-translate-x-[calc(100%_-_2.25rem)]' : 'translate-x-0'}`}>
            <div className={`${ui.panel} w-[18.5rem] max-w-[calc(100vw_-_3.5rem)] overflow-hidden sm:w-[22rem]`}>
            {/* header */}
            <div className={`flex items-center justify-between px-2.5 py-1.5 ${ui.panelHeader}`}>
                <span className="text-[9px] font-black uppercase tracking-[0.18em] text-[#F5D76E]">{t('hud.game', 'game')}</span>
                <div className="flex items-center gap-2">
                    <span className="text-[9px] font-black uppercase tracking-[0.14em] text-[#8b9ba0]">
                        {activePlayers}/{Math.max(maxPlayers || 0, scoreboard.length || 0)}
                    </span>
                    <span className="text-[9px] font-black uppercase tracking-[0.22em] text-[#8b9ba0]">{t('hud.live', 'live')}</span>
                </div>
            </div>

            {/* global stats bar */}
            <div className="flex items-center gap-3 border-b border-[#1a2325] bg-[#0a0f10]/70 px-2.5 py-1">
                <span className="flex items-center gap-1 text-[8px] font-black uppercase tracking-[0.12em] text-[#f4eef5]">
                    <img src={uiIcon('House')} alt="" className="h-3 w-3 object-contain opacity-80" />
                    {totalCampCount}
                </span>
                <span className="flex items-center gap-1 text-[8px] font-black uppercase tracking-[0.12em] text-[#60a5fa]">
                    <img src={uiIcon('Tree')} alt="" className="h-3 w-3 object-contain opacity-80" />
                    {totalRegionCount}
                </span>
                <span className="flex items-center gap-1 text-[8px] font-black uppercase tracking-[0.12em] text-[#60a5fa]">
                    <img src={uiIcon('Boat')} alt="" className="h-3 w-3 object-contain opacity-80" />
                    {totalPortCount}
                </span>
                <span className="ml-auto flex items-center gap-1 text-[8px] font-black uppercase tracking-[0.12em] text-[#8b9ba0]">
                    {t('hud.cycle', 'cycle {{time}}', { time: formatCycle(gameConfig.incomeInterval ?? 0) })}
                </span>
                <span className="flex items-center gap-1 text-[8px] font-black uppercase tracking-[0.12em] text-[#4ade80]">
                    <img src={uiIcon('Gold')} alt="" className="h-3 w-3 object-contain opacity-80" />
                    {nextIncomeIn > 0 ? formatCycle(nextIncomeIn) : '--'}
                </span>
            </div>

            {/* player rows */}
            <div className="flex flex-col gap-px bg-[#1a2325] p-px">
                {scoreboard.length === 0 && (
                    <div className="bg-[#0d1417]/90 px-2.5 py-3 text-xs text-[#8b9ba0]">
                        {t('hud.waiting_player_data', 'waiting for player data')}
                    </div>
                )}

                {scoreboard.map((row, index) => {
                    const isSelf = row.id === selfPlayerId;
                    const isEliminated = eliminatedPlayers.has(row.id) || (row.camps <= 0 && row.troopsTotal <= 0);
                    const income = row.camps * (gameConfig.goldPerCamp ?? 0);

                    return (
                        <div
                            key={row.id}
                            className={`flex flex-col gap-1 px-2 py-1.5 ${
                                isSelf ? 'bg-[#F5D76E]/10 outline outline-1 outline-[#F5D76E]/40' : 'bg-[#0d1417]/90'
                            } ${isEliminated ? 'opacity-45' : ''}`}
                        >
                            {/* row top: rank · name · gold · income */}
                            <div className="flex items-center gap-1.5">
                                <span className={`w-4 shrink-0 text-center text-[9px] font-black ${index === 0 ? 'text-[#F5D76E]' : 'text-[#8b9ba0]'}`}>
                                    {index + 1}
                                </span>
                                <span
                                    className="h-2.5 w-2.5 shrink-0 rounded-full border border-[#0a0f10]"
                                    style={{ backgroundColor: getPlayerColor(row.id, lobbyPlayers) }}
                                />
                                <span className="min-w-0 flex-1 truncate text-[9px] font-bold uppercase tracking-[0.1em] text-[#f4eef5]">
                                    {row.pseudo}
                                </span>
                                {row.isAI && (
                                    <span className="rounded border border-[#60a5fa]/40 bg-[#60a5fa]/10 px-1 py-0.5 text-[7px] font-black uppercase tracking-[0.16em] text-[#93c5fd]">
                                        {t('hud.ai', 'ai')}
                                    </span>
                                )}
                                <span className="flex items-center gap-0.5 text-[9px] font-black text-[#F5D76E]">
                                    <img src={uiIcon('Gold')} alt="" className="h-3 w-3 object-contain opacity-90" />
                                    {compactGold(row.gold)}
                                </span>
                                <span className="text-[9px] font-black text-[#4ade80]">
                                    +{income}
                                </span>
                            </div>

                            {/* row bottom: camps · regions · ports */}
                            <div className="flex items-center gap-2 pl-5">
                                <span className="flex items-center gap-0.5 text-[8px] font-black text-[#f4eef5]" title={t('hud.camps', 'camps')}>
                                    <img src={uiIcon('House')} alt="" className="h-3 w-3 object-contain opacity-80" />
                                    {row.camps}/{totalCampCount}
                                </span>
                                <span className="flex items-center gap-0.5 text-[8px] font-black text-[#60a5fa]" title={t('hud.regions', 'regions')}>
                                    <img src={uiIcon('Tree')} alt="" className="h-3 w-3 object-contain opacity-80" />
                                    {row.regions}/{totalRegionCount}
                                </span>
                                <span className="flex items-center gap-0.5 text-[8px] font-black text-[#60a5fa]" title={t('hud.ports', 'ports')}>
                                    <img src={uiIcon('Boat')} alt="" className="h-3 w-3 object-contain opacity-80" />
                                    {row.ports}/{totalPortCount}
                                </span>

                                {/* troupes par type (compact) */}
                                {row.troopsTotal > 0 && (
                                    <div className="ml-auto flex flex-wrap items-center gap-1">
                                        {TROOP_TYPES.map((type) => {
                                            const n = row.troopsByType[type] ?? 0;
                                            if (n <= 0) return null;
                                            return (
                                                <span key={type} className="inline-flex items-center gap-0.5 rounded-sm bg-[#0a1014]/80 px-1 py-0.5 text-[8px] font-black text-[#f4eef5]">
                                                    <img src={troopAsset(type)} alt="" className="h-2.5 w-2.5 object-contain" />
                                                    {n}
                                                </span>
                                            );
                                        })}
                                    </div>
                                )}
                            </div>
                        </div>
                    );
                })}
            </div>
            </div>
            <Button
                variant="simple"
                size="sm"
                type="button"
                onClick={() => setIsCollapsed((value) => !value)}
                className="h-11 w-8 min-h-0 rounded-l-none rounded-r-md border-[#AA7C11]/60 border-l-0 bg-[#14120f]/95 px-0 text-sm font-black text-[#F5D76E] shadow-[0_4px_14px_rgba(0,0,0,0.35)]"
                aria-label={isCollapsed ? t('hud.expand_leaderboard', 'Expand leaderboard') : t('hud.collapse_leaderboard', 'Collapse leaderboard')}
            >
                {isCollapsed ? '>' : '<'}
            </Button>
        </div>
    );
}
