import { useState, useEffect } from 'react';
import { fetchLeaderboard, type LeaderboardEntry } from '@/services/leaderboardService';
import { LeaderboardHeader } from '@/components/leaderboard/LeaderboardHeader';
import { LeaderboardTable, type SortColumn, type SortOrder } from '@/components/leaderboard/LeaderboardTable';

export function LeaderboardView() {
    const [mode, setMode] = useState<'ranked' | 'unranked'>('ranked');
    const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [sortColumn, setSortColumn] = useState<SortColumn>(mode === 'ranked' ? 'elo' : 'wins');
    const [sortOrder, setSortOrder] = useState<SortOrder>('desc');

    useEffect(() => {
        setIsLoading(true);
        fetchLeaderboard(mode)
            .then((data) => {
                setEntries(data);
                // Reset sorted column defaults when mode changes
                setSortColumn(mode === 'ranked' ? 'elo' : 'wins');
                setSortOrder('desc');
            })
            .catch(console.error)
            .finally(() => setIsLoading(false));
    }, [mode]);

    const handleSort = (column: SortColumn) => {
        setSortColumn(column);
        setSortOrder('desc');
    };

    return (
        <div className="w-full h-full flex flex-col overflow-hidden animate-in fade-in duration-700">
            {/* Background Decorative Elements */}
            <div className="absolute inset-0 z-0 opacity-10 pointer-events-none">
                <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(circle_at_50%_0%,_#F5D76E_0%,_transparent_50%)]"></div>
            </div>

            <div className="relative z-10 flex flex-col h-full gap-6">
                <LeaderboardHeader 
                    mode={mode} 
                    onModeChange={setMode} 
                />

                <LeaderboardTable 
                    entries={entries}
                    mode={mode}
                    isLoading={isLoading}
                    sortColumn={sortColumn}
                    sortOrder={sortOrder}
                    onSort={handleSort}
                />
            </div>
        </div>
    );
}
