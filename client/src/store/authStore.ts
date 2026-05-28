// store d'authentification - gère l'état utilisateur et les tokens
import { authService, type SafeUser } from '@/services/authService';
import { DEFAULT_PROFILE_AVATAR, getProfileAvatarPath, getProfileAvatarPrice } from '@/constants/avatars';

const ACCESS_TOKEN_KEY = 'climatic_access_token';
const REFRESH_TOKEN_KEY = 'climatic_refresh_token';
const USER_KEY = 'climatic_user';
const GAME_SERVER_KEY = 'climatic_game_server';

const IS_DEV = import.meta.env.ENV === 'dev';

const DEV_TOKEN_KEY = 'orethia_dev_token';
function getDevToken(): string {
    if (typeof sessionStorage === 'undefined') return 'dev:default';
    let token = sessionStorage.getItem(DEV_TOKEN_KEY);
    if (!token) {
        const suffix = Math.random().toString(36).slice(2, 8);
        token = `dev:${suffix}`;
        sessionStorage.setItem(DEV_TOKEN_KEY, token);
    }
    return token;
}
const DEV_TOKEN = IS_DEV ? getDevToken() : '';

export interface DevLeaderboardEntry {
    rank: number;
    id: number;
    pseudo: string;
    avatar: string | null;
    elo: number;
    wins: number;
    losses: number;
    playtime: number;
}

