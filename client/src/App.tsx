import { BrowserRouter, Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import { useGameState } from '@/hooks/useGameState';
import { Debug } from '@/components/debug/Debug';
import { useAuth } from '@/hooks/useAuth';
import { LoginScreen } from '@/components/auth/LoginScreen';
import { AppStatus } from '@/store/stateTypes';
import { game } from '@/store/gameStore';
import { authStore } from '@/store/authStore';
import { LobbyBrowserView } from '@/views/LobbyBrowserView';
import { LoadingView } from '@/views/LoadingView';
import { LobbyView } from '@/views/LobbyView';
import { EditorView } from '@/views/EditorView';
import { GameEndView } from '@/views/GameEndView';
import { LandingView } from '@/views/LandingView';
import { PlayerLobbyView } from '@/views/PlayerLobbyView';

import { ColorBlindFilters } from '@/components/ui/ColorBlindFilters';

import { BackgroundMusic } from '@/components/audio/BackgroundMusic';
import { GameMenu } from '@/components/game/menu/GameMenu';
import { useState, useEffect } from 'react';

function LandingPage() {
    const navigate = useNavigate();
    return <LandingView onEnterGame={() => navigate('/game')} />;
}

function GameApp() {
    const gameState = useGameState();
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const [viewMode, setViewMode] = useState<'hub' | 'social' | 'browser'>('hub');

    const { isAuthenticated, isLoading, error, user, login, register, logout, clearError } = useAuth();

    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                setIsMenuOpen(prev => !prev);
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, []);

    const authState = useAuth();
    useEffect(() => {
        if (authState.isAuthenticated && gameState.status === AppStatus.DISCONNECTED && authState.user) {
            const state = authStore.getState();
            if (state.gameServer) {
                game.worker.postMessage({
                    type: 'CONNECT',
                    host: state.gameServer.host,
                    port: state.gameServer.port,
                    secure: state.gameServer.secure,
                    token: state.accessToken
                });
            }
        }
    }, [authState.isAuthenticated, gameState.status, authState.user, authState.accessToken]);

    // validation du token en cours au démarrage
    if (isLoading && !isAuthenticated) {
        return (
            <div className="flex items-center justify-center min-h-screen bg-[#111] text-slate-400 text-sm uppercase tracking-widest">
                Loading...
            </div>
        );
    }

    if (!isAuthenticated) {
        return (
            <LoginScreen
                onLogin={login}
                onRegister={register}
                isLoading={isLoading}
                error={error}
                onClearError={clearError}
            />
        );
    }

    const renderGameView = () => {
        switch (gameState.status) {
            case AppStatus.DISCONNECTED:
                return <LoadingView message="Connecting to game server..." />;

            case AppStatus.CONNECTED:
                if (viewMode === 'hub') {
                    return (
                        <PlayerLobbyView
                            user={user}
                            activeMenu="play"
                            onOpenPlay={() => setViewMode('hub')}
                            onOpenSocial={() => setViewMode('social')}
                            onEnterNormal={() => setViewMode('browser')}
                            onLogout={logout}
                        />
                    );
                }
                if (viewMode === 'social') {
                    return (
                        <PlayerLobbyView
                            user={user}
                            activeMenu="social"
                            onOpenPlay={() => setViewMode('hub')}
                            onOpenSocial={() => setViewMode('social')}
                            onEnterNormal={() => setViewMode('browser')}
                            onLogout={logout}
                        />
                    );
                }
                return (
                    <LobbyBrowserView
                        lobbies={gameState.multiplayer.lobbies}
                        onJoin={(id) => game.joinLobby(id)}
                        onDisconnect={() => game.worker.postMessage({ type: 'DISCONNECT' })}
                        onEnterEditor={() => game.updateState(s => { s.status = AppStatus.EDITOR; s.entities = new Map(); })}
                    />
                );

            case AppStatus.WAITING_JOINT:
                return <LoadingView message="Joining lobby..." />;

            case AppStatus.IN_LOBBY:
                if (gameState.multiplayer.lobbyId === null) return null;
                return <LobbyView />;

            case AppStatus.EDITOR:
                return <EditorView />;

            case AppStatus.GAME_END:
                return <GameEndView />;

            default:
                return <div>Unknown State</div>;
        }
    };

    const isDev = import.meta.env.DEV;
    const showDebug = isDev
        ? (gameState.status === AppStatus.IN_LOBBY || gameState.status === AppStatus.EDITOR)
        : (gameState.status === AppStatus.EDITOR);

    const filterStyle = gameState.options?.colorBlindMode && gameState.options.colorBlindMode !== 'none'
        ? { filter: `url(#${gameState.options.colorBlindMode})` }
        : undefined;

    return (
        <div style={filterStyle} className="min-h-screen w-full">
            <ColorBlindFilters intensity={gameState.options?.colorBlindIntensity ?? 100} />
            <BackgroundMusic />
            {renderGameView()}
            {isMenuOpen && (
                <GameMenu
                    onClose={() => setIsMenuOpen(false)}
                    onDisconnect={() => game.worker.postMessage({ type: 'DISCONNECT' })}
                />
            )}
            {showDebug && <Debug />}
        </div>
    );
}

export function App() {
    return (
        <BrowserRouter>
            <Routes>
                <Route path="/" element={<LandingPage />} />
                <Route path="/game" element={<GameApp />} />
                <Route path="/player" element={<PlayerLobbyView />} />
                <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
        </BrowserRouter>
    );
}
