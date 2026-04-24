// store d'authentification - gère l'état utilisateur et les tokens
import { authService, type SafeUser } from '@/services/authService';

const ACCESS_TOKEN_KEY = 'climatic_access_token';
const REFRESH_TOKEN_KEY = 'climatic_refresh_token';
const USER_KEY = 'climatic_user';
const GAME_SERVER_KEY = 'climatic_game_server';

const IS_DEV = import.meta.env.ENV === 'dev' || import.meta.env.VITE_ENV === 'dev';

const DEV_USER: SafeUser = {
    id: 1,
    email: 'dev@dev.local',
    pseudo: 'dev',
    avatar: null,
    elo: 40000,
    unranked_wins: 8,
    unranked_losses: 0,
    unranked_playtime: 2480,
    ranked_wins: 1,
    ranked_losses: 1,
    ranked_playtime: 1070,
    rank: 1,
    recent_matches: [
        {
            id: 101,
            type: 'ranked',
            duration_seconds: 450,
            result: 'win',
            elo_before: 1200,
            elo_after: 1225,
            created_at: new Date(Date.now() - 1000 * 60 * 60 * 2).toISOString(),
        },
        {
            id: 102,
            type: 'ranked',
            duration_seconds: 620,
            result: 'loss',
            elo_before: 1225,
            elo_after: 1210,
            created_at: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString(),
        },
        {
            id: 103,
            type: 'unranked',
            duration_seconds: 310,
            result: 'win',
            elo_before: null,
            elo_after: null,
            created_at: new Date(Date.now() - 1000 * 60 * 60 * 48).toISOString(),
        },
        {
            id: 104,
            type: 'unranked',
            duration_seconds: 310,
            result: 'win',
            elo_before: null,
            elo_after: null,
            created_at: new Date(Date.now() - 1000 * 60 * 60 * 48).toISOString(),
        },
        {
            id: 105,
            type: 'unranked',
            duration_seconds: 310,
            result: 'win',
            elo_before: null,
            elo_after: null,
            created_at: new Date(Date.now() - 1000 * 60 * 60 * 48).toISOString(),
        },
        {
            id: 106,
            type: 'unranked',
            duration_seconds: 310,
            result: 'win',
            elo_before: null,
            elo_after: null,
            created_at: new Date(Date.now() - 1000 * 60 * 60 * 48).toISOString(),
        },
        {
            id: 107,
            type: 'unranked',
            duration_seconds: 310,
            result: 'win',
            elo_before: null,
            elo_after: null,
            created_at: new Date(Date.now() - 1000 * 60 * 60 * 48).toISOString(),
        },
        {
            id: 108,
            type: 'unranked',
            duration_seconds: 310,
            result: 'win',
            elo_before: null,
            elo_after: null,
            created_at: new Date(Date.now() - 1000 * 60 * 60 * 48).toISOString(),
        },
        {
            id: 109,
            type: 'unranked',
            duration_seconds: 310,
            result: 'win',
            elo_before: null,
            elo_after: null,
            created_at: new Date(Date.now() - 1000 * 60 * 60 * 48).toISOString(),
        },
        {
            id: 110,
            type: 'unranked',
            duration_seconds: 310,
            result: 'win',
            elo_before: null,
            elo_after: null,
            created_at: new Date(Date.now() - 1000 * 60 * 60 * 48).toISOString(),
        }
    ],
    created_at: new Date().toISOString(),
};

const DEV_GAME_SERVER = {
    host: import.meta.env.VITE_GAME_SERVER_HOST ?? 'localhost',
    port: Number(import.meta.env.VITE_GAME_SERVER_PORT ?? 3041),
    secure: import.meta.env.VITE_GAME_SERVER_SECURE === 'true',
};

export interface AuthState {
    user: SafeUser | null;
    accessToken: string | null;
    refreshToken: string | null;
    gameServer: { host: string; port: number; secure: boolean } | null;
    isAuthenticated: boolean;
    isLoading: boolean;
    error: string | null;
}

type AuthListener = (state: AuthState) => void;

// état initial lu depuis localStorage
function loadFromStorage(): Pick<AuthState, 'user' | 'accessToken' | 'refreshToken' | 'gameServer'> {
    try {
        const accessToken = localStorage.getItem(ACCESS_TOKEN_KEY);
        const refreshToken = localStorage.getItem(REFRESH_TOKEN_KEY);
        const userRaw = localStorage.getItem(USER_KEY);
        const serverRaw = localStorage.getItem(GAME_SERVER_KEY);
        const user = userRaw ? (JSON.parse(userRaw) as SafeUser) : null;
        const gameServer = serverRaw ? (JSON.parse(serverRaw) as AuthState['gameServer']) : null;
        return { accessToken, refreshToken, user, gameServer };
    } catch {
        return { accessToken: null, refreshToken: null, user: null, gameServer: null };
    }
}

