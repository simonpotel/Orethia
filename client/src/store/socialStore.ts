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

type FriendRemovedEvent = {
    by_user_id: number;
    removed_user_id: number;
    removed_at: string;
};

type FriendRequestRejectedEvent = {
    by_user_id: number;
    requester_user_id: number;
    rejected_at: string;
};

type FriendRequestCanceledEvent = {
    by_user_id: number;
    target_user_id: number;
    canceled_at: string;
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
    messages_by_user_id: Array<{
        user_id: number;
        messages: Array<{
            message_id: number;
            from_user_id: number;
            to_user_id: number;
            body: string;
            created_at: string;
        }>;
    }>;
};

export interface SocialState {
    connection: SocialConnectionState;
    friends: SocialFriend[];
    onlineUserIds: number[];
    searchResults: SocialUserCandidate[];
    unreadCounts: Record<number, number>;
    activeFriendId: number | null;
    chats: Record<number, PrivateChatMessage[]>;
    lastError: string | null;
}

type SocialListener = (state: SocialState) => void;

const MAX_MESSAGES_PER_CHAT = 100;
const SOCIAL_LAST_READ_KEY = 'climatic_social_last_read';

function getAuthBaseUrl(): string {
    const url = import.meta.env.VITE_AUTH_SERVER_HOST as string | undefined;
    if (!url) throw new Error('Missing VITE_AUTH_SERVER_HOST');
    return url;
}

function loadLastReadMap(): Record<number, number> {
    try {
        const raw = localStorage.getItem(SOCIAL_LAST_READ_KEY);
        if (!raw) return {};
        const parsed = JSON.parse(raw) as Record<string, number>;
        const normalized: Record<number, number> = {};
        for (const [k, v] of Object.entries(parsed)) {
            const id = Number(k);
            if (!Number.isFinite(id) || !Number.isFinite(v)) continue;
            normalized[id] = Number(v);
        }
        return normalized;
    } catch {
        return {};
    }
}

function persistLastReadMap(map: Record<number, number>): void {
    try {
        localStorage.setItem(SOCIAL_LAST_READ_KEY, JSON.stringify(map));
    } catch {
        // ignore storage failures
    }
}

