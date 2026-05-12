import { BrowserRouter, Routes, Route, Navigate, useNavigate, useParams } from 'react-router-dom';
import { useGameState } from '@/hooks/useGameState';
import { Debug } from '@/components/debug/Debug';
import { useAuth } from '@/hooks/useAuth';
import { LoginScreen } from '@/components/auth/LoginScreen';
import { AppStatus } from '@/store/stateTypes';
import { game } from '@/store/gameStore';
import { authStore } from '@/store/authStore';
import { ColorBlindFilters } from '@/components/ui/ColorBlindFilters';
import { BackgroundMusic } from '@/components/audio/BackgroundMusic';
import { GameMenu } from '@/components/game/menu/GameMenu';
import { useState, useEffect, useRef, lazy, Suspense } from 'react';
import { LandingView } from '@/views/LandingView';

// Lazy load non-critical views for better performance
const LobbyBrowserView = lazy(() => import('@/views/LobbyBrowserView').then(m => ({ default: m.LobbyBrowserView })));
const LoadingView = lazy(() => import('@/views/LoadingView').then(m => ({ default: m.LoadingView })));
const LobbyView = lazy(() => import('@/views/LobbyView').then(m => ({ default: m.LobbyView })));
const EditorView = lazy(() => import('@/views/EditorView').then(m => ({ default: m.EditorView })));
const GameEndView = lazy(() => import('@/views/GameEndView').then(m => ({ default: m.GameEndView })));
const PlayerLobbyView = lazy(() => import('@/views/PlayerLobbyView').then(m => ({ default: m.PlayerLobbyView })));
const MatchmakingQueueView = lazy(() => import('@/views/MatchmakingQueueView').then(m => ({ default: m.MatchmakingQueueView })));


function LandingPage() {
    const navigate = useNavigate();
    return <LandingView onEnterGame={() => navigate('/game')} />;
}

