import { useMemo } from 'react';
import { useGameState } from '@/hooks/useGameState';
import { ui } from '@/components/ui/theme';
import { CampType, TROOP_TYPES } from '@/network/client/messageTypes';
import { troopAsset } from '@/components/game/uiAssets';

type ScoreboardRow = {
    id: number;
    pseudo: string;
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
    if (value >= 1000) return `${(value / 1000).toFixed(1)}k`;
    return `${value}`;
}

function uiIcon(baseName: string) {
    return `/ui/${baseName}.webp`;
}

export function StatusWidget() {
    const selfPlayerId = useGameState((s) => s.multiplayer.selfPlayerId);
    const lobbyPlayers = useGameState((s) => s.multiplayer.players);
    const maxPlayers = useGameState((s) => s.multiplayer.maxPlayers);
    const camps = useGameState((s) => s.camps);
    const regions = useGameState((s) => s.regions);
    const players = useGameState((s) => s.players);
    const troops = useGameState((s) => s.troops);
    const eliminatedPlayers = useGameState((s) => s.eliminatedPlayers);
    const gameConfig = useGameState((s) => s.gameConfig);
    const pendingShipLaunch = useGameState((s) => s.pendingShipLaunch);
    const pendingShipAttack = useGameState((s) => s.pendingShipAttack);

    const scoreboard = useMemo<ScoreboardRow[]>(() => {
        // on reconstruit un tableau joueur lisible à partir de plusieurs morceaux de state.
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

        // troupes par joueur + détail par type. ownerId déduit du camp d'attache de la troupe.
        const troopsByPlayer = new Map<number, Map<number, number>>();
        troops.forEach((troop) => {
            const camp = camps.get(troop.campId);
            const ownerId = camp?.ownerId ?? 0;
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
                    pseudo: lobbyPlayers.find((player) => player.id === id)?.pseudo ?? `Commander ${id}`,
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
    }, [camps, lobbyPlayers, players, regions, troops]);

    const myRow = scoreboard.find((row) => row.id === selfPlayerId) ?? null;
    const ownedCampCount = myRow?.camps ?? 0;
    const ownedPortCount = myRow?.ports ?? 0;
    const ownedRegionCount = myRow?.regions ?? 0;
    // on garde aussi les totaux globaux pour afficher la progression réelle.
    const totalCampCount = camps.size;
    const totalRegionCount = regions.size;
    // on compte les ports à part pour bien les distinguer des camps classiques.
    const totalPortCount = useMemo(() => {
        let count = 0;
        camps.forEach((camp) => {
            if (camp.campType === CampType.PORT) count++;
        });
        return count;
    }, [camps]);
    const incomePerTick = ownedCampCount * (gameConfig.goldPerCamp ?? 0);
    const activePlayers = scoreboard.filter((row) => !eliminatedPlayers.has(row.id) && (row.camps > 0 || row.troopsTotal > 0)).length;
    // on n'affiche pas de vrai countdown ici car le serveur n'expose pas encore ce timer.
    const statusLabel = pendingShipAttack
        ? 'bombardment ready'
        : pendingShipLaunch
            ? 'transport routing'
            : 'stable';

    const topStatTiles = [
        { label: 'gold', value: compactGold(myRow?.gold ?? 0), tone: 'text-[#F5D76E]', icon: '/ui/Gold.webp', iconAlt: 'Gold' },
        { label: '(income)', value: `+${incomePerTick}`, tone: 'text-[#4ade80]', icon: '/ui/Gold.webp', iconAlt: 'Income' },
    ];

    const bottomStatTiles = [
        { label: 'camps', value: `${ownedCampCount}/${totalCampCount}`, tone: 'text-[#f4eef5]', icon: uiIcon('House'), iconAlt: 'Camps' },
        { label: 'regions', value: `${ownedRegionCount}/${totalRegionCount}`, tone: 'text-[#60a5fa]', icon: uiIcon('Tree'), iconAlt: 'Regions' },
    ];

    return (
        <div className="flex w-full items-start justify-between gap-2 sm:gap-3">
            <div className={`${ui.panel} pointer-events-auto w-full max-w-[13.5rem] overflow-hidden`}>
                <div className={`flex items-center justify-between px-2 py-1.5 ${ui.panelHeader}`}>
                    <span className="text-[9px] font-black uppercase tracking-[0.18em] text-[#F5D76E]">overview</span>
                    <span className="text-[9px] font-black uppercase tracking-[0.14em] text-[#8b9ba0]">
                        {activePlayers}/{Math.max(maxPlayers || 0, scoreboard.length || 0)}
                    </span>
                </div>

                <div className="grid grid-cols-2 gap-px bg-[#1a2325] p-px">
                    {topStatTiles.map((tile) => (
                        <div key={tile.label} className="bg-[#0d1417]/90 px-2 py-1.5">
                            <div className="flex items-center gap-2">
                                <img src={tile.icon} alt={tile.iconAlt} className="h-7 w-7 shrink-0 object-contain opacity-95 drop-shadow-[0_1px_3px_rgba(0,0,0,0.35)]" />
                                <div className="min-w-0">
                                    <div className="text-[9px] font-black uppercase tracking-[0.16em] text-[#8b9ba0]">{tile.label}</div>
                                    <div className={`mt-0.5 text-[1.05rem] font-black uppercase leading-none tracking-[0.02em] ${tile.tone}`}>{tile.value}</div>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>

                <div className="grid grid-cols-2 gap-px border-t border-[#1a2325] bg-[#1a2325] p-px">
                    {bottomStatTiles.map((tile) => (
                        <div key={tile.label} className="bg-[#0d1417]/90 px-2 py-1.5">
                            <div className="flex items-center gap-2">
                                <img src={tile.icon} alt={tile.iconAlt} className="h-6 w-6 shrink-0 object-contain opacity-95 drop-shadow-[0_1px_3px_rgba(0,0,0,0.35)]" />
                                <div className="min-w-0">
                                    <div className="text-[9px] font-black uppercase tracking-[0.16em] text-[#8b9ba0]">{tile.label}</div>
                                    <div className={`mt-0.5 text-[1rem] font-black uppercase leading-none tracking-[0.02em] ${tile.tone}`}>{tile.value}</div>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>

                <div className="grid grid-cols-3 gap-px border-t border-[#1a2325] bg-[#1a2325] p-px">
                    <div className="bg-[#0d1417]/90 px-1.5 py-1.5">
                        <div className="flex items-center gap-1.5">
                            <img src={uiIcon('Boat')} alt="Ports" className="h-5 w-5 shrink-0 object-contain opacity-95" />
                            <div className="text-[8px] font-black uppercase tracking-[0.14em] text-[#8b9ba0]">ports</div>
                        </div>
                        <div className="mt-0.5 text-[11px] font-black uppercase text-[#60a5fa]">{ownedPortCount}/{totalPortCount}</div>
                    </div>
                    <div className="bg-[#0d1417]/90 px-1.5 py-1.5">
                        <div className="flex items-center gap-1.5">
                            <img src={uiIcon('Gold')} alt="Cycle" className="h-5 w-5 shrink-0 object-contain opacity-95" />
                            <div className="text-[8px] font-black uppercase tracking-[0.14em] text-[#8b9ba0]">cycle</div>
                        </div>
                        <div className="mt-0.5 text-[11px] font-black uppercase text-[#f4eef5]">{formatCycle(gameConfig.incomeInterval ?? 0)}</div>
                    </div>
                    <div className="bg-[#0d1417]/90 px-1.5 py-1.5">
                        <div className="flex items-center gap-1.5">
                            <img src={uiIcon('Boat')} alt="Naval" className="h-5 w-5 shrink-0 object-contain opacity-95" />
                            <div className="text-[8px] font-black uppercase tracking-[0.14em] text-[#8b9ba0]">naval</div>
                        </div>
                        <div className={`mt-0.5 text-[11px] font-black uppercase ${pendingShipAttack ? 'text-[#d94848]' : pendingShipLaunch ? 'text-[#60a5fa]' : 'text-[#4ade80]'}`}>
                            {statusLabel}
                        </div>
                    </div>
                </div>
            </div>

            <div className={`${ui.panel} pointer-events-auto hidden w-[19rem] overflow-hidden lg:block`}>
                <div className={`flex items-center justify-between px-2.5 py-1.5 ${ui.panelHeader}`}>
                    <span className={ui.label}>battle board</span>
                    <span className="text-[10px] font-black uppercase tracking-[0.22em] text-[#8b9ba0]">live</span>
                </div>

                <div className="flex flex-col p-1.5">
                    {scoreboard.length === 0 && (
                        <div className="px-2 py-3 text-xs text-[#8b9ba0]">
                            waiting for player data
                        </div>
                    )}

                    {scoreboard.map((row, index) => {
                        const isSelf = row.id === selfPlayerId;
                        const isEliminated = eliminatedPlayers.has(row.id) || (row.camps <= 0 && row.troopsTotal <= 0);

                        return (
                            <div
                                key={row.id}
                                className={`flex flex-col gap-1 rounded-sm border px-1.5 py-1.5 text-[9px] uppercase tracking-[0.12em] ${
                                    isSelf
                                        ? 'border-[#F5D76E]/50 bg-[#F5D76E]/10'
                                        : 'border-[#1a2325] bg-[#0d1417]/60'
                                } ${isEliminated ? 'opacity-45' : ''}`}
                            >
                                <div className="grid grid-cols-[1.2rem_minmax(0,1fr)_2rem_2rem_2rem] items-center gap-1.5">
                                    <span className={`text-center font-black ${index === 0 ? 'text-[#F5D76E]' : 'text-[#8b9ba0]'}`}>
                                        {index + 1}
                                    </span>
                                    <div className="min-w-0 truncate font-bold text-[#f4eef5]">{row.pseudo}</div>
                                    <span className="flex items-center justify-center gap-1 font-black text-[#60a5fa]" title="regions">
                                        <img src={uiIcon('Tree')} alt="Regions" className="h-3.5 w-3.5 shrink-0 object-contain opacity-90" />
                                        <span>{row.regions}</span>
                                    </span>
                                    <span className="flex items-center justify-center gap-1 font-black text-[#f4eef5]" title="camps">
                                        <img src={uiIcon('House')} alt="Camps" className="h-3.5 w-3.5 shrink-0 object-contain opacity-90" />
                                        <span>{row.camps}</span>
                                    </span>
                                    <span className="flex items-center justify-center gap-1 font-black text-[#fb7185]" title="troupes">
                                        <img src={uiIcon('Sword')} alt="Troops" className="h-3.5 w-3.5 shrink-0 object-contain opacity-90" />
                                        <span>{row.troopsTotal}</span>
                                    </span>
                                </div>

                                {row.troopsTotal > 0 && (
                                    <div className="flex flex-wrap items-center gap-1.5 pl-[1.7rem]">
                                        {TROOP_TYPES.map((type) => {
                                            const n = row.troopsByType[type] ?? 0;
                                            if (n <= 0) return null;
                                            return (
                                                <span key={type} className="inline-flex items-center gap-0.5 rounded-sm bg-[#0a1014]/80 px-1 py-0.5 text-[9px] font-black text-[#f4eef5]">
                                                    <img src={troopAsset(type)} alt="" className="h-3 w-3 object-contain" />
                                                    <span>{n}</span>
                                                </span>
                                            );
                                        })}
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>
            </div>
        </div>
    );
}
