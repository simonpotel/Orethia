import { useMatchmaking } from '@/hooks/useMatchmaking';

interface MatchmakingCardProps {
    mode: 'ranked' | 'unranked' | null;
    onCancel: () => void;
}

function formatTime(seconds: number): string {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
}

export function MatchmakingCard({ mode, onCancel }: MatchmakingCardProps) {
    const { status, elapsedSeconds, queueStatus, matchFound } = useMatchmaking(mode);

    if (!mode || matchFound) return null;

    return (
        <div className="fixed bottom-6 right-6 z-50 w-[280px] bg-[#080c0e]/95 backdrop-blur-md border border-[#314245] rounded-sm shadow-2xl p-4 flex flex-col gap-3 font-lato">
            <div className="flex items-center justify-between">
                <span className="text-[#F5D76E] text-xs font-bold tracking-[0.2em] uppercase font-cinzel">
                    {mode}
                </span>
                <span className="text-[#f4eef5] text-lg font-bold tabular-nums">
                    {formatTime(elapsedSeconds)}
                </span>
            </div>

            <div className="text-[#a8b5b8] text-xs uppercase tracking-wider">
                {status}
            </div>

            {queueStatus && !matchFound && (
                <div className="flex flex-col gap-1 text-xs text-[#a8b5b8]">
                    <div>
                        Players: <span className="text-[#F5D76E] font-bold">{queueStatus.queueSize}</span>
                    </div>
                    {queueStatus.queueSize < 2 ? (
                        <div className="italic">Waiting for another player...</div>
                    ) : queueStatus.forceStartInMs !== null && queueStatus.forceStartInMs > 0 ? (
                        <div>
                            Starts in <span className="text-[#F5D76E] font-bold">{Math.ceil(queueStatus.forceStartInMs / 1000)}s</span>
                        </div>
                    ) : (
                        <div className="text-[#F5D76E]">Starting...</div>
                    )}
                </div>
            )}

            {!matchFound && (
                <button
                    onClick={onCancel}
                    className="mt-1 px-3 py-1.5 text-xs uppercase tracking-widest border border-[#5a2828] text-[#d88a8a] hover:bg-[#5a2828]/30 hover:text-[#f4eef5] transition-colors rounded-sm"
                >
                    Cancel
                </button>
            )}
        </div>
    );
}