function GameApp() {
    const status = useGameState(s => s.status);
    const gameStarted = useGameState(s => s.gameStarted);
    const multiplayerLobbies = useGameState(s => s.multiplayer.lobbies);
    const multiplayerLobbyId = useGameState(s => s.multiplayer.lobbyId);
    const colorBlindMode = useGameState(s => s.options?.colorBlindMode);
    const colorBlindIntensity = useGameState(s => s.options?.colorBlindIntensity);
    
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const [viewMode, setViewMode] = useState<'hub' | 'social' | 'lobby' | 'browser' | 'profile' | 'leaderboard' | 'queue'>('hub');
    const [queueMode, setQueueMode] = useState<'ranked' | 'unranked'>('ranked');


    const { isAuthenticated, isLoading, error, user, login, register, logout, clearError } = useAuth();
    const { code: urlLobbyCode } = useParams<{ code: string }>();
    const [hasAttemptedUrlJoin, setHasAttemptedUrlJoin] = useState(false);

    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                setIsMenuOpen(prev => !prev);
            }
        };
        const handleSwitchTo3D = () => setViewMode('browser');
        window.addEventListener('keydown', handleKeyDown);
        window.addEventListener('switch-to-3d', handleSwitchTo3D);
        return () => {
            window.removeEventListener('keydown', handleKeyDown);
            window.removeEventListener('switch-to-3d', handleSwitchTo3D);
        };
    }, []);

    const connectPostedRef = useRef(false);
    useEffect(() => {
        // reset guard once connected, so a future disconnect can reconnect.
        if (status === AppStatus.CONNECTED || status === AppStatus.IN_LOBBY) {
            connectPostedRef.current = false;
            return;
        }

        if (isAuthenticated && status === AppStatus.DISCONNECTED && user && !connectPostedRef.current) {
            const state = authStore.getState();
            if (state.gameServer) {
                connectPostedRef.current = true;
                game.worker.postMessage({
                    type: 'CONNECT',
                    host: state.gameServer.host,
                    port: state.gameServer.port,
                    secure: state.gameServer.secure,
                    token: state.accessToken
                });
            }
        }
    }, [isAuthenticated, status, user]);

    // Au join : on bascule sur l'onglet LOBBY uniquement si c'est un lobby custom (écran "Your Room is Ready").
    // Pour un lobby normal (PLAY/browser), on passe en mode 'browser' qui rend la vue 3D en attendant l'auto-start serveur.
    const isCustomLobby = useGameState(s => s.multiplayer.isCustomLobby);
    useEffect(() => {
        if (status === AppStatus.IN_LOBBY && !gameStarted && viewMode !== 'queue') {
            // Force return to appropriate menu if entering lobby from browser
            setViewMode(isCustomLobby ? 'lobby' : 'browser');
        }
        if (status === AppStatus.GAME_END && viewMode === 'queue') {
            setViewMode('hub');
        }
    }, [status, gameStarted, isCustomLobby, viewMode]);

    // Tentative de rejoindre via URL si on est connecté et que le socket est prêt
    useEffect(() => {
        if (isAuthenticated && status === AppStatus.CONNECTED && urlLobbyCode && !hasAttemptedUrlJoin) {
            setHasAttemptedUrlJoin(true);
            game.joinLobbyByCode(urlLobbyCode);
        }
    }, [isAuthenticated, status, urlLobbyCode, hasAttemptedUrlJoin]);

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
        switch (status) {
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
                            onOpenLobby={() => setViewMode('lobby')}
                            onOpenProfile={() => setViewMode('profile')}
                            onOpenLeaderboard={() => setViewMode('leaderboard')}
                            onEnterNormal={() => setViewMode('browser')}
                            onEnterRanked={() => { setQueueMode('ranked'); setViewMode('queue'); }}
                            onLogout={logout}

                        />
                    );
                }
                if (viewMode === 'queue') {
                    return (
                        <MatchmakingQueueView 
                            mode={queueMode} 
                            onCancel={() => setViewMode('hub')} 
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
                            onOpenLobby={() => setViewMode('lobby')}
                            onOpenProfile={() => setViewMode('profile')}
                            onOpenLeaderboard={() => setViewMode('leaderboard')}
                            onEnterNormal={() => setViewMode('browser')}
                            onEnterRanked={() => { setQueueMode('ranked'); setViewMode('queue'); }}
                            onLogout={logout}
                        />
                    );
                }
                if (viewMode === 'lobby') {
                    return (
                        <PlayerLobbyView
                            user={user}
                            activeMenu="lobby"
                            onOpenPlay={() => setViewMode('hub')}
                            onOpenSocial={() => setViewMode('social')}
                            onOpenLobby={() => setViewMode('lobby')}
                            onOpenProfile={() => setViewMode('profile')}
                            onOpenLeaderboard={() => setViewMode('leaderboard')}
                            onEnterNormal={() => setViewMode('browser')}
                            onEnterRanked={() => { setQueueMode('ranked'); setViewMode('queue'); }}
                            onLogout={logout}
                        />
                    );
                }
                if (viewMode === 'profile') {
                    return (
                        <PlayerLobbyView
                            user={user}
                            activeMenu="profile"
                            onOpenPlay={() => setViewMode('hub')}
                            onOpenSocial={() => setViewMode('social')}
                            onOpenLobby={() => setViewMode('lobby')}
                            onOpenProfile={() => setViewMode('profile')}
                            onOpenLeaderboard={() => setViewMode('leaderboard')}
                            onEnterNormal={() => setViewMode('browser')}
                            onEnterRanked={() => { setQueueMode('ranked'); setViewMode('queue'); }}
                            onLogout={logout}
                        />
                    );
                }
                if (viewMode === 'leaderboard') {
                    return (
                        <PlayerLobbyView
                            user={user}
                            activeMenu="leaderboard"
                            onOpenPlay={() => setViewMode('hub')}
                            onOpenSocial={() => setViewMode('social')}
                            onOpenLobby={() => setViewMode('lobby')}
                            onOpenProfile={() => setViewMode('profile')}
                            onOpenLeaderboard={() => setViewMode('leaderboard')}
                            onEnterNormal={() => setViewMode('browser')}
                            onEnterRanked={() => { setQueueMode('ranked'); setViewMode('queue'); }}
                            onLogout={logout}
                        />
                    );
                }
                return (
                    <LobbyBrowserView
                        lobbies={multiplayerLobbies}
                        onJoin={(id) => game.joinLobby(id)}
                        onDisconnect={() => game.worker.postMessage({ type: 'DISCONNECT' })}
                        onEnterEditor={() => game.updateState(s => { s.status = AppStatus.EDITOR; s.entities = new Map(); })}
                    />
                );

            case AppStatus.WAITING_JOINT:
                if (viewMode === 'queue') {
                    return <MatchmakingQueueView mode={queueMode} onCancel={() => { game.returnToMenu(); setViewMode('hub'); }} />;
                }
                return <LoadingView message="Joining lobby..." />;

            case AppStatus.IN_LOBBY:
                if (multiplayerLobbyId === null) return null;
                
                if (viewMode === 'queue') {
                    return <MatchmakingQueueView mode={queueMode} onCancel={() => { game.returnToMenu(); setViewMode('hub'); }} />;
                }

                // Si la partie a commencé, on affiche toujours la vue 3D
                if (gameStarted) {
                    return <LobbyView />;
                }

                // Sinon, si on est dans un menu (lobby, hub, social, profile, leaderboard), on affiche le PlayerLobbyView
                if (viewMode === 'lobby' || viewMode === 'hub' || viewMode === 'social' || viewMode === 'profile' || viewMode === 'leaderboard') {
                    return (
                        <PlayerLobbyView
                            user={user}
                            activeMenu={viewMode === 'social' ? 'social' : (viewMode === 'profile' ? 'profile' : (viewMode === 'hub' ? 'play' : (viewMode === 'leaderboard' ? 'leaderboard' : 'lobby')))}
                            onOpenPlay={() => setViewMode('hub')}
                            onOpenSocial={() => setViewMode('social')}
                            onOpenLobby={() => setViewMode('lobby')}
                            onOpenProfile={() => setViewMode('profile')}
                            onOpenLeaderboard={() => setViewMode('leaderboard')}
                            onEnterNormal={() => setViewMode('browser')}
                            onEnterRanked={() => { setQueueMode('ranked'); setViewMode('queue'); }}
                            onLogout={logout}

                        />
                    );
                }
                
                // Par défaut (mode browser ou autre), on affiche la vue 3D du lobby
                return <LobbyView />;

            case AppStatus.EDITOR:
                return <EditorView />;

            case AppStatus.PLAYING:
                return <LobbyView />;

            case AppStatus.GAME_END:
                return <GameEndView />;

            default:
                return <div>Unknown State</div>;
        }
    };

    const isDev = import.meta.env.DEV;
    const showDebug = isDev
        ? (status === AppStatus.IN_LOBBY || status === AppStatus.EDITOR)
        : (status === AppStatus.EDITOR);

    const filterStyle = colorBlindMode && colorBlindMode !== 'none'
        ? { filter: `url(#${colorBlindMode})` }
        : undefined;

    return (
        <Suspense fallback={<LoadingView message="Loading component..." />}>
            <div style={filterStyle} className="min-h-screen w-full">
                <ColorBlindFilters intensity={colorBlindIntensity ?? 100} />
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
        </Suspense>
    );
}

export function App() {
    return (
        <BrowserRouter>
            <BackgroundMusic />
            <Routes>
                <Route path="/" element={<LandingPage />} />
                <Route path="/game" element={<GameApp />} />
                <Route path="/join/:code" element={<GameApp />} />
                <Route path="/player" element={<PlayerLobbyView />} />
                <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
        </BrowserRouter>
    );
}