function createSocialStore() {
    let socket: Socket | null = null;
    let authUnsubscribe: (() => void) | null = null;
    let state: SocialState = {
        connection: 'disconnected',
        friends: [],
        onlineUserIds: [],
        searchResults: [],
        unreadCounts: {},
        activeFriendId: null,
        chats: {},
        lastError: null,
    };
    let lastReadByFriendId: Record<number, number> = loadLastReadMap();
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

    const pushMessage = (friendId: number, msg: PrivateChatMessage): boolean => {
        const previous = state.chats[friendId] ?? [];
        if (previous.some((m) => m.id === msg.id)) {
            return false;
        }
        const next = [...previous, msg].slice(-MAX_MESSAGES_PER_CHAT);
        state.chats = { ...state.chats, [friendId]: next };
        return true;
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
            const chats = Object.fromEntries(
                (payload.messages_by_user_id ?? []).map((group) => [
                    group.user_id,
                    [...group.messages]
                        .sort((a, b) => a.message_id - b.message_id)
                        .reduce<PrivateChatMessage[]>((acc, msg) => {
                            if (acc.some((m) => m.id === msg.message_id)) return acc;
                            acc.push({
                                id: msg.message_id,
                                fromUserId: msg.from_user_id,
                                toUserId: msg.to_user_id,
                                body: msg.body,
                                createdAt: msg.created_at,
                            });
                            return acc;
                        }, []),
                ])
            ) as Record<number, PrivateChatMessage[]>;
            const unreadCounts: Record<number, number> = {};
            const me = authStore.getState().user?.id ?? 0;
            for (const [friendIdRaw, messages] of Object.entries(chats)) {
                const friendId = Number(friendIdRaw);
                const lastRead = lastReadByFriendId[friendId] ?? 0;
                unreadCounts[friendId] = messages.filter((m) => m.fromUserId !== me && m.id > lastRead).length;
            }
            setState({
                friends,
                onlineUserIds: [...new Set(payload.online_user_ids ?? [])],
                chats,
                unreadCounts,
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
            const inserted = pushMessage(friendId, {
                id: event.message_id,
                fromUserId: event.from_user_id,
                toUserId: event.to_user_id,
                body: event.body,
                createdAt: event.created_at,
            });
            const unreadCounts = { ...state.unreadCounts };
            const isIncoming = event.from_user_id !== me;
            const isActive = state.activeFriendId === friendId;
            if (inserted && isIncoming && !isActive) {
                unreadCounts[friendId] = (unreadCounts[friendId] ?? 0) + 1;
            } else if (inserted && isIncoming && isActive) {
                lastReadByFriendId[friendId] = event.message_id;
                persistLastReadMap(lastReadByFriendId);
            }
            setState({ chats: { ...state.chats }, friends: [...state.friends], unreadCounts });
        });

        socket.on('friend_removed', (event: FriendRemovedEvent) => {
            const me = authStore.getState().user?.id;
            if (!me) return;
            const friendId = event.by_user_id === me ? event.removed_user_id : event.by_user_id;
            const friends = state.friends.filter((f) => f.userId !== friendId);
            const onlineUserIds = state.onlineUserIds.filter((id) => id !== friendId);
            const unreadCounts = { ...state.unreadCounts };
            delete unreadCounts[friendId];
            const chats = { ...state.chats };
            delete chats[friendId];
            if (lastReadByFriendId[friendId] !== undefined) {
                delete lastReadByFriendId[friendId];
                persistLastReadMap(lastReadByFriendId);
            }
            const activeFriendId = state.activeFriendId === friendId ? null : state.activeFriendId;
            setState({ friends, onlineUserIds, unreadCounts, chats, activeFriendId, lastError: null });
        });

        socket.on('friend_request_rejected', (event: FriendRequestRejectedEvent) => {
            const me = authStore.getState().user?.id;
            if (!me) return;
            const otherUserId = event.by_user_id === me ? event.requester_user_id : event.by_user_id;
            const friends = state.friends.filter((f) => f.userId !== otherUserId);
            const onlineUserIds = state.onlineUserIds.filter((id) => id !== otherUserId);
            const unreadCounts = { ...state.unreadCounts };
            delete unreadCounts[otherUserId];
            const chats = { ...state.chats };
            delete chats[otherUserId];
            const activeFriendId = state.activeFriendId === otherUserId ? null : state.activeFriendId;
            setState({ friends, onlineUserIds, unreadCounts, chats, activeFriendId, lastError: null });
        });

        socket.on('friend_request_canceled', (event: FriendRequestCanceledEvent) => {
            const me = authStore.getState().user?.id;
            if (!me) return;
            const otherUserId = event.by_user_id === me ? event.target_user_id : event.by_user_id;
            const friends = state.friends.filter((f) => f.userId !== otherUserId);
            const onlineUserIds = state.onlineUserIds.filter((id) => id !== otherUserId);
            const unreadCounts = { ...state.unreadCounts };
            delete unreadCounts[otherUserId];
            const chats = { ...state.chats };
            delete chats[otherUserId];
            const activeFriendId = state.activeFriendId === otherUserId ? null : state.activeFriendId;
            setState({ friends, onlineUserIds, unreadCounts, chats, activeFriendId, lastError: null });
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
                    setState({ friends: [], onlineUserIds: [], searchResults: [], unreadCounts: {}, chats: {}, activeFriendId: null, lastError: null });
                }
            });

            const auth = authStore.getState();
            if (auth.isAuthenticated) {
                void connectSocket();
            }
        },
        setActiveFriend: (friendId: number | null) => {
            if (friendId === null) {
                setState({ activeFriendId: null });
                return;
            }
            const unreadCounts = { ...state.unreadCounts };
            delete unreadCounts[friendId];
            const messages = state.chats[friendId] ?? [];
            const lastMessageId = messages.length > 0 ? messages[messages.length - 1].id : 0;
            if (lastMessageId > 0) {
                lastReadByFriendId[friendId] = lastMessageId;
                persistLastReadMap(lastReadByFriendId);
            }
            setState({ activeFriendId: friendId, unreadCounts });
        },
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
        rejectFriendRequest: (requesterUserId: number) => {
            if (!socket || socket.disconnected) {
                setState({ lastError: 'Social socket is disconnected' });
                return;
            }
            socket.emit(
                'friend_request_reject',
                { user_id: requesterUserId },
                (ack?: SocialAck<FriendRequestRejectedEvent>) => {
                    if (!ack?.ok || !ack.event) return;
                    const friends = state.friends.filter((f) => f.userId !== requesterUserId);
                    const onlineUserIds = state.onlineUserIds.filter((id) => id !== requesterUserId);
                    const unreadCounts = { ...state.unreadCounts };
                    delete unreadCounts[requesterUserId];
                    const chats = { ...state.chats };
                    delete chats[requesterUserId];
                    const activeFriendId = state.activeFriendId === requesterUserId ? null : state.activeFriendId;
                    setState({ friends, onlineUserIds, unreadCounts, chats, activeFriendId, lastError: null });
                }
            );
        },
        cancelFriendRequest: (targetUserId: number) => {
            if (!socket || socket.disconnected) {
                setState({ lastError: 'Social socket is disconnected' });
                return;
            }
            socket.emit(
                'friend_request_cancel',
                { user_id: targetUserId },
                (ack?: SocialAck<FriendRequestCanceledEvent>) => {
                    if (!ack?.ok || !ack.event) return;
                    const friends = state.friends.filter((f) => f.userId !== targetUserId);
                    const onlineUserIds = state.onlineUserIds.filter((id) => id !== targetUserId);
                    const unreadCounts = { ...state.unreadCounts };
                    delete unreadCounts[targetUserId];
                    const chats = { ...state.chats };
                    delete chats[targetUserId];
                    const activeFriendId = state.activeFriendId === targetUserId ? null : state.activeFriendId;
                    setState({ friends, onlineUserIds, unreadCounts, chats, activeFriendId, lastError: null });
                }
            );
        },
        removeFriend: (friendUserId: number) => {
            if (!socket || socket.disconnected) {
                setState({ lastError: 'Social socket is disconnected' });
                return;
            }
            socket.emit(
                'friend_remove',
                { user_id: friendUserId },
                (ack?: SocialAck<FriendRemovedEvent>) => {
                    if (!ack?.ok || !ack.event) return;
                    const friends = state.friends.filter((f) => f.userId !== friendUserId);
                    const onlineUserIds = state.onlineUserIds.filter((id) => id !== friendUserId);
                    const unreadCounts = { ...state.unreadCounts };
                    delete unreadCounts[friendUserId];
                    const chats = { ...state.chats };
                    delete chats[friendUserId];
                    if (lastReadByFriendId[friendUserId] !== undefined) {
                        delete lastReadByFriendId[friendUserId];
                        persistLastReadMap(lastReadByFriendId);
                    }
                    const activeFriendId = state.activeFriendId === friendUserId ? null : state.activeFriendId;
                    setState({ friends, onlineUserIds, unreadCounts, chats, activeFriendId, lastError: null });
                }
            );
        },
    };
}

export const socialStore = createSocialStore();
