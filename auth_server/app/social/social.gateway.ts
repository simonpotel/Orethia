import {
    ConnectedSocket,
    MessageBody,
    OnGatewayConnection,
    OnGatewayDisconnect,
    SubscribeMessage,
    WebSocketGateway,
    WebSocketServer,
} from '@nestjs/websockets';
import { Ack } from '@nestjs/websockets/decorators/ack.decorator';
import { UsePipes, ValidationPipe } from '@nestjs/common';
import { Server, Socket } from 'socket.io';
import { AuthService } from '../auth/auth.service';
import { FriendMarkAsReadDto, FriendRemoveDto, FriendRequestAcceptDto, FriendRequestCancelDto, FriendRequestDto, FriendRequestRejectDto, FriendSearchDto, LobbyInviteDto, PrivateMessageDto } from '../dto/social.dto';
import { SocialService } from './social.service';
import { FriendRemovedEvent, FriendRequestCanceledEvent, FriendRequestEvent, FriendRequestRejectedEvent, PrivateMessageEvent, SocialAck, SocialPresenceEvent, SocialSearchResult } from '../types/social-event.type';

type SocialSocketData = { userId: number };
type SocialSocket = Socket<any, any, any, SocialSocketData>;
type CachedPrivateMessageEvent = {
    event: PrivateMessageEvent;
    expiresAt: number;
};

const PRIVATE_MESSAGE_CACHE_TTL_MS = 5 * 60 * 1000;

@WebSocketGateway({
    namespace: '/social',
    cors: { origin: true, credentials: false },
})
export class SocialGateway implements OnGatewayConnection, OnGatewayDisconnect {
    @WebSocketServer()
    server: Server;

    private readonly connectedSocketsByUser = new Map<number, Set<string>>();
    private readonly privateMessageEventsByClientId = new Map<string, CachedPrivateMessageEvent>();
    private readonly pendingPrivateMessagesByClientId = new Map<string, Promise<PrivateMessageEvent>>();

    constructor(
        private readonly authService: AuthService,
        private readonly socialService: SocialService
    ) { }

    async handleConnection(client: SocialSocket): Promise<void> {
        const token = this.extractToken(client);
        if (!token) {
            client.disconnect(true);
            return;
        }

        const validated = await this.authService.validate(token);
        if (!validated.valid) {
            client.disconnect(true);
            return;
        }

        client.data.userId = validated.user_id;
        const room = this.userRoom(validated.user_id);
        client.join(room);

        const set = this.connectedSocketsByUser.get(validated.user_id) ?? new Set<string>();
        set.add(client.id);
        this.connectedSocketsByUser.set(validated.user_id, set);

        client.emit('social_ready', { user_id: validated.user_id, connected_at: new Date().toISOString() });
        const sync = await this.socialService.buildSocialSync(validated.user_id);
        sync.online_user_ids = sync.friends
            .map((friend) => friend.user_id)
            .filter((id) => this.connectedSocketsByUser.has(id));
        client.emit('social_sync', sync);
        await this.broadcastPresence(validated.user_id, true);
    }

    async handleDisconnect(client: SocialSocket): Promise<void> {
        const userId = client.data.userId;
        if (!userId) return;

        const set = this.connectedSocketsByUser.get(userId);
        if (!set) return;

        set.delete(client.id);
        if (set.size === 0) {
            this.connectedSocketsByUser.delete(userId);
            await this.broadcastPresence(userId, false);
        }
    }

