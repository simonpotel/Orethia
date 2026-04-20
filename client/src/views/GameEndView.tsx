import { useGameState } from '@/hooks/useGameState';
import { game } from '@/store/gameStore';
import { Button } from '@/components/ui/Button';
import { ParticlesWrapper } from '@/components/ui/UIParticle';

const REASON_LABELS: Record<number, string> = {
    0: 'Conquest',
    1: 'Forfeit',
    2: 'Last Standing'
};

export function GameEndView() {
    const gameState = useGameState();
    const isWinner = gameState.winnerId === gameState.multiplayer.selfPlayerId;
    const reasonLabel = REASON_LABELS[gameState.gameEndReason ?? -1] ?? 'Unknown';

    const handleBackToLobby = () => {
        game.returnToLobby();
    };

    return (
        <div className="w-screen h-screen bg-[#080c0e] flex flex-col items-center justify-center text-white p-4">
            <h1 className={`text-5xl font-black uppercase tracking-[0.3em] mb-6 ${isWinner ? 'text-[#F5D76E] [text-shadow:0_0_30px_rgba(245,215,110,0.4)]' : 'text-[#d94848]'}`}>
                {isWinner ? "VICTORY" : "DEFEAT"}
            </h1>

            <div className="text-xl mb-8 flex flex-col items-center gap-2">
                <p className="text-[#f4eef5]">Winner: Player {gameState.winnerId}</p>
                <p className="text-[#8b9ba0] text-base uppercase tracking-widest">{reasonLabel}</p>
                <p className="text-[#5a6c70] text-sm">You are Player {gameState.multiplayer.selfPlayerId}</p>
            </div>

            <ParticlesWrapper theme="gold" density={35}>
                <Button variant="gold" onClick={handleBackToLobby}>
                    <span>Back to Lobby</span>
                </Button>
            </ParticlesWrapper>
        </div>
    );
}
