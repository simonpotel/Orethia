// service social - communication avec l'auth_server pour les amis et messages
function getAuthUrl(): string {
    const url = import.meta.env.VITE_AUTH_SERVER_URL as string | undefined;
    if (!url) {
        throw new Error('Missing VITE_AUTH_SERVER_URL');
    }
    return url;
}

export interface FriendUser {
    id: number;
    pseudo: string;
}

export interface FriendEntry {
    friendship_id: number;
    friend: FriendUser;
}

export interface FriendRequestEntry {
    friendship_id: number;
    from: FriendUser;
}

export interface OutgoingRequestEntry {
    friendship_id: number;
    to: FriendUser;
}

export interface FriendRequestsResult {
    incoming: FriendRequestEntry[];
    outgoing: OutgoingRequestEntry[];
}

export interface FriendMessage {
    id: number;
    body: string;
    sender_id: number;
    sender_pseudo: string;
    created_at: string;
}

export interface MessagesResult {
    friendship_id: number;
    messages: FriendMessage[];
}

// helper HTTP avec token
async function request<T>(path: string, options: RequestInit, accessToken: string): Promise<T> {
    const headers: Record<string, string> = {
        Authorization: `Bearer ${accessToken}`,
        ...(options.headers as Record<string, string> || {}),
    };
    const res = await fetch(`${getAuthUrl()}${path}`, { ...options, headers });
    if (!res.ok) {
        const data = await res.json().catch(() => ({})) as { message?: string };
        throw new Error(data.message || `HTTP ${res.status}`);
    }
    return res.json() as Promise<T>;
}

export const socialService = {
    // envoyer une demande d'ami
    sendFriendRequest: (accessToken: string, userId: number) =>
        request<{ friendship: unknown }>('/social/friends/requests', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ user_id: userId }),
        }, accessToken),

    // liste des demandes en attente (reçues et envoyées)
    listFriendRequests: (accessToken: string) =>
        request<FriendRequestsResult>('/social/friends/requests', {}, accessToken),

    // accepter une demande d'ami
    acceptFriendRequest: (accessToken: string, userId: number) =>
        request<{ success: boolean }>(`/social/friends/requests/${userId}/accept`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: '{}',
        }, accessToken),

    // supprimer un ami
    removeFriend: (accessToken: string, userId: number) =>
        request<{ success: boolean }>(`/social/friends/${userId}`, {
            method: 'DELETE',
        }, accessToken),

    // liste des amis acceptés
    listFriends: (accessToken: string) =>
        request<FriendEntry[]>('/social/friends', {}, accessToken),

    // envoyer un message à un ami
    sendMessage: (accessToken: string, userId: number, body: string) =>
        request<{ message: FriendMessage }>(`/social/friends/${userId}/messages`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ body }),
        }, accessToken),

    // liste des messages avec un ami
    listMessages: (accessToken: string, userId: number, limit: number, beforeId?: number) => {
        const params = new URLSearchParams({ limit: String(limit) });
        if (beforeId !== undefined) params.set('before_id', String(beforeId));
        return request<MessagesResult>(`/social/friends/${userId}/messages?${params}`, {}, accessToken);
    },
};
