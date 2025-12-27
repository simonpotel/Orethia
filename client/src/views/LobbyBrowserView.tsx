import { Button } from '@/components/ui/Button';
import type { LobbyInfo } from '@/network/client/messageTypes';

interface LobbyBrowserViewProps {
    lobbies: LobbyInfo[];
    onJoin: (lobbyId: number) => void;
    onDisconnect: () => void;
    onEnterEditor: () => void;
}

export function LobbyBrowserView({ lobbies, onJoin, onDisconnect, onEnterEditor }: LobbyBrowserViewProps) {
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
            <div className="flex gap-2 w-full">
                <Button
                    onClick={onEnterEditor}
                    className="flex-1 bg-blue-600 hover:bg-blue-700"
                >
                    Open Editor
                </Button>
                <Button
                    onClick={onDisconnect}
                    className="flex-1 bg-red-600 hover:bg-red-700"
                >
                    Disconnect
                </Button>
            </div>
        </div>
    );
}
