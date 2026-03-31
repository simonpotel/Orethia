import { BrowserRouter, Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import { useGameState } from '@/hooks/useGameState';
import { Debug } from '@/components/debug/Debug';
import { useAuth } from '@/hooks/useAuth';
import { LoginScreen } from '@/components/auth/LoginScreen';
import { AppStatus } from '@/store/stateTypes';
import { game } from '@/store/gameStore';
import { LoginView } from '@/views/LoginView';
import { LobbyBrowserView } from '@/views/LobbyBrowserView';
import { LoadingView } from '@/views/LoadingView';
import { LobbyView } from '@/views/LobbyView';
import { EditorView } from '@/views/EditorView';
import { GameEndView } from '@/views/GameEndView';
import { LandingView } from '@/views/LandingView';
import { MainMenuView } from '@/views/MainMenuView';
import { PlayerLobbyView } from '@/views/PlayerLobbyView';

import { ColorBlindFilters } from '@/components/ui/ColorBlindFilters';

import { BackgroundMusic } from '@/components/audio/BackgroundMusic';
import { GameMenu } from '@/components/game/menu/GameMenu';
import { useState, useEffect } from 'react';

function LandingPage() {
    const navigate = useNavigate();
    return <LandingView onEnterGame={() => navigate('/menu')} />;
}

function GameApp() {
    const gameState = useGameState();
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const [viewMode, setViewMode] = useState<'hub' | 'browser'>('hub');

    const {
        isAuthenticated,
        attemptsLeft,
        isLocked,
        lockTimeRemaining,
        authenticate
    } = useAuth();

    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                setIsMenuOpen(prev => !prev);
            }
        };
        
        game.onToggleMenu = () => setIsMenuOpen(prev => !prev);

        window.addEventListener('keydown', handleKeyDown);
        return () => {
            window.removeEventListener('keydown', handleKeyDown);
            game.onToggleMenu = null;
        };
    }, []);

    if (!isAuthenticated) {
        return (
            <LoginScreen
                onAuthenticate={authenticate}
                attemptsLeft={attemptsLeft}
                isLocked={isLocked}
                lockTimeRemaining={lockTimeRemaining}
            />
        );
    }


    const renderGameView = () => {
        switch (gameState.status) {
            case AppStatus.DISCONNECTED:
                return (
                    <LoginView
                        onConnect={(host, port, secure) => game.worker.postMessage({ type: 'CONNECT', host, port, secure })}
                    />
                );

            case AppStatus.CONNECTED:
                if (viewMode === 'hub') {
                    return <PlayerLobbyView onEnterNormal={() => setViewMode('browser')} />;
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
                <Route path="/menu" element={<MainMenuView />} />
                <Route path="/game" element={<GameApp />} />
                <Route path="/player" element={<PlayerLobbyView />} />
                <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
        </BrowserRouter>
    );
}
