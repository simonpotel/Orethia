import { useGameState } from '@/hooks/useGameState';
import { StatCard } from '@/components/ui/StatCard';
import { ChatWindow } from '@/components/game/ChatWindow';

/**
 * HUD simplifié affichant uniquement le nombre de camps possédés
 * @returns {JSX.Element} Le composant HUD
 */
export function GameHUD() {
    const selfPlayerId = useGameState(s => s.multiplayer.selfPlayerId);
    const players = useGameState(s => s.players);
    const camps = useGameState(s => s.camps);
    
    // calcul des stats locales
    const selfPlayer = selfPlayerId !== null ? players?.get(selfPlayerId) : undefined;
    const myCamps = Array.from(camps.values()).filter(c => c.ownerId === selfPlayerId).length;
    const totalCamps = camps.size;
    
    return (
        <>
            <div className="fixed inset-0 pointer-events-none z-40 flex flex-col p-6">
                {/* Top Bar - Ressources */}
                <div className="flex justify-start items-start">
                    <div className="flex gap-4 pointer-events-auto">
                        <StatCard 
                            label="Gold" 
                            value={selfPlayer?.gold ?? 0} 
                            color="amber" 
                        />
                        <StatCard 
                            label="Camps" 
                            value={`${myCamps}/${totalCamps}`} 
                            color="cyan" 
                            size="normal"
                        />
                    </div>
                </div>
            </div>
            <ChatWindow />
        </>
    );
}
