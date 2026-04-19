import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/Button';
import { ParticlesWrapper } from '@/components/ui/UIParticle';
import type { LobbyInfo } from '@/network/client/messageTypes';
import { LobbyScene } from '@/components/lobby/LobbyScene';
import { CreateLobbyModal } from '@/components/lobby/CreateLobbyModal';

interface LobbyBrowserViewProps {
    lobbies: LobbyInfo[];
    onJoin: (lobbyId: number) => void;
    onDisconnect: () => void;
    onEnterEditor: () => void;
}

export function LobbyBrowserView({ lobbies, onJoin, onDisconnect, onEnterEditor }: LobbyBrowserViewProps) {
    const { t } = useTranslation();
    const [showCreateModal, setShowCreateModal] = useState(false);

    return (
        <LobbyScene>
            {showCreateModal && <CreateLobbyModal onClose={() => setShowCreateModal(false)} />}
            <div className="flex flex-col gap-6 w-full max-w-lg">
                <div className="backdrop-blur-md bg-[#080c0e]/60 rounded-sm p-6 border border-[#314245] shadow-2xl">
                    <h2 className="text-2xl font-bold mb-4 text-center text-[#F5D76E] uppercase tracking-[0.3em]">
                        {t('lobby.browser_title')}
                    </h2>

                    {lobbies.length === 0 ? (
                        <div className="bg-[#263335]/60 backdrop-blur p-4 rounded-sm text-center text-[#8b9ba0] border border-[#314245] uppercase tracking-widest text-sm">
                            {t('lobby.no_lobbies')}
                        </div>
                    ) : (
                        <div className="flex flex-col gap-3 max-h-64 overflow-y-auto no-scrollbar">
                            {lobbies.map(lobby => (
                                <div
                                    key={lobby.id}
                                    className="bg-[#263335]/60 backdrop-blur p-4 rounded-sm flex justify-between items-center hover:bg-[#314245]/80 transition-all duration-300 border border-[#1a2325] hover:border-[#F5D76E]/50"
                                >
                                    <div>
                                        <div className="font-bold text-[#f4eef5] uppercase tracking-wider">{t('lobby.lobby_number', { id: lobby.id })}</div>
                                        <div className="text-sm text-[#8b9ba0]">
                                            {t('lobby.players_count', { count: lobby.playerCount, max: lobby.maxPlayers })}
                                        </div>
                                    </div>
                                    <ParticlesWrapper theme="gold" density={20}>
                                        <Button variant="gold" onClick={() => onJoin(lobby.id)}>
                                            {t('lobby.join')}
                                        </Button>
                                    </ParticlesWrapper>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                <div className="flex gap-4 w-full justify-center">
                    <Button
                        onClick={() => setShowCreateModal(true)}
                        variant="gold"
                    >
                        {t('lobby.create_lobby')}
                    </Button>
                    <Button onClick={onEnterEditor} variant="cyber">
                        {t('lobby.open_editor')}
                    </Button>
                    <Button onClick={onDisconnect} variant="danger">
                        {t('menu.disconnect')}
                    </Button>
                </div>
            </div>
        </LobbyScene>
    );
}
