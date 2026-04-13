import { io, type Socket } from 'socket.io-client';
import { authStore } from '@/store/authStore';

export type SocialConnectionState = 'disconnected' | 'connecting' | 'connected';

export type SocialFriend = {
    userId: number;
    pseudo: string;
    status: 'pending_in' | 'pending_out' | 'accepted' | 'blocked';
    lastEventAt: string;
};

export type PrivateChatMessage = {
    id: number;
    fromUserId: number;
    toUserId: number;
    body: string;
    createdAt: string;
};

export type SocialUserCandidate = {
    userId: number;
    pseudo: string;
};

type FriendRequestEvent = {
    friendship_id: number;
    from_user_id: number;
    to_user_id: number;
    requested_by: number;
    status: 'pending' | 'accepted' | 'blocked';
    created_at: string;
};

type PrivateMessageEvent = {
    friendship_id: number;
    message_id: number;
    from_user_id: number;
    to_user_id: number;
    body: string;
    created_at: string;
};

type SocialAck<TEvent> = {
    ok: true;
    event: TEvent;
};

type SocialSyncPayload = {
    friends: Array<{
        user_id: number;
        pseudo: string;
        status: SocialFriend['status'];
        last_event_at: string;
    }>;
    online_user_ids: number[];
};

export interface SocialState {
    connection: SocialConnectionState;
    friends: SocialFriend[];
    onlineUserIds: number[];
    searchResults: SocialUserCandidate[];
    activeFriendId: number | null;
    chats: Record<number, PrivateChatMessage[]>;
    lastError: string | null;
}

type SocialListener = (state: SocialState) => void;

const MAX_MESSAGES_PER_CHAT = 100;

function getAuthBaseUrl(): string {
    const url = import.meta.env.VITE_AUTH_SERVER_HOST as string | undefined;
    if (!url) throw new Error('Missing VITE_AUTH_SERVER_HOST');
    return url;
}

