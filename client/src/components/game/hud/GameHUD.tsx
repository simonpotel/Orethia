import { useGameState } from '@/hooks/useGameState';
import { game } from '@/store/gameStore';
import { ChatWindow } from './ChatWindow';
import { StatusWidget } from './StatusWidget';
import { ActionHotbar } from './ActionHotbar';
import { CampPanel } from './CampPanel';

export function GameHUD() {
    const selectedCampId = useGameState(s => s.selectedCampId);
    const camps = useGameState(s => s.camps);
    const selfPlayerId = useGameState(s => s.multiplayer.selfPlayerId);

    return (
        <>
            <div className="fixed inset-0 pointer-events-none z-40 flex flex-col justify-between p-4">
                <div className="flex justify-start items-start">
                </div>

                <div className="flex justify-between items-end w-full">
                    <StatusWidget />
                    
                    <div className="absolute left-1/2 -translate-x-1/2 bottom-4">
                        <ActionHotbar />
                    </div>
                </div>
            </div>
            
            <ChatWindow />

            {selectedCampId !== null && camps.has(selectedCampId) && (
                <CampPanel
                    campId={selectedCampId}
                    campData={camps.get(selectedCampId)!}
                    allCamps={camps}
                    selfPlayerId={selfPlayerId}
                    onClose={() => game.selectCamp(null)}
                />
            )}
        </>
    );
}


