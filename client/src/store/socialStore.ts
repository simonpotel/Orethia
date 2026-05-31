import { io, type Socket } from 'socket.io-client';
import { authStore, FAKE_DEV_FRIENDS } from '@/store/authStore';
import { PrivateMessageQueue } from '@/store/privateMessageQueue';
import { readAckError, type PrivateMessageEvent, type SocialAck } from '@/store/socialProtocol';
import { DEFAULT_PROFILE_AVATAR } from '@/constants/avatars';

export type SocialConnectionState = 'disconnected' | 'connecting' | 'connected';

export type SocialFriend = {
    userId: number;
    pseudo: string;
    avatar: string;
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
    avatar: string;
};

type SocialUserPayload = {
    user_id?: number;
    userId?: number;
    pseudo?: string;
    avatar?: string | null;
};

type FriendRequestEvent = {
    friendship_id: number;
    from_user_id: number;
    from_user_pseudo?: string;
    to_user_id: number;
    to_user_pseudo?: string;
    from_user?: SocialUserPayload;
    to_user?: SocialUserPayload;
    requested_by: number;
    status: 'pending' | 'accepted' | 'blocked';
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

type SocialSyncPayload = {
    friends: Array<{
        user_id: number;
        pseudo: string;
        avatar?: string | null;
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
    unread_counts: Record<number, number>;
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

function normalizeAvatar(avatar?: string | null): string {
    return avatar || DEFAULT_PROFILE_AVATAR;
}

function getRequestFriendProfile(event: FriendRequestEvent, currentUserId: number): { pseudo?: string; avatar?: string } {
    const friendPayload = event.from_user_id === currentUserId ? event.to_user : event.from_user;
    const fallbackPseudo = event.from_user_id === currentUserId ? event.to_user_pseudo : event.from_user_pseudo;
    return {
        pseudo: friendPayload?.pseudo || fallbackPseudo,
        avatar: friendPayload?.avatar || undefined,
    };
}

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

    const adjustDevState = (s: SocialState): SocialState => {
        const currentUser = authStore.getState().user;
        if (currentUser && currentUser.pseudo.toLowerCase() === 'dev') {
            const friends = [...s.friends];
            const onlineUserIds = [...s.onlineUserIds];
            
            FAKE_DEV_FRIENDS.forEach(ff => {
                if (!friends.some(f => f.userId === ff.userId)) {
                    friends.push(ff);
                }
                if (!onlineUserIds.includes(ff.userId)) {
                    onlineUserIds.push(ff.userId);
                }
            });
            
            return {
                ...s,
                friends,
                onlineUserIds,
            };
        }
        return s;
    };

    let socket: Socket | null = null;
    let authUnsubscribe: (() => void) | null = null;
    let state: SocialState = adjustDevState({
        connection: 'disconnected',
        friends: [],
        onlineUserIds: [],
        searchResults: [],
        unreadCounts: {},
        activeFriendId: null,
        chats: {},
        lastError: null,
    });
    let lastReadByFriendId: Record<number, number> = loadLastReadMap();
    let privateMessageQueue: PrivateMessageQueue | null = null;
    const listeners = new Set<SocialListener>();

    const notify = () => listeners.forEach((listener) => listener(state));
    const setState = (patch: Partial<SocialState>) => {
        state = adjustDevState({ ...state, ...patch });
        notify();
    };

    const upsertFriend = (
        friendId: number,
        status: SocialFriend['status'],
        at: string,
        profile: { pseudo?: string; avatar?: string | null } = {},
    ) => {
        const current = state.friends.find((f) => f.userId === friendId);
        if (current) {
            if (profile.pseudo) current.pseudo = profile.pseudo;
            if (profile.avatar) current.avatar = normalizeAvatar(profile.avatar);
            current.status = status;
            current.lastEventAt = at;
        } else {
            state.friends.push({
                userId: friendId,
                pseudo: profile.pseudo || `User #${friendId}`,
                avatar: normalizeAvatar(profile.avatar),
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

        // Si on a déjà un socket (déconnecté mais persistant), on le ferme
        if (socket) {
            socket.disconnect();
            socket.removeAllListeners();
        }

        socket = io(`${getAuthBaseUrl()}/social`, {
            transports: ['websocket'],
            reconnection: true,
            reconnectionAttempts: Infinity,
            reconnectionDelay: 1000,
            reconnectionDelayMax: 8000,
            timeout: 10000,
            auth: { token },
        });

        socket.on('connect', () => {
            setState({ connection: 'connected', lastError: null });
            privateMessageQueue?.flush();
        });
        socket.on('disconnect', () => {
            setState({ connection: 'disconnected' });
        });
        socket.on('social_ready', () => {
            setState({ connection: 'connected' });
            privateMessageQueue?.flush();
        });
        socket.on('social_sync', (payload: SocialSyncPayload) => {
            const friends = (payload.friends ?? []).map((f) => ({
                userId: f.user_id,
                pseudo: f.pseudo,
                avatar: normalizeAvatar(f.avatar),
                status: f.status,
                lastEventAt: f.last_event_at,
            }));

            const chats = { ...state.chats };
            (payload.messages_by_user_id ?? []).forEach(({ user_id, messages }) => {
                chats[user_id] = (messages ?? []).map((m) => ({
                    id: m.message_id,
                    fromUserId: m.from_user_id,
                    toUserId: m.to_user_id,
                    body: m.body,
                    createdAt: m.created_at,
                }));
            });

            const unreadCounts = { ...payload.unread_counts };

            const onlineUserIds = [...new Set(payload.online_user_ids ?? [])];
            const activeFriendId = state.activeFriendId;

            setState({
                friends,
                onlineUserIds,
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

            upsertFriend(friendId, status, event.created_at, getRequestFriendProfile(event, me));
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
                if (socket && socket.connected) {
                    socket.emit('friend_mark_as_read', { friend_id: friendId });
                }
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

        socket.on('lobby_invite', (_event: { from_user_id: number; to_user_id: number; lobby_id: number; message?: string }) => {
            // We NO LONGER increment unread count here.
            // The server sends BOTH a 'lobby_invite' event AND a 'private_message' event.
            // The 'private_message' listener will handle the unread count increment.
        });
    };

    privateMessageQueue = new PrivateMessageQueue({
        getSocket: () => socket,
        onError: (lastError) => setState({ lastError }),
        onReconnectNeeded: () => void connectSocket(),
    });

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
            setState({ activeFriendId: friendId });
            if (friendId) {
                // decrement or reset unread count when opening chat
                const unreadCounts = { ...state.unreadCounts };
                unreadCounts[friendId] = 0;
                setState({ unreadCounts });
                // notify server that we read the conversation
                if (socket && socket.connected) {
                    socket.emit('friend_mark_as_read', { friend_id: friendId });
                }
            }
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
                    const error = readAckError(ack, 'Friend request failed');
                    if (error) {
                        setState({ lastError: error });
                        return;
                    }
                    if (!ack?.ok || !ack.event) {
                        setState({ lastError: 'Friend request failed' });
                        return;
                    }
                    const me = authStore.getState().user?.id;
                    if (!me) return;
                    const event = ack.event;
                    const friendId = event.from_user_id === me ? event.to_user_id : event.from_user_id;
                    const profile = getRequestFriendProfile(event, me);
                    profile.pseudo = profile.pseudo || state.searchResults.find((candidate) => candidate.userId === friendId)?.pseudo;
                    const status: SocialFriend['status'] =
                        event.status === 'accepted'
                            ? 'accepted'
                            : event.status === 'blocked'
                                ? 'blocked'
                                : event.from_user_id === me
                                    ? 'pending_out'
                                    : 'pending_in';

                    upsertFriend(friendId, status, event.created_at, profile);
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
                (ack?: any) => {
                    const error = readAckError(ack, 'Friend search failed');
                    if (error) {
                        setState({ searchResults: [], lastError: error });
                        return;
                    }
                    const data = Array.isArray(ack) ? ack : (ack?.event || []);
                    const candidates = data.map((user: any) => ({
                        userId: user.user_id || user.userId,
                        pseudo: user.pseudo,
                        avatar: normalizeAvatar(user.avatar),
                    }));
                    setState({ searchResults: candidates, lastError: null });
                }
            );
        },
        sendPrivateMessage: (targetUserId: number, body: string) => {
            const trimmed = body.trim();
            if (!trimmed) return;

            const currentUser = authStore.getState().user;
            const isFakeFriend = targetUserId >= 9901 && targetUserId <= 9905;

            if (isFakeFriend && currentUser) {
                const userMsg: PrivateChatMessage = {
                    id: Math.floor(Math.random() * 1000000),
                    fromUserId: currentUser.id,
                    toUserId: targetUserId,
                    body: trimmed,
                    createdAt: new Date().toISOString(),
                };

                const chats = { ...state.chats };
                chats[targetUserId] = [...(chats[targetUserId] ?? []), userMsg];
                setState({ chats });

                const friend = FAKE_DEV_FRIENDS.find(ff => ff.userId === targetUserId);
                const friendName = friend?.pseudo ?? 'Friend';

                const replies: Record<string, string[]> = {
                    VALTOR: [
                        "By the gold of Orethia, your message is received! Let us prepare for battle!",
                        "The winds of combat are howling. Are you ready to queue up for a Ranked match?",
                        "I am sharpening my axes. Orethia will tremble before our might!",
                        "An excellent plan. Summon me when the lobby is ready."
                    ],
                    AURELIA: [
                        "My healing spells are at your disposal, champion. Do you require support?",
                        "The light of the crystals shines upon our alliance.",
                        "Rest and recover. Our next victory is just around the corner.",
                        "I am ready. Shall we test our skills in the arena?"
                    ],
                    TIDEBREAK: [
                        "The tides of fortune favor the bold. Let's conquer the leaderboard!",
                        "I can hear the waves calling. A storm is coming!",
                        "Keep your focus. The enemy is cunning, but we are stronger.",
                        "Haha! That's the spirit of a true Orethian warrior!"
                    ],
                    MISTRAL: [
                        "Whispers in the wind speak of your legends. Let's fight!",
                        "Swift as the gale, we shall strike them down.",
                        "Are you seeing the leaderboard today? VALTOR is getting ahead!",
                        "I'm online and ready. Send me an invite when you're set."
                    ],
                    EMBER: [
                        "A fire burns in our souls. Ready to strike!",
                        "Let's burn their defenses to ashes!",
                        "My spells are fully charged. What is our strategy?",
                        "Victory belongs to those who dare to spark the flame!"
                    ]
                };

                const pool = replies[friendName] || ["For Orethia!"];
                const replyText = pool[Math.floor(Math.random() * pool.length)];

                setTimeout(() => {
                    const replyMsg: PrivateChatMessage = {
                        id: Math.floor(Math.random() * 1000000),
                        fromUserId: targetUserId,
                        toUserId: currentUser.id,
                        body: replyText,
                        createdAt: new Date().toISOString(),
                    };

                    const updatedChats = { ...state.chats };
                    updatedChats[targetUserId] = [...(updatedChats[targetUserId] ?? []), replyMsg];

                    const unreadCounts = { ...state.unreadCounts };
                    if (state.activeFriendId !== targetUserId) {
                        unreadCounts[targetUserId] = (unreadCounts[targetUserId] ?? 0) + 1;
                    }

                    setState({ chats: updatedChats, unreadCounts });
                }, 1000);

                return;
            }

            if (!socket || socket.disconnected) {
                privateMessageQueue?.enqueue(targetUserId, trimmed);
                setState({ lastError: 'Private message queued until social socket reconnects' });
                void connectSocket();
                return;
            }
            privateMessageQueue?.enqueue(targetUserId, trimmed);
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
                    upsertFriend(friendId, 'accepted', event.created_at, getRequestFriendProfile(event, me));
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
                    const error = readAckError(ack, 'Friend request cancel failed');
                    if (error) {
                        setState({ lastError: error });
                        return;
                    }
                    if (!ack?.ok || !ack.event) {
                        setState({ lastError: 'Friend request cancel failed' });
                        return;
                    }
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
        inviteToLobby: (targetUserId: number, lobbyId: number, lobbyCode: string, message?: string): Promise<boolean> => {
            const currentUser = authStore.getState().user;
            const trimmedCode = lobbyCode.trim().toUpperCase();
            const trimmedMessage = message?.replace(/:/g, ' ').trim();
            const inviteBody = `[LOBBY_INVITE]:${lobbyId}:${trimmedCode}${trimmedMessage ? `:${trimmedMessage}` : ''}`;
            const isFakeFriend = targetUserId >= 9901 && targetUserId <= 9910;

            if (isFakeFriend && currentUser) {
                const msg: PrivateChatMessage = {
                    id: Math.floor(Math.random() * 1000000),
                    fromUserId: currentUser.id,
                    toUserId: targetUserId,
                    body: inviteBody,
                    createdAt: new Date().toISOString(),
                };
                pushMessage(targetUserId, msg);
                setState({ chats: { ...state.chats }, friends: [...state.friends], lastError: null });
                return Promise.resolve(true);
            }

            if (!socket || socket.disconnected) {
                setState({ lastError: 'Social socket is disconnected' });
                void connectSocket();
                return Promise.resolve(false);
            }

            const payload: any = { to_user_id: targetUserId, lobby_id: lobbyId };
            if (trimmedCode.length === 6) payload.lobby_code = trimmedCode;
            if (trimmedMessage) payload.message = trimmedMessage;

            return new Promise<boolean>((resolve) => {
                const timeout = window.setTimeout(() => {
                    setState({ lastError: 'Lobby invite timed out' });
                    resolve(false);
                }, 10000);

                socket!.emit('lobby_invite', payload, (ack?: SocialAck<any>) => {
                    window.clearTimeout(timeout);
                    const error = readAckError(ack, 'Lobby invite failed');
                    if (error) {
                        setState({ lastError: error });
                        resolve(false);
                        return;
                    }
                    if (!ack?.ok) {
                        setState({ lastError: 'Lobby invite failed' });
                        resolve(false);
                        return;
                    }
                    setState({ lastError: null });
                    resolve(true);
                });
            });
        },
    };
}

export const socialStore = createSocialStore();
