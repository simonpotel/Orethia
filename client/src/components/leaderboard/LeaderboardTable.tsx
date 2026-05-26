import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/Button';
import { type LeaderboardEntry } from '@/services/leaderboardService';
import { LeaderboardRow } from './LeaderboardRow';

export type SortColumn = 'rank' | 'pseudo' | 'wins' | 'losses' | 'ratio' | 'playtime' | 'elo' | 'total';
export type SortOrder = 'asc' | 'desc';

interface LeaderboardTableProps {
    entries: LeaderboardEntry[];
    mode: 'ranked' | 'unranked';
    isLoading: boolean;
    sortColumn: SortColumn;
    sortOrder: SortOrder;
    onSort: (column: SortColumn) => void;
}

export function LeaderboardTable({ entries, mode, isLoading, sortColumn, sortOrder, onSort }: LeaderboardTableProps) {
    const { t } = useTranslation();
    const sortedEntries = useMemo(() => {
        const sorted = [...entries];
        sorted.sort((a, b) => {
            const ratioA = (a.wins + a.losses) > 0 ? (a.wins / (a.wins + a.losses)) : 0;
            const ratioB = (b.wins + b.losses) > 0 ? (b.wins / (b.wins + b.losses)) : 0;

            let valA: string | number;
            let valB: string | number;

            switch (sortColumn) {
                case 'rank':
                    valA = a.rank; valB = b.rank;
                    break;
                case 'pseudo':
                    valA = a.pseudo.toLowerCase();
                    valB = b.pseudo.toLowerCase();
                    break;
                case 'wins':
                    valA = a.wins; valB = b.wins;
                    break;
                case 'losses':
                    valA = a.losses; valB = b.losses;
                    break;
                case 'ratio':
                    valA = ratioA; valB = ratioB;
                    break;
                case 'playtime':
                    valA = a.playtime; valB = b.playtime;
                    break;
                case 'elo':
                    valA = a.elo; valB = b.elo;
                    break;
                case 'total':
                    valA = a.wins + a.losses;
                    valB = b.wins + b.losses;
                    break;
                default:
                    valA = a.wins; valB = b.wins;
                    break;
            }

            if (valA < valB) return sortOrder === 'asc' ? -1 : 1;
            if (valA > valB) return sortOrder === 'asc' ? 1 : -1;
            return 0;
        });

        return sorted;
    }, [entries, sortColumn, sortOrder]);

    const renderSortIcon = (column: SortColumn) => {
        if (sortColumn !== column) return <span className="opacity-0 group-hover:opacity-30 inline-block ml-1">↓</span>;
        return <span className="inline-block ml-1 text-[#F5D76E]">↓</span>;
    };

    return (
        <div className="flex flex-col h-full gap-0">
            {/* Table Header */}
            <div className="grid grid-cols-12 gap-4 px-8 py-4 bg-[#111618] border border-[#314245] rounded-t-sm relative z-10 hidden md:grid">
                <div className="col-span-1 flex justify-center">
                    <Button variant="simple" className="text-[10px] text-[#8b9ba0] font-bold tracking-[0.3em] uppercase bg-transparent border-none cursor-pointer hover:text-[#F5D76E] transition-colors group flex items-center" onClick={() => onSort('rank')}>
                        {t('leaderboard.rank', 'Rank')} {renderSortIcon('rank')}
                    </Button>
                </div>
                <div className="col-span-3">
                    <span className="text-[10px] text-[#8b9ba0] font-bold tracking-[0.3em] uppercase">
                        {t('leaderboard.champion', 'Champion')}
                    </span>
                </div>
                {mode === 'ranked' && (
                    <div className="col-span-2 flex justify-center">
                        <Button variant="simple" className="text-[10px] text-[#F5D76E] font-bold tracking-[0.3em] uppercase bg-transparent border-none cursor-pointer hover:text-white transition-colors group flex items-center drop-shadow-[0_0_5px_rgba(245,215,110,0.5)]" onClick={() => onSort('elo')}>
                            {t('leaderboard.elo', 'ELO')} {renderSortIcon('elo')}
                        </Button>
                    </div>
                )}
                <div className={`${mode === 'ranked' ? 'col-span-1' : 'col-span-2'} flex justify-center`}>
                    <Button variant="simple" className="text-[10px] text-[#8b9ba0] font-bold tracking-[0.3em] uppercase bg-transparent border-none cursor-pointer hover:text-[#F5D76E] transition-colors group flex items-center" onClick={() => onSort('total')}>
                        {t('leaderboard.games', 'Games')} {renderSortIcon('total')}
                    </Button>
                </div>
                <div className="col-span-1 flex justify-center">
                    <Button variant="simple" className="text-[10px] text-[#60a5fa] font-bold tracking-[0.3em] uppercase bg-transparent border-none cursor-pointer hover:text-white transition-colors group flex items-center" onClick={() => onSort('wins')}>
                        {t('leaderboard.wins', 'Wins')} {renderSortIcon('wins')}
                    </Button>
                </div>
                <div className="col-span-1 flex justify-center">
                    <Button variant="simple" className="text-[10px] text-[#f87171] font-bold tracking-[0.3em] uppercase bg-transparent border-none cursor-pointer hover:text-white transition-colors group flex items-center" onClick={() => onSort('losses')}>
                        {t('leaderboard.losses', 'Losses')} {renderSortIcon('losses')}
                    </Button>
                </div>
                <div className="col-span-1 flex justify-center">
                    <Button variant="simple" className="text-[10px] text-[#8b9ba0] font-bold tracking-[0.3em] uppercase bg-transparent border-none cursor-pointer hover:text-[#F5D76E] transition-colors group flex items-center" onClick={() => onSort('ratio')}>
                        {t('leaderboard.win_percent', 'Win %')} {renderSortIcon('ratio')}
                    </Button>
                </div>
                <div className="col-span-2 flex justify-end pr-4">
                    <Button variant="simple" className="text-[10px] text-[#8b9ba0] font-bold tracking-[0.3em] uppercase bg-transparent border-none cursor-pointer hover:text-[#F5D76E] transition-colors group flex items-center" onClick={() => onSort('playtime')}>
                        {t('leaderboard.play_time', 'Play Time')} {renderSortIcon('playtime')}
                    </Button>
                </div>
            </div>

            {/* Content Area */}
            <div className="flex-1 min-h-0 bg-[#111618] border-x border-b border-[#314245] rounded-b-sm overflow-y-auto custom-scrollbar p-2">
                {isLoading ? (
                    <div className="flex flex-col items-center justify-center h-full gap-4 opacity-50">
                        <div className="w-16 h-16 border-t-2 border-[#F5D76E] border-solid rounded-full animate-spin shadow-[0_0_30px_rgba(245,215,110,0.4)]"></div>
                        <p className="font-cinzel text-[#F5D76E] tracking-[0.4em] uppercase text-xs animate-pulse">{t('leaderboard.loading', 'Summoning the Greats...')}</p>
                    </div>
                ) : sortedEntries.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-full text-[#8b9ba0] opacity-40">
                        <p className="font-cinzel tracking-[0.3em] uppercase text-sm">{t('leaderboard.empty', 'No legends have ascended yet')}</p>
                    </div>
                ) : (
                    <div className="flex flex-col gap-2 py-2 px-2">
                        {sortedEntries.map((entry, idx) => (
                            <LeaderboardRow 
                                key={entry.id} 
                                entry={entry} 
                                idx={idx} 
                                mode={mode} 
                            />
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}
