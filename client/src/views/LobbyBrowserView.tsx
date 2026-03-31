import { Button } from '@/components/ui/Button';
import type { LobbyInfo } from '@/network/client/messageTypes';
import { LobbyScene } from '@/components/lobby/LobbyScene';

interface LobbyBrowserViewProps {
    lobbies: LobbyInfo[];
    onJoin: (lobbyId: number) => void;
    onDisconnect: () => void;
    onEnterEditor: () => void;
}

export function LobbyBrowserView({ lobbies, onJoin, onDisconnect, onEnterEditor }: LobbyBrowserViewProps) {
    return (
        <LobbyScene>
            <div className="flex flex-col gap-6 w-full max-w-lg">
                <div className="backdrop-blur-md bg-black/40 rounded-2xl p-6 border border-white/10 shadow-2xl">
                    <h2 className="text-2xl font-bold mb-4 text-center text-white/90 tracking-wide">
                        Lobby Browser
                    </h2>

                    {lobbies.length === 0 ? (
                        <div className="bg-white/5 backdrop-blur p-4 rounded-xl text-center text-gray-400 border border-white/5">
                            No lobbies found
                        </div>
                    ) : (
                        <div className="flex flex-col gap-3 max-h-64 overflow-y-auto no-scrollbar">
                            {lobbies.map(lobby => (
                                <div
                                    key={lobby.id}
                                    className="bg-white/5 backdrop-blur p-4 rounded-xl flex justify-between items-center hover:bg-white/10 transition-all duration-300 border border-white/5 hover:border-white/20"
                                >
                                    <div>
                                        <div className="font-bold text-white/90">Lobby #{lobby.id}</div>
                                        <div className="text-sm text-gray-400">
                                            {lobby.playerCount} / {lobby.maxPlayers} players
                                        </div>
                                    </div>
                                    <Button
                                        onClick={() => onJoin(lobby.id)}
                                        variant="primary"
                                    >
                                        Join
                                    </Button>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                <div className="flex gap-4 w-full justify-center">
                    <Button
                        onClick={onEnterEditor}
                        variant="secondary"
                    >
                        Open Editor
                    </Button>
                    <Button
                        onClick={onDisconnect}
                        variant="danger"
                    >
                        Disconnect
                    </Button>
                </div>
            </div>
        </LobbyScene>
    );
}