const DEV_USER: SafeUser = {
    id: 1,
    email: 'dev@dev.local',
    pseudo: 'dev',
    avatar: DEFAULT_PROFILE_AVATAR,
    coins: 5000,
    owned_avatar_paths: [DEFAULT_PROFILE_AVATAR],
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

export interface DevFriend {
    userId: number;
    pseudo: string;
    avatar: string;
    status: 'pending_in' | 'pending_out' | 'accepted' | 'blocked';
    lastEventAt: string;
}

export const FAKE_DEV_FRIENDS: DevFriend[] = [
    { userId: 9901, pseudo: 'VALTOR', avatar: getProfileAvatarPath('Viking', 'green'), status: 'accepted', lastEventAt: new Date().toISOString() },
    { userId: 9902, pseudo: 'AURELIA', avatar: getProfileAvatarPath('Healer', 'blue'), status: 'accepted', lastEventAt: new Date().toISOString() },
    { userId: 9903, pseudo: 'TIDEBREAK', avatar: getProfileAvatarPath('Archer', 'purple'), status: 'accepted', lastEventAt: new Date().toISOString() },
    { userId: 9904, pseudo: 'MISTRAL', avatar: getProfileAvatarPath('Support', 'green'), status: 'accepted', lastEventAt: new Date().toISOString() },
    { userId: 9905, pseudo: 'EMBER', avatar: getProfileAvatarPath('Healer', 'orange'), status: 'accepted', lastEventAt: new Date().toISOString() },
    { userId: 9906, pseudo: 'VALTOR', avatar: getProfileAvatarPath('Viking', 'green'), status: 'accepted', lastEventAt: new Date().toISOString() },
    { userId: 9907, pseudo: 'AURELIA', avatar: getProfileAvatarPath('Healer', 'blue'), status: 'accepted', lastEventAt: new Date().toISOString() },
    { userId: 9908, pseudo: 'TIDEBREAK', avatar: getProfileAvatarPath('Archer', 'purple'), status: 'accepted', lastEventAt: new Date().toISOString() },
    { userId: 9909, pseudo: 'MISTRAL', avatar: getProfileAvatarPath('Support', 'green'), status: 'accepted', lastEventAt: new Date().toISOString() },
    { userId: 9910, pseudo: 'EMBER', avatar: getProfileAvatarPath('Healer', 'orange'), status: 'accepted', lastEventAt: new Date().toISOString() },
];

const DEV_GAME_SERVER = {
    host: import.meta.env.VITE_GAME_SERVER_HOST ?? 'localhost',
    port: Number(import.meta.env.VITE_GAME_SERVER_PORT ?? 3041),
    secure: import.meta.env.VITE_GAME_SERVER_SECURE === 'true',
};

export function getDevLeaderboard(mode: 'ranked' | 'unranked', user: SafeUser | null = DEV_USER): DevLeaderboardEntry[] {
    const currentUser = user ?? DEV_USER;

    const rankedEntries: DevLeaderboardEntry[] = [
        {
            rank: 1,
            id: currentUser.id,
            pseudo: currentUser.pseudo,
            avatar: currentUser.avatar,
            elo: currentUser.elo ?? 0,
            wins: currentUser.ranked_wins ?? 0,
            losses: currentUser.ranked_losses ?? 0,
            playtime: currentUser.ranked_playtime ?? 0,
        },
        { rank: 2, id: 2, pseudo: 'VALTOR', avatar: getProfileAvatarPath('Viking', 'green'), elo: 4280, wins: 88, losses: 21, playtime: 43200 },
        { rank: 3, id: 3, pseudo: 'AURELIA', avatar: getProfileAvatarPath('Healer', 'blue'), elo: 3910, wins: 74, losses: 19, playtime: 38140 },
        { rank: 4, id: 4, pseudo: 'TIDEBREAK', avatar: getProfileAvatarPath('Archer', 'purple'), elo: 3520, wins: 69, losses: 24, playtime: 31540 },
        { rank: 5, id: 5, pseudo: 'BLACKPINE', avatar: getProfileAvatarPath('Tank', 'orange'), elo: 3010, wins: 53, losses: 18, playtime: 27210 },
        { rank: 6, id: 6, pseudo: 'MISTRAL', avatar: getProfileAvatarPath('Support', 'green'), elo: 2645, wins: 41, losses: 16, playtime: 19300 },
        { rank: 7, id: 7, pseudo: 'STONEVEIL', avatar: getProfileAvatarPath('Viking', 'purple'), elo: 2280, wins: 35, losses: 18, playtime: 16680 },
        { rank: 8, id: 8, pseudo: 'EMBER', avatar: getProfileAvatarPath('Healer', 'orange'), elo: 1875, wins: 27, losses: 15, playtime: 12480 },
        { rank: 9, id: 9, pseudo: 'EMBER', avatar: getProfileAvatarPath('Healer', 'orange'), elo: 1875, wins: 27, losses: 15, playtime: 12480 },
        { rank: 10, id: 10, pseudo: 'EMBER', avatar: getProfileAvatarPath('Healer', 'orange'), elo: 1875, wins: 27, losses: 15, playtime: 12480 },
        { rank: 11, id: 11, pseudo: 'EMBER', avatar: getProfileAvatarPath('Healer', 'orange'), elo: 1875, wins: 27, losses: 15, playtime: 12480 },
        { rank: 12, id: 12, pseudo: 'EMBER', avatar: getProfileAvatarPath('Healer', 'orange'), elo: 1875, wins: 27, losses: 15, playtime: 12480 },
        { rank: 13, id: 13, pseudo: 'EMBER', avatar: getProfileAvatarPath('Healer', 'orange'), elo: 1875, wins: 27, losses: 15, playtime: 12480 },
        { rank: 14, id: 14, pseudo: 'EMBER', avatar: getProfileAvatarPath('Healer', 'orange'), elo: 1875, wins: 27, losses: 15, playtime: 12480 },
        { rank: 15, id: 15, pseudo: 'EMBER', avatar: getProfileAvatarPath('Healer', 'orange'), elo: 1875, wins: 27, losses: 15, playtime: 12480 },
        { rank: 16, id: 16, pseudo: 'EMBER', avatar: getProfileAvatarPath('Healer', 'orange'), elo: 1875, wins: 27, losses: 15, playtime: 12480 },
        { rank: 17, id: 17, pseudo: 'EMBER', avatar: getProfileAvatarPath('Healer', 'orange'), elo: 1875, wins: 27, losses: 15, playtime: 12480 },
        { rank: 18, id: 18, pseudo: 'EMBER', avatar: getProfileAvatarPath('Healer', 'orange'), elo: 1875, wins: 27, losses: 15, playtime: 12480 },
    ];

    const unrankedEntries: DevLeaderboardEntry[] = [
        {
            rank: 1,
            id: currentUser.id,
            pseudo: currentUser.pseudo,
            avatar: currentUser.avatar,
            elo: currentUser.elo ?? 0,
            wins: currentUser.unranked_wins ?? 0,
            losses: currentUser.unranked_losses ?? 0,
            playtime: currentUser.unranked_playtime ?? 0,
        },
        { rank: 2, id: 12, pseudo: 'RIVERHOLD', avatar: getProfileAvatarPath('Healer', 'green'), elo: 0, wins: 97, losses: 28, playtime: 55800 },
        { rank: 3, id: 13, pseudo: 'WILLOW', avatar: getProfileAvatarPath('Support', 'purple'), elo: 0, wins: 82, losses: 26, playtime: 49710 },
        { rank: 4, id: 14, pseudo: 'FJORD', avatar: getProfileAvatarPath('Tank', 'blue'), elo: 0, wins: 75, losses: 31, playtime: 45180 },
        { rank: 5, id: 15, pseudo: 'NORTHWATCH', avatar: getProfileAvatarPath('Archer', 'green'), elo: 0, wins: 63, losses: 24, playtime: 34860 },
        { rank: 6, id: 16, pseudo: 'DUNESTEP', avatar: getProfileAvatarPath('Viking', 'orange'), elo: 0, wins: 58, losses: 29, playtime: 29700 },
        { rank: 7, id: 17, pseudo: 'ELMWARD', avatar: getProfileAvatarPath('Healer', 'purple'), elo: 0, wins: 47, losses: 20, playtime: 23820 },
        { rank: 8, id: 18, pseudo: 'IRONMARCH', avatar: getProfileAvatarPath('Support', 'blue'), elo: 0, wins: 38, losses: 16, playtime: 19410 },
    ];

    return mode === 'ranked' ? rankedEntries : unrankedEntries;
}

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
        accessToken: IS_DEV ? DEV_TOKEN : stored.accessToken,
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
        if (IS_DEV) return DEV_TOKEN;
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

    async function getValidAccessToken(): Promise<string | null> {
        if (IS_DEV) return DEV_TOKEN;
        if (!state.accessToken) return null;
        try {
            const result = await authService.validate(state.accessToken);
            if (result.valid) return state.accessToken;
            // token expiré - on rafraîchit
            return refreshAccessToken();
        } catch {
            return refreshAccessToken();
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
        refreshUser: refreshAccessToken,

        getValidAccessToken,

        updateAvatar: async (avatar: string): Promise<void> => {
            if (IS_DEV) {
                const current = state.user ?? DEV_USER;
                const owned = current.owned_avatar_paths ?? [DEFAULT_PROFILE_AVATAR];
                if (!owned.includes(avatar)) {
                    throw new Error('avatar_locked');
                }
                const user = { ...current, avatar };
                setState({ user, isLoading: false, error: null });
                return;
            }

            const token = await getValidAccessToken();
            if (!token) {
                throw new Error('not authenticated');
            }

            setState({ isLoading: true, error: null });
            try {
                const user = await authService.updateAvatar(token, avatar);
                if (state.accessToken && state.refreshToken) {
                    persist(user, state.accessToken, state.refreshToken, state.gameServer);
                } else {
                    localStorage.setItem(USER_KEY, JSON.stringify(user));
                }
                setState({ user, isLoading: false, error: null });
            } catch (err) {
                setState({ isLoading: false, error: (err as Error).message });
                throw err;
            }
        },

        purchaseAvatar: async (avatar: string): Promise<void> => {
            if (IS_DEV) {
                const current = state.user ?? DEV_USER;
                const owned = current.owned_avatar_paths ?? [DEFAULT_PROFILE_AVATAR];
                if (owned.includes(avatar)) return;

                const price = getProfileAvatarPrice(avatar);
                if ((current.coins ?? 0) < price) {
                    throw new Error('not_enough_coins');
                }

                const user = {
                    ...current,
                    coins: (current.coins ?? 0) - price,
                    owned_avatar_paths: [...owned, avatar],
                };
                setState({ user, isLoading: false, error: null });
                return;
            }

            const token = await getValidAccessToken();
            if (!token) {
                throw new Error('not authenticated');
            }

            setState({ isLoading: true, error: null });
            try {
                const user = await authService.purchaseAvatar(token, avatar);
                if (state.accessToken && state.refreshToken) {
                    persist(user, state.accessToken, state.refreshToken, state.gameServer);
                } else {
                    localStorage.setItem(USER_KEY, JSON.stringify(user));
                }
                setState({ user, isLoading: false, error: null });
            } catch (err) {
                setState({ isLoading: false, error: (err as Error).message });
                throw err;
            }
        },

        login: async (email: string, password: string): Promise<void> => {
            if (IS_DEV) {
                setState({ user: DEV_USER, accessToken: DEV_TOKEN, refreshToken: null, gameServer: DEV_GAME_SERVER, isAuthenticated: true, isLoading: false, error: null });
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
                setState({ user: DEV_USER, accessToken: DEV_TOKEN, refreshToken: null, gameServer: DEV_GAME_SERVER, isAuthenticated: true, isLoading: false, error: null });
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