function createAuthStore() {
    const stored = loadFromStorage();

    let state: AuthState = {
        user: IS_DEV ? DEV_USER : stored.user,
        accessToken: IS_DEV ? 'dev' : stored.accessToken,
        refreshToken: IS_DEV ? null : stored.refreshToken,
        gameServer: IS_DEV ? DEV_GAME_SERVER : stored.gameServer,
        isAuthenticated: IS_DEV || !!(stored.accessToken && stored.user),
        isLoading: false,
        error: null,
    };

    const listeners = new Set<AuthListener>();

    function notify() {
        listeners.forEach(l => l(state));
    }

    function setState(patch: Partial<AuthState>) {
        state = { ...state, ...patch };
        notify();
    }

    function persist(user: SafeUser, accessToken: string, refreshToken: string, gameServer?: AuthState['gameServer']) {
        localStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
        localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
        localStorage.setItem(USER_KEY, JSON.stringify(user));
        if (gameServer) localStorage.setItem(GAME_SERVER_KEY, JSON.stringify(gameServer));
    }

    function clear() {
        localStorage.removeItem(ACCESS_TOKEN_KEY);
        localStorage.removeItem(REFRESH_TOKEN_KEY);
        localStorage.removeItem(USER_KEY);
        localStorage.removeItem(GAME_SERVER_KEY);
    }

    // renouvellement automatique du token d'accès
    async function refreshAccessToken(): Promise<string | null> {
        if (IS_DEV) return 'dev';
        const refreshToken = state.refreshToken;
        if (!refreshToken) return null;
        try {
            const result = await authService.refresh(refreshToken);
            persist(result.user, result.access_token, result.refresh_token, result.game_server);
            setState({
                user: result.user,
                accessToken: result.access_token,
                refreshToken: result.refresh_token,
                gameServer: result.game_server || state.gameServer,
                isAuthenticated: true,
                error: null,
            });
            return result.access_token;
        } catch {
            // refresh échoué - déconnexion forcée
            clear();
            stopPeriodicCheck();
            setState({ user: null, accessToken: null, refreshToken: null, gameServer: null, isAuthenticated: false, error: null });
            return null;
        }
    }
    let intervalId: any = null;
    function startPeriodicCheck() {
        if (IS_DEV || intervalId) return;
        intervalId = setInterval(async () => {
            if (!state.isAuthenticated || !state.accessToken) return;
            try {
                const res = await authService.validate(state.accessToken);
                if (!res.valid) {
                    await refreshAccessToken();
                }
            } catch {
                await refreshAccessToken();
            }
        }, 60000); // 1 min
    }

    function stopPeriodicCheck() {
        if (intervalId) {
            clearInterval(intervalId);
            intervalId = null;
        }
    }

    return {
        getState: () => state,

        subscribe: (listener: AuthListener) => {
            listeners.add(listener);
            return () => {
                listeners.delete(listener);
            };
        },

        // retourne un token valide (refresh si nécessaire)
        getValidAccessToken: async (): Promise<string | null> => {
            if (IS_DEV) return 'dev';
            if (!state.accessToken) return null;
            try {
                const result = await authService.validate(state.accessToken);
                if (result.valid) return state.accessToken;
                // token expiré - on rafraîchit
                return refreshAccessToken();
            } catch {
                return refreshAccessToken();
            }
        },

        login: async (email: string, password: string): Promise<void> => {
            if (IS_DEV) {
                setState({ user: DEV_USER, accessToken: 'dev', refreshToken: null, gameServer: DEV_GAME_SERVER, isAuthenticated: true, isLoading: false, error: null });
                return;
            }
            setState({ isLoading: true, error: null });
            try {
                const result = await authService.login(email, password);
                persist(result.user, result.access_token, result.refresh_token, result.game_server);
                setState({
                    user: result.user,
                    accessToken: result.access_token,
                    refreshToken: result.refresh_token,
                    gameServer: result.game_server ?? null,
                    isAuthenticated: true,
                    isLoading: false,
                    error: null,
                });
                startPeriodicCheck();
            } catch (err) {
                setState({ isLoading: false, error: (err as Error).message });
                throw err;
            }
        },

        register: async (email: string, pseudo: string, password: string): Promise<void> => {
            if (IS_DEV) {
                setState({ user: DEV_USER, accessToken: 'dev', refreshToken: null, gameServer: DEV_GAME_SERVER, isAuthenticated: true, isLoading: false, error: null });
                return;
            }
            setState({ isLoading: true, error: null });
            try {
                const result = await authService.register(email, pseudo, password);
                persist(result.user, result.access_token, result.refresh_token, result.game_server);
                setState({
                    user: result.user,
                    accessToken: result.access_token,
                    refreshToken: result.refresh_token,
                    gameServer: result.game_server ?? null,
                    isAuthenticated: true,
                    isLoading: false,
                    error: null,
                });
                startPeriodicCheck();
            } catch (err) {
                setState({ isLoading: false, error: (err as Error).message });
                throw err;
            }
        },

        logout: async (): Promise<void> => {
            if (IS_DEV) return;
            const token = state.accessToken;
            clear();
            stopPeriodicCheck();
            setState({ user: null, accessToken: null, refreshToken: null, gameServer: null, isAuthenticated: false, error: null });
            if (token) {
                authService.logout(token).catch(() => { /* ignore erreur réseau */ });
            }
        },

        clearError: () => setState({ error: null }),

        // initialisation : valider le token stocké au démarrage
        init: async (): Promise<void> => {
            if (IS_DEV) return;
            if (!state.accessToken) return;
            setState({ isLoading: true });
            try {
                const result = await authService.validate(state.accessToken);
                if (result.valid) {
                    setState({ isLoading: false, isAuthenticated: true });
                    startPeriodicCheck();
                } else {
                    // tenter un refresh
                    const ok = await refreshAccessToken();
                    if (ok) startPeriodicCheck();
                    setState({ isLoading: false });
                }
            } catch {
                const ok = await refreshAccessToken();
                if (ok) startPeriodicCheck();
                setState({ isLoading: false });
            }
        },
    };
}

export const authStore = createAuthStore();