    @UsePipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }))
    @SubscribeMessage('friend_request')
    async onFriendRequest(
        @ConnectedSocket() client: SocialSocket,
        @MessageBody() payload: FriendRequestDto
    ): Promise<SocialAck<FriendRequestEvent>> {
        try {
            const fromUserId = client.data.userId;
            const event = await this.socialService.createFriendRequest(fromUserId, payload.pseudo);

            this.server.to(this.userRoom(event.from_user_id)).emit('friend_request', event);
            this.server.to(this.userRoom(event.to_user_id)).emit('friend_request', event);

            return { ok: true, event };
        } catch (error) {
            return { ok: false, error: this.getErrorMessage(error) };
        }
    }

    @UsePipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }))
    @SubscribeMessage('friend_search')
    async onFriendSearch(
        @ConnectedSocket() client: SocialSocket,
        @MessageBody() payload: FriendSearchDto
    ): Promise<SocialSearchResult[] | SocialAck<SocialSearchResult[]>> {
        try {
            const fromUserId = client.data.userId;
            const event = await this.socialService.searchUsers(fromUserId, payload.query, payload.limit ?? 10);
            return event;
        } catch (error) {
            return { ok: false, error: this.getErrorMessage(error) };
        }
    }

    @UsePipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }))
    @SubscribeMessage('private_message')
    async onPrivateMessage(
        @ConnectedSocket() client: SocialSocket,
        @MessageBody() payload: PrivateMessageDto,
        @Ack() ack?: (response: SocialAck<PrivateMessageEvent>) => void
    ): Promise<void> {
        try {
            const fromUserId = client.data.userId;
            const clientMessageId = this.normalizeClientMessageId(payload.client_message_id);
            const cacheKey = clientMessageId ? this.privateMessageCacheKey(fromUserId, clientMessageId) : null;
            if (cacheKey) {
                const cached = this.getCachedPrivateMessage(cacheKey);
                if (cached) {
                    ack?.({ ok: true, event: cached });
                    return;
                }

                const pending = this.pendingPrivateMessagesByClientId.get(cacheKey);
                if (pending) {
                    const event = await pending;
                    ack?.({ ok: true, event });
                    return;
                }
            }

            const sendPromise = this.socialService.sendPrivateMessage(fromUserId, payload.to_user_id, payload.body);
            if (cacheKey) {
                this.pendingPrivateMessagesByClientId.set(cacheKey, sendPromise);
            }

            const event = await sendPromise;
            if (cacheKey) {
                this.pendingPrivateMessagesByClientId.delete(cacheKey);
                this.privateMessageEventsByClientId.set(cacheKey, {
                    event,
                    expiresAt: Date.now() + PRIVATE_MESSAGE_CACHE_TTL_MS,
                });
                this.prunePrivateMessageCache();
            }

            this.server.to(this.userRoom(event.from_user_id)).emit('private_message', event);
            this.server.to(this.userRoom(event.to_user_id)).emit('private_message', event);

            ack?.({ ok: true, event });
        } catch (error) {
            const fromUserId = client.data.userId;
            const clientMessageId = this.normalizeClientMessageId(payload.client_message_id);
            if (clientMessageId) {
                this.pendingPrivateMessagesByClientId.delete(this.privateMessageCacheKey(fromUserId, clientMessageId));
            }
            ack?.({ ok: false, error: this.getErrorMessage(error) });
        }
    }

    @UsePipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }))
    @SubscribeMessage('friend_request_accept')
    async onFriendRequestAccept(
        @ConnectedSocket() client: SocialSocket,
        @MessageBody() payload: FriendRequestAcceptDto
    ): Promise<SocialAck<FriendRequestEvent>> {
        const currentUserId = client.data.userId;
        const event = await this.socialService.acceptFriendRequest(currentUserId, payload.user_id);

        this.server.to(this.userRoom(event.from_user_id)).emit('friend_request', event);
        this.server.to(this.userRoom(event.to_user_id)).emit('friend_request', event);

        return { ok: true, event };
    }

    @UsePipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }))
    @SubscribeMessage('friend_request_reject')
    async onFriendRequestReject(
        @ConnectedSocket() client: SocialSocket,
        @MessageBody() payload: FriendRequestRejectDto
    ): Promise<SocialAck<FriendRequestRejectedEvent>> {
        const currentUserId = client.data.userId;
        const event = await this.socialService.rejectFriendRequest(currentUserId, payload.user_id);

        this.server.to(this.userRoom(currentUserId)).emit('friend_request_rejected', event);
        this.server.to(this.userRoom(payload.user_id)).emit('friend_request_rejected', event);
        await this.broadcastPresence(payload.user_id, this.connectedSocketsByUser.has(payload.user_id));
        await this.broadcastPresence(currentUserId, this.connectedSocketsByUser.has(currentUserId));

        return { ok: true, event };
    }

    @UsePipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }))
    @SubscribeMessage('friend_request_cancel')
    async onFriendRequestCancel(
        @ConnectedSocket() client: SocialSocket,
        @MessageBody() payload: FriendRequestCancelDto
    ): Promise<SocialAck<FriendRequestCanceledEvent>> {
        try {
            const currentUserId = client.data.userId;
            const event = await this.socialService.cancelFriendRequest(currentUserId, payload.user_id);

            this.server.to(this.userRoom(currentUserId)).emit('friend_request_canceled', event);
            this.server.to(this.userRoom(payload.user_id)).emit('friend_request_canceled', event);

            return { ok: true, event };
        } catch (error) {
            return { ok: false, error: this.getErrorMessage(error) };
        }
    }


    @UsePipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }))
    @SubscribeMessage('friend_remove')
    async onFriendRemove(
        @ConnectedSocket() client: SocialSocket,
        @MessageBody() payload: FriendRemoveDto
    ): Promise<SocialAck<FriendRemovedEvent>> {
        const currentUserId = client.data.userId;
        const event = await this.socialService.removeFriend(currentUserId, payload.user_id);

        this.server.to(this.userRoom(currentUserId)).emit('friend_removed', event);
        this.server.to(this.userRoom(payload.user_id)).emit('friend_removed', event);
        await this.broadcastPresence(payload.user_id, this.connectedSocketsByUser.has(payload.user_id));
        await this.broadcastPresence(currentUserId, this.connectedSocketsByUser.has(currentUserId));

        return { ok: true, event };
    }

    @UsePipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }))
    @SubscribeMessage('friend_mark_as_read')
    async onFriendMarkAsRead(
        @ConnectedSocket() client: SocialSocket,
        @MessageBody() payload: FriendMarkAsReadDto
    ): Promise<void> {
        const userId = client.data.userId;
        await this.socialService.markAsRead(userId, payload.friend_id);
    }

    @UsePipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }))
    @SubscribeMessage('lobby_invite')
    async onLobbyInvite(
        @ConnectedSocket() client: SocialSocket,
        @MessageBody() payload: LobbyInviteDto
    ): Promise<SocialAck<any>> {
        try {
            const fromUserId = client.data.userId;
        
        // On vérifie si ils sont amis
        const isFriend = await this.socialService.areFriends(fromUserId, payload.to_user_id);
        if (!isFriend) {
            return { ok: false, error: 'Not friends' };
        }

        // Persist as a message for history
            const safeMessage = payload.message?.replace(/:/g, ' ').trim();
            const inviteBody = `[LOBBY_INVITE]:${payload.lobby_id}:${payload.lobby_code || ''}${safeMessage ? `:${safeMessage}` : ''}`;
        const msgEvent = await this.socialService.sendPrivateMessage(fromUserId, payload.to_user_id, inviteBody);

        const event = {
            ...msgEvent,
            lobby_id: payload.lobby_id,
            from_user_id: fromUserId,
            to_user_id: payload.to_user_id,
            timestamp: msgEvent.created_at
        };

        // Emit specialized event
        this.server.to(this.userRoom(payload.to_user_id)).emit('lobby_invite', event);
        this.server.to(this.userRoom(fromUserId)).emit('lobby_invite', event);

        // Also emit as a regular private message so it appears in chat immediately
        this.server.to(this.userRoom(payload.to_user_id)).emit('private_message', msgEvent);
        this.server.to(this.userRoom(fromUserId)).emit('private_message', msgEvent);

            return { ok: true, event };
        } catch (error) {
            return { ok: false, error: this.getErrorMessage(error) };
        }
    }

    private userRoom(userId: number): string {
        return `social-user-${userId}`;
    }

    private async broadcastPresence(userId: number, isOnline: boolean): Promise<void> {
        const relatedUserIds = await this.socialService.listRelatedUserIds(userId);
        const event: SocialPresenceEvent = { user_id: userId, is_online: isOnline };

        this.server.to(this.userRoom(userId)).emit('social_presence', event);
        for (const relatedUserId of relatedUserIds) {
            this.server.to(this.userRoom(relatedUserId)).emit('social_presence', event);
        }
    }

    private extractToken(client: SocialSocket): string | null {
        const authToken = client.handshake.auth?.token;
        if (typeof authToken === 'string' && authToken.trim().length > 0) {
            return authToken.trim();
        }

        const header = client.handshake.headers.authorization;
        if (typeof header === 'string' && header.startsWith('Bearer ')) {
            return header.substring(7).trim();
        }

        return null;
    }

    private getErrorMessage(error: unknown): string {
        if (error instanceof Error && error.message) {
            return error.message;
        }
        return 'social_request_failed';
    }

    private normalizeClientMessageId(clientMessageId?: string): string | null {
        const normalized = clientMessageId?.trim();
        return normalized ? normalized : null;
    }

    private privateMessageCacheKey(userId: number, clientMessageId: string): string {
        return `${userId}:${clientMessageId}`;
    }

    private getCachedPrivateMessage(cacheKey: string): PrivateMessageEvent | null {
        const cached = this.privateMessageEventsByClientId.get(cacheKey);
        if (!cached) return null;
        if (cached.expiresAt <= Date.now()) {
            this.privateMessageEventsByClientId.delete(cacheKey);
            return null;
        }
        return cached.event;
    }

    private prunePrivateMessageCache(): void {
        const now = Date.now();
        for (const [key, cached] of this.privateMessageEventsByClientId.entries()) {
            if (cached.expiresAt <= now) {
                this.privateMessageEventsByClientId.delete(key);
            }
        }
    }
}
