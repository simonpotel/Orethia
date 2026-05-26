import { Button } from '@/components/ui/Button';
import { useTranslation } from 'react-i18next';

interface LeaderboardHeaderProps {
    mode: 'ranked' | 'unranked';
    onModeChange: (mode: 'ranked' | 'unranked') => void;
}

export function LeaderboardHeader({ mode, onModeChange }: LeaderboardHeaderProps) {
    const { t } = useTranslation();

    return (
        <div className="flex flex-col md:flex-row items-center justify-between gap-6 pb-4 border-b border-[#314245]/50 relative z-10">
            <div className="flex flex-col">
                <h1 className="text-[#F5D76E] font-cinzel text-4xl md:text-5xl font-black tracking-[0.25em] uppercase drop-shadow-[0_0_20px_rgba(245,215,110,0.3)]">
                    {t('leaderboard.title', 'Leaderboard')}
                </h1>
                <p className="text-[#8b9ba0] text-[10px] font-bold tracking-[0.4em] uppercase mt-2 opacity-70">
                    {t('leaderboard.subtitle', "The Pantheon of Orethia's Champions")}
                </p>
            </div>

            <div className="flex gap-1 p-1 bg-[#0d1417] border border-[#314245] rounded-sm">
                <Button
                    variant="simple"
                    className={`px-10 py-3 text-[10px] font-black uppercase tracking-[0.2em] transition-all duration-300 rounded-sm ${mode === 'unranked' ? 'bg-[#314245] text-white shadow-[inset_0_0_10px_rgba(0,0,0,0.5)]' : 'bg-transparent text-[#8b9ba0] hover:text-white'}`}
                    onClick={() => onModeChange('unranked')}
                >
                    {t('leaderboard.normal', 'Normal')}
                </Button>
                <Button
                    variant="simple"
                    className={`px-10 py-3 text-[10px] font-black uppercase tracking-[0.2em] transition-all duration-300 rounded-sm ${mode === 'ranked' ? 'bg-[#F5D76E]/10 text-[#F5D76E] border border-[#F5D76E]/30 shadow-[0_0_20px_rgba(245,215,110,0.15)]' : 'bg-transparent text-[#8b9ba0] hover:text-white'}`}
                    onClick={() => onModeChange('ranked')}
                >
                    {t('leaderboard.ranked', 'Ranked')}
                </Button>
            </div>
        </div>
    );
}