function createSocialStore() {
    let socket: Socket | null = null;
    let authUnsubscribe: (() => void) | null = null;
    let state: SocialState = {
        connection: 'disconnected',
        friends: [],
        onlineUserIds: [],
        searchResults: [],
        activeFriendId: null,
        chats: {},
        lastError: null,
    };
    const listeners = new Set<SocialListener>();

    const notify = () => listeners.forEach((listener) => listener(state));
    const setState = (patch: Partial<SocialState>) => {
        state = { ...state, ...patch };
        notify();
    };

    const upsertFriend = (friendId: number, status: SocialFriend['status'], at: string) => {
        const current = state.friends.find((f) => f.userId === friendId);
        if (current) {
            current.status = status;
            current.lastEventAt = at;
        } else {
            state.friends.push({
                userId: friendId,
                pseudo: `User #${friendId}`,
                status,
                lastEventAt: at,
            });
        }
        state.friends = [...state.friends].sort((a, b) => b.lastEventAt.localeCompare(a.lastEventAt));
    };

    const pushMessage = (friendId: number, msg: PrivateChatMessage) => {
        const previous = state.chats[friendId] ?? [];
        const next = [...previous, msg].slice(-MAX_MESSAGES_PER_CHAT);
        state.chats = { ...state.chats, [friendId]: next };
    };

    const disconnectSocket = () => {
        if (!socket) return;
        socket.removeAllListeners();
        socket.disconnect();
        socket = null;
        setState({ connection: 'disconnected' });
    };

    const connectSocket = async () => {
        if (socket?.connected || state.connection === 'connecting') return;

        const token = await authStore.getValidAccessToken();
        if (!token) {
            setState({ connection: 'disconnected' });
            return;
        }

        setState({ connection: 'connecting', lastError: null });
        socket = io(`${getAuthBaseUrl()}/social`, {
            transports: ['websocket'],
            reconnection: true,
            reconnectionAttempts: Infinity,
            reconnectionDelay: 1000,
            reconnectionDelayMax: 8000,
            timeout: 10000,
            auth: { token },
        });

        socket.on('connect', () => setState({ connection: 'connected', lastError: null }));
        socket.on('disconnect', () => setState({ connection: 'disconnected' }));
        socket.on('social_ready', () => setState({ connection: 'connected' }));
        socket.on('social_sync', (payload: SocialSyncPayload) => {
            const friends = [...(payload.friends ?? [])]
                .map((f) => ({
                    userId: f.user_id,
                    pseudo: f.pseudo,
                    status: f.status,
                    lastEventAt: f.last_event_at,
                }))
                .sort((a, b) => b.lastEventAt.localeCompare(a.lastEventAt));
            const activeFriendId = state.activeFriendId && friends.some((f) => f.userId === state.activeFriendId)
                ? state.activeFriendId
                : null;
            setState({
                friends,
                onlineUserIds: [...new Set(payload.online_user_ids ?? [])],
                activeFriendId,
                lastError: null,
            });
        });
        socket.on('social_presence', (payload: { user_id: number; is_online: boolean }) => {
            const set = new Set(state.onlineUserIds);
            if (payload.is_online) set.add(payload.user_id);
            else set.delete(payload.user_id);
            setState({ onlineUserIds: [...set] });
        });
        socket.on('exception', (payload: { message?: string | string[] }) => {
            const messageRaw = payload?.message;
            const message = Array.isArray(messageRaw) ? messageRaw.join(', ') : messageRaw;
            setState({ lastError: message || 'Social websocket error' });
        });
        socket.on('connect_error', async (err: Error) => {
            const freshToken = await authStore.getValidAccessToken();
            if (freshToken && socket) {
                socket.auth = { token: freshToken };
            }
            setState({ connection: 'disconnected', lastError: err.message });
        });

        socket.on('friend_request', (event: FriendRequestEvent) => {
            const me = authStore.getState().user?.id;
            if (!me) return;
            const friendId = event.from_user_id === me ? event.to_user_id : event.from_user_id;
            const status: SocialFriend['status'] =
                event.status === 'accepted'
                    ? 'accepted'
                    : event.status === 'blocked'
                        ? 'blocked'
                        : event.from_user_id === me
                            ? 'pending_out'
                            : 'pending_in';

            upsertFriend(friendId, status, event.created_at);
            setState({ friends: [...state.friends] });
        });

        socket.on('private_message', (event: PrivateMessageEvent) => {
            const me = authStore.getState().user?.id;
            if (!me) return;

            const friendId = event.from_user_id === me ? event.to_user_id : event.from_user_id;
            upsertFriend(friendId, 'accepted', event.created_at);
            pushMessage(friendId, {
                id: event.message_id,
                fromUserId: event.from_user_id,
                toUserId: event.to_user_id,
                body: event.body,
                createdAt: event.created_at,
            });
            setState({ chats: { ...state.chats }, friends: [...state.friends] });
        });
    };

    return {
        getState: () => state,
        subscribe: (listener: SocialListener) => {
            listeners.add(listener);
            return () => {
                listeners.delete(listener);
            };
        },
        init: () => {
            if (authUnsubscribe) return;
            authUnsubscribe = authStore.subscribe((authState) => {
                if (authState.isAuthenticated) {
                    void connectSocket();
                } else {
                    disconnectSocket();
                    setState({ friends: [], onlineUserIds: [], searchResults: [], chats: {}, activeFriendId: null, lastError: null });
                }
            });

            const auth = authStore.getState();
            if (auth.isAuthenticated) {
                void connectSocket();
            }
        },
        setActiveFriend: (friendId: number | null) => setState({ activeFriendId: friendId }),
        sendFriendRequest: (targetPseudo: string) => {
            if (!socket || socket.disconnected) {
                setState({ lastError: 'Social socket is disconnected' });
                return;
            }
            const pseudo = targetPseudo.trim();
            if (!pseudo) {
                setState({ lastError: 'Pseudo is required' });
                return;
            }
            socket.emit(
                'friend_request',
                { pseudo },
                (ack?: SocialAck<FriendRequestEvent>) => {
                    if (!ack?.ok || !ack.event) return;
                    const me = authStore.getState().user?.id;
                    if (!me) return;
                    const event = ack.event;
                    const friendId = event.from_user_id === me ? event.to_user_id : event.from_user_id;
                    const status: SocialFriend['status'] =
                        event.status === 'accepted'
                            ? 'accepted'
                            : event.status === 'blocked'
                                ? 'blocked'
                                : event.from_user_id === me
                                    ? 'pending_out'
                                    : 'pending_in';

                    upsertFriend(friendId, status, event.created_at);
                    setState({ friends: [...state.friends], searchResults: [], lastError: null });
                }
            );
        },
        searchUsers: (query: string) => {
            const normalized = query.trim();
            if (normalized.length < 2) {
                setState({ searchResults: [] });
                return;
            }
            if (!socket || socket.disconnected) {
                setState({ lastError: 'Social socket is disconnected' });
                return;
            }
            socket.emit(
                'friend_search',
                { query: normalized, limit: 10 },
                (ack?: SocialAck<Array<{ user_id: number; pseudo: string }>>) => {
                    const candidates = (ack?.event ?? []).map((user) => ({
                        userId: user.user_id,
                        pseudo: user.pseudo,
                    }));
                    setState({ searchResults: candidates, lastError: null });
                }
            );
        },
        sendPrivateMessage: (targetUserId: number, body: string) => {
            const trimmed = body.trim();
            if (!trimmed) return;
            if (!socket || socket.disconnected) {
                setState({ lastError: 'Social socket is disconnected' });
                return;
            }
            socket.emit(
                'private_message',
                { to_user_id: targetUserId, body: trimmed },
                () => setState({ lastError: null })
            );
        },
        acceptFriendRequest: (requesterUserId: number) => {
            if (!socket || socket.disconnected) {
                setState({ lastError: 'Social socket is disconnected' });
                return;
            }
            socket.emit(
                'friend_request_accept',
                { user_id: requesterUserId },
                (ack?: SocialAck<FriendRequestEvent>) => {
                    if (!ack?.ok || !ack.event) return;
                    const me = authStore.getState().user?.id;
                    if (!me) return;
                    const event = ack.event;
                    const friendId = event.from_user_id === me ? event.to_user_id : event.from_user_id;
                    upsertFriend(friendId, 'accepted', event.created_at);
                    setState({ friends: [...state.friends], lastError: null });
                }
            );
        },
    };
}

export const socialStore = createSocialStore();
