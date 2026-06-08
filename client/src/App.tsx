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
import { MatchmakingCard } from '@/components/matchmaking/MatchmakingCard';
import { useState, useEffect, useRef, lazy, Suspense } from 'react';
import { useTranslation } from 'react-i18next';
import { CustomCursor } from '@/components/ui/CustomCursor';
import { LandingView } from '@/views/LandingView';
import { LobbyView } from '@/views/LobbyView';
import type { AIDifficulty } from '@/network/client/messageTypes';

const EditorView = lazy(() => import('@/views/EditorView').then(m => ({ default: m.EditorView })));
const GameEndView = lazy(() => import('@/views/GameEndView').then(m => ({ default: m.GameEndView })));
const PlayerLobbyView = lazy(() => import('@/views/PlayerLobbyView').then(m => ({ default: m.PlayerLobbyView })));

function LandingPage() {
    const navigate = useNavigate();
    return <LandingView onEnterGame={() => navigate('/game')} />;
}

type ViewMode = 'hub' | 'social' | 'lobby' | 'profile' | 'leaderboard' | 'shop';

function GameApp() {
    const { t } = useTranslation();
    const status = useGameState(s => s.status);
    const gameStarted = useGameState(s => s.gameStarted);
    const showWorldLoading = useGameState(s => s.showWorldLoading);
    const multiplayerLobbyId = useGameState(s => s.multiplayer.lobbyId);
    const colorBlindMode = useGameState(s => s.options?.colorBlindMode);
    const colorBlindIntensity = useGameState(s => s.options?.colorBlindIntensity);

    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const [menuInitialView, setMenuInitialView] = useState<'main' | 'options'>('main');
    const [viewMode, setViewMode] = useState<ViewMode>('hub');
    const [activeQueue, setActiveQueue] = useState<'ranked' | 'unranked' | null>(null);
    const [activeSoloDifficulty, setActiveSoloDifficulty] = useState<AIDifficulty | null>(null);


    const { isAuthenticated, isLoading, error, user, gameServer, accessToken, login, register, logout, clearError } = useAuth();
    const { code: urlLobbyCode } = useParams<{ code: string }>();
    const [hasAttemptedUrlJoin, setHasAttemptedUrlJoin] = useState(false);

    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                setMenuInitialView('main');
                setIsMenuOpen(prev => !prev);
            }
        };
        const handleOpenSettings = () => {
            setMenuInitialView('options');
            setIsMenuOpen(true);
        };
        window.addEventListener('keydown', handleKeyDown);
        window.addEventListener('orethia-open-settings', handleOpenSettings);
        return () => {
            window.removeEventListener('keydown', handleKeyDown);
            window.removeEventListener('orethia-open-settings', handleOpenSettings);
        };
    }, []);

    const connectPostedRef = useRef(false);
    const lastTokenRef = useRef<string | null>(null);
    useEffect(() => {
        if (status === AppStatus.CONNECTED || status === AppStatus.IN_LOBBY) {
            connectPostedRef.current = false;
            return;
        }

        // si le token a changé (refresh après AUTH_FAILED), autoriser une nouvelle tentative
        if (accessToken !== lastTokenRef.current) {
            lastTokenRef.current = accessToken;
            connectPostedRef.current = false;
        }

        if (isAuthenticated && status === AppStatus.DISCONNECTED && user && gameServer && !connectPostedRef.current) {
            connectPostedRef.current = true;
            (async () => {
                const token = await authStore.getValidAccessToken();
                if (!token) {
                    connectPostedRef.current = false;
                    return;
                }
                game.worker.postMessage({
                    type: 'CONNECT',
                    host: gameServer.host,
                    port: gameServer.port,
                    secure: gameServer.secure,
                    token,
                });
            })();
        }
    }, [isAuthenticated, status, user, gameServer, accessToken]);

    useEffect(() => {
        if (status === AppStatus.IN_LOBBY && !gameStarted && !activeQueue) {
            setViewMode('lobby');
        }
        // NE PAS inclure activeQueue : on ne veut pas rediriger vers lobby quand on annule le matchmaking
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [status, gameStarted]);

    useEffect(() => {
        if (status === AppStatus.PLAYING || status === AppStatus.GAME_END) {
            setActiveQueue(null);
        }
    }, [status]);

    useEffect(() => {
        if (status === AppStatus.CONNECTED && multiplayerLobbyId === null) {
            setActiveSoloDifficulty(null);
        }
    }, [multiplayerLobbyId, status]);

    useEffect(() => {
        if (isAuthenticated && status === AppStatus.CONNECTED && urlLobbyCode && !hasAttemptedUrlJoin) {
            setHasAttemptedUrlJoin(true);
            game.joinLobbyByCode(urlLobbyCode);
        }
    }, [isAuthenticated, status, urlLobbyCode, hasAttemptedUrlJoin]);

    if (isLoading && !isAuthenticated) {
        return (
            <div className="flex items-center justify-center min-h-screen bg-[#111] text-slate-400 text-sm uppercase tracking-widest">
                {t('common.loading', 'Loading...')}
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


    const isBusy = activeQueue !== null
        || activeSoloDifficulty !== null
        || status === AppStatus.WAITING_JOINT
        || status === AppStatus.IN_LOBBY
        || status === AppStatus.PLAYING;

    const lobbyProps = {
        user,
        onOpenPlay: () => setViewMode('hub'),
        onOpenSocial: () => setViewMode('social'),
        onOpenLobby: () => setViewMode('lobby'),
        onOpenProfile: () => setViewMode('profile'),
        onOpenLeaderboard: () => setViewMode('leaderboard'),
        onOpenShop: () => setViewMode('shop'),
        onEnterNormal: () => {
            if (isBusy) return;
            setActiveSoloDifficulty(null);
            setActiveQueue('unranked');
        },
        onEnterRanked: () => {
            if (isBusy) return;
            setActiveSoloDifficulty(null);
            setActiveQueue('ranked');
        },
        onEnterAI: (difficulty: AIDifficulty) => {
            if (isBusy) return;
            setActiveQueue(null);
            setActiveSoloDifficulty(difficulty);
            game.createAIGame(difficulty);
        },
        onLogout: logout,
    };

    const activeMenu: ViewMode = viewMode;

    const renderGameView = () => {
        switch (status) {
            case AppStatus.DISCONNECTED:

            case AppStatus.CONNECTED:
                return <PlayerLobbyView {...lobbyProps} activeMenu={activeMenu === 'hub' ? 'play' : activeMenu} />;

            case AppStatus.WAITING_JOINT:
                return <PlayerLobbyView {...lobbyProps} activeMenu={activeMenu === 'hub' ? 'play' : activeMenu} />;

            case AppStatus.IN_LOBBY:
                if (multiplayerLobbyId === null) return null;
                if (gameStarted || showWorldLoading) return <LobbyView />;
                return <PlayerLobbyView {...lobbyProps} activeMenu={activeMenu === 'hub' ? 'play' : activeMenu} />;

            case AppStatus.PLAYING:
                return <LobbyView />;

            case AppStatus.EDITOR:
                return <EditorView />;

            case AppStatus.GAME_END:
                return <GameEndView />;

            default:
                return <div>{t('status.unknown', 'Unknown status')}</div>;
        }
    };

    const isDev = import.meta.env.DEV;
    const showDebug = isDev
        ? (status === AppStatus.IN_LOBBY || status === AppStatus.PLAYING || status === AppStatus.EDITOR)
        : (status === AppStatus.EDITOR);

    const filterStyle = colorBlindMode && colorBlindMode !== 'none'
        ? { filter: `url(#${colorBlindMode})` }
        : undefined;

    return (
        <Suspense fallback={null}>
            <div style={filterStyle} className="min-h-screen w-full">
                <ColorBlindFilters intensity={colorBlindIntensity ?? 100} />
                {renderGameView()}
                <MatchmakingCard mode={activeQueue} onCancel={() => {
                    // Si le matchmaking nous a déjà mis dans un lobby, on le quitte proprement
                    if (status === AppStatus.IN_LOBBY || status === AppStatus.WAITING_JOINT) {
                        game.leaveLobby();
                    }
                    setViewMode('hub');
                    setActiveQueue(null);
                }} />


                {status === AppStatus.WAITING_JOINT && activeQueue === null && (
                    <div className="fixed inset-0 z-[150] flex items-center justify-center bg-black/60 backdrop-blur-sm pointer-events-none">
                        <div className="flex flex-col items-center gap-3 px-8 py-6 bg-[#080c0e]/95 border border-[#F5D76E]/30 rounded-sm shadow-[0_15px_50px_rgba(0,0,0,0.9)]">
                            <div className="w-10 h-10 border-2 border-[#F5D76E]/30 border-t-[#F5D76E] rounded-full animate-spin" />
                            <div className="text-[#F5D76E] text-sm font-bold uppercase tracking-[0.2em] font-cinzel">
                                Generating map...
                            </div>
                            <div className="text-[#8b9ba0] text-[10px] uppercase tracking-[0.15em]">
                                Creating game
                            </div>
                        </div>
                    </div>
                )}
                {isMenuOpen && (
                    <GameMenu
                        initialView={menuInitialView}
                        onClose={() => setIsMenuOpen(false)}
                        onDisconnect={() => {
                            setIsMenuOpen(false);
                            setViewMode('hub');
                            setActiveQueue(null);
                            setActiveSoloDifficulty(null);
                            game.leaveLobby();
                        }}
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
            <CustomCursor />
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
