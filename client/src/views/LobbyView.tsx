import { Button } from '../components/ui/Button';

interface LobbyViewProps {
    lobbyId: number;
    onLeave: () => void;
}

export function LobbyView({ lobbyId, onLeave }: LobbyViewProps) {
    return (
        <div className="bg-gray-800 p-8 rounded-lg flex flex-col items-center gap-6">
            <h2 className="text-2xl text-green-500 font-bold">In Lobby #{lobbyId}</h2>
            <p className="text-gray-300">Waiting for game to start...</p>

            <Button
                onClick={onLeave}
                className="bg-red-600 hover:bg-red-700"
            >
                Leave Lobby
            </Button>
        </div>
    );
}
