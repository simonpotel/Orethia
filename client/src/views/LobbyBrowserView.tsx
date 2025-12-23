import { Button } from '../components/ui/Button';
import type { LobbyInfo } from '../network/client/message.types';

interface LobbyBrowserViewProps {
    lobbies: LobbyInfo[];
    onJoin: (lobbyId: number) => void;
    onDisconnect: () => void;
}

export function LobbyBrowserView({ lobbies, onJoin, onDisconnect }: LobbyBrowserViewProps) {
    return (
        <div className="flex flex-col gap-4 w-full max-w-md">
            <h2 className="text-xl font-semibold mb-4 text-center">Lobby Browser</h2>
            {lobbies.length === 0 ? (
                <div className="bg-gray-800 p-4 rounded text-center text-gray-500">
                    No lobbies found
                </div>
            ) : (
                <div className="flex flex-col gap-2">
                    {lobbies.map(lobby => (
                        <div key={lobby.id} className="bg-gray-800 p-4 rounded flex justify-between items-center hover:bg-gray-700 transition-colors">
                            <div>
                                <div className="font-bold">Lobby #{lobby.id}</div>
                                <div className="text-sm text-gray-400">
                                    {lobby.playerCount} / {lobby.maxPlayers} players
                                </div>
                            </div>
                            <Button onClick={() => onJoin(lobby.id)}>
                                Join
                            </Button>
                        </div>
                    ))}
                </div>
            )}
            <Button
                onClick={onDisconnect}
                className="bg-red-600 hover:bg-red-700 mt-4"
            >
                Disconnect
            </Button>
        </div>
    );
}
