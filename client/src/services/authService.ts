// service d'authentification - communication avec l'auth_server
import type { ProfileAvatarOption } from '@/constants/avatars';

function getAuthUrl(): string {
    const url = import.meta.env.VITE_AUTH_SERVER_HOST as string | undefined;
    if (!url) {
        throw new Error('Missing VITE_AUTH_SERVER_HOST');
    }
    return url;
}

export interface MatchRecord {
    id: number;
    type: 'ranked' | 'unranked';
    duration_seconds: number;
    created_at: string;
    result: 'win' | 'loss';
    elo_before: number | null;
    elo_after: number | null;
}

export interface SafeUser {
    id: number;
    email: string;
    pseudo: string;
    avatar: string | null;
    coins: number;
    owned_avatar_paths: string[];
    elo: number;
    unranked_wins: number;
    unranked_losses: number;
    unranked_playtime: number;
    ranked_wins: number;
    ranked_losses: number;
    ranked_playtime: number;
    rank: number;
    recent_matches?: MatchRecord[];
    created_at: string;
}

export interface AuthResult {
    user: SafeUser;
    access_token: string;
    refresh_token: string;
    game_server?: {
        host: string;
        port: number;
        secure: boolean;
    };
}

export interface ValidateResult {
    valid: boolean;
    user_id: number;
    pseudo: string;
    avatar: string | null;
    session_id: number;
    type: string;
    expires_at: string;
}

export interface SessionListItem {
    id: number;
    label: string | null;
    user_agent: string | null;
    created_at: string;
    last_seen_at: string;
    current: boolean;
}

export interface AvatarShopPayload {
    items: ProfileAvatarOption[];
    generated_at: string;
    next_rotation_at: string;
}

// helper HTTP
async function request<T>(path: string, options: RequestInit): Promise<T> {
    const res = await fetch(`${getAuthUrl()}${path}`, options);
    if (!res.ok) {
        const data = await res.json().catch(() => ({})) as { message?: string };
        throw new Error(data.message || `HTTP ${res.status}`);
    }
    return res.json() as Promise<T>;
}

function authHeader(token: string): Record<string, string> {
    return { Authorization: `Bearer ${token}` };
}

function jsonHeaders(token?: string): Record<string, string> {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (token) headers['Authorization'] = `Bearer ${token}`;
    return headers;
}

export const authService = {
    // inscription
    register: (email: string, pseudo: string, password: string, device_label?: string) =>
        request<AuthResult>('/auth/register', {
            method: 'POST',
            headers: jsonHeaders(),
            body: JSON.stringify({ email, pseudo, password, device_label }),
        }),

    // connexion
    login: (email: string, password: string, device_label?: string) =>
        request<AuthResult>('/auth/login', {
            method: 'POST',
            headers: jsonHeaders(),
            body: JSON.stringify({ email, password, device_label }),
        }),

    // déconnexion
    logout: (accessToken: string) =>
        request<{ success: boolean }>('/auth/logout', {
            method: 'POST',
            headers: authHeader(accessToken),
        }),

    // validation d'un token
    validate: (token: string) =>
        request<ValidateResult>('/auth/validate', {
            headers: authHeader(token),
        }),

    // renouvellement du token d'accès via le refresh token
    refresh: (refreshToken: string) =>
        request<AuthResult>('/auth/refresh', {
            method: 'POST',
            headers: authHeader(refreshToken),
        }),

    // liste des sessions actives
    sessions: (accessToken: string) =>
        request<SessionListItem[]>('/auth/sessions', {
            headers: authHeader(accessToken),
        }),

    // suppression d'une session
    deleteSession: (accessToken: string, sessionId: number) =>
        request<{ success: boolean }>(`/auth/sessions/${sessionId}`, {
            method: 'DELETE',
            headers: authHeader(accessToken),
        }),

    // déconnexion de toutes les sessions
    logoutAll: (accessToken: string) =>
        request<{ success: boolean }>('/auth/logout-all', {
            method: 'POST',
            headers: authHeader(accessToken),
        }),

    updateAvatar: (accessToken: string, avatar: string) =>
        request<SafeUser>('/preferences/avatar', {
            method: 'PATCH',
            headers: jsonHeaders(accessToken),
            body: JSON.stringify({ avatar }),
        }),

    purchaseAvatar: (accessToken: string, avatar: string) =>
        request<SafeUser>('/preferences/avatar/purchase', {
            method: 'POST',
            headers: jsonHeaders(accessToken),
            body: JSON.stringify({ avatar }),
        }),

    avatarCatalog: () =>
        request<ProfileAvatarOption[]>('/shop/avatar/catalog', {
            headers: jsonHeaders(),
        }),

    avatarShop: () =>
        request<AvatarShopPayload>('/shop/avatar', {
            headers: jsonHeaders(),
        }),
};
