// store d'authentification - gère l'état utilisateur et les tokens
import { authService, type SafeUser } from '@/services/authService';

const ACCESS_TOKEN_KEY = 'climatic_access_token';
const REFRESH_TOKEN_KEY = 'climatic_refresh_token';
const USER_KEY = 'climatic_user';

export interface AuthState {
    user: SafeUser | null;
    accessToken: string | null;
    refreshToken: string | null;
    isAuthenticated: boolean;
    isLoading: boolean;
    error: string | null;
}

type AuthListener = (state: AuthState) => void;

// état initial lu depuis localStorage
function loadFromStorage(): Pick<AuthState, 'user' | 'accessToken' | 'refreshToken'> {
    try {
        const accessToken = localStorage.getItem(ACCESS_TOKEN_KEY);
        const refreshToken = localStorage.getItem(REFRESH_TOKEN_KEY);
        const userRaw = localStorage.getItem(USER_KEY);
        const user = userRaw ? (JSON.parse(userRaw) as SafeUser) : null;
        return { accessToken, refreshToken, user };
    } catch {
        return { accessToken: null, refreshToken: null, user: null };
    }
}

function createAuthStore() {
    const stored = loadFromStorage();

    let state: AuthState = {
        user: stored.user,
        accessToken: stored.accessToken,
        refreshToken: stored.refreshToken,
        isAuthenticated: !!(stored.accessToken && stored.user),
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

    function persist(user: SafeUser, accessToken: string, refreshToken: string) {
        localStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
        localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
        localStorage.setItem(USER_KEY, JSON.stringify(user));
    }

    function clear() {
        localStorage.removeItem(ACCESS_TOKEN_KEY);
        localStorage.removeItem(REFRESH_TOKEN_KEY);
        localStorage.removeItem(USER_KEY);
    }

    // renouvellement automatique du token d'accès
    async function refreshAccessToken(): Promise<string | null> {
        const refreshToken = state.refreshToken;
        if (!refreshToken) return null;
        try {
            const result = await authService.refresh(refreshToken);
            persist(result.user, result.access_token, result.refresh_token);
            setState({
                user: result.user,
                accessToken: result.access_token,
                refreshToken: result.refresh_token,
                isAuthenticated: true,
                error: null,
            });
            return result.access_token;
        } catch {
            // refresh échoué - déconnexion forcée
            clear();
            setState({ user: null, accessToken: null, refreshToken: null, isAuthenticated: false, error: null });
            return null;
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
            setState({ isLoading: true, error: null });
            try {
                const result = await authService.login(email, password);
                persist(result.user, result.access_token, result.refresh_token);
                setState({
                    user: result.user,
                    accessToken: result.access_token,
                    refreshToken: result.refresh_token,
                    isAuthenticated: true,
                    isLoading: false,
                    error: null,
                });
            } catch (err) {
                setState({ isLoading: false, error: (err as Error).message });
                throw err;
            }
        },

        register: async (email: string, pseudo: string, password: string): Promise<void> => {
            setState({ isLoading: true, error: null });
            try {
                const result = await authService.register(email, pseudo, password);
                persist(result.user, result.access_token, result.refresh_token);
                setState({
                    user: result.user,
                    accessToken: result.access_token,
                    refreshToken: result.refresh_token,
                    isAuthenticated: true,
                    isLoading: false,
                    error: null,
                });
            } catch (err) {
                setState({ isLoading: false, error: (err as Error).message });
                throw err;
            }
        },

        logout: async (): Promise<void> => {
            const token = state.accessToken;
            clear();
            setState({ user: null, accessToken: null, refreshToken: null, isAuthenticated: false, error: null });
            if (token) {
                authService.logout(token).catch(() => { /* ignore erreur réseau */ });
            }
        },

        clearError: () => setState({ error: null }),

        // initialisation : valider le token stocké au démarrage
        init: async (): Promise<void> => {
            if (!state.accessToken) return;
            setState({ isLoading: true });
            try {
                const result = await authService.validate(state.accessToken);
                if (result.valid) {
                    setState({ isLoading: false, isAuthenticated: true });
                } else {
                    // tenter un refresh
                    await refreshAccessToken();
                    setState({ isLoading: false });
                }
            } catch {
                await refreshAccessToken();
                setState({ isLoading: false });
            }
        },
    };
}

export const authStore = createAuthStore();
