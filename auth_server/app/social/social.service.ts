import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import { UsersService } from '../users/users.service';
import { User } from '../types/user.type';
import { FriendshipRow, FriendshipStatus, FriendshipMessageRow } from '../types/friendship.type';
import { DEFAULT_AVATAR } from '../constants/avatar-catalog';
import { FriendRemovedEvent, FriendRequestCanceledEvent, FriendRequestEvent, FriendRequestRejectedEvent, PrivateMessageEvent, SocialSearchResult, SocialSyncPayload, SocialUserSummary } from '../types/social-event.type';

@Injectable()
export class SocialService {
    constructor(
        private readonly db:           DatabaseService,
        private readonly usersService: UsersService,
    ) { }

    private toSocialUserSummary(user: Pick<User, 'id' | 'pseudo' | 'avatar'>): SocialUserSummary {
        return {
            user_id: user.id,
            pseudo: user.pseudo,
            avatar: user.avatar || DEFAULT_AVATAR,
        };
    }

    private async getSocialUserSummary(userId: number): Promise<SocialUserSummary> {
        const user = await this.usersService.findById(userId);
        if (!user) {
            throw new NotFoundException('user_not_found');
        }
        return this.toSocialUserSummary(user);
    }

    // récupère la ligne d'amitié entre deux utilisateurs
    private async findFriendshipBetweenUsers(userId1: number, userId2: number): Promise<FriendshipRow | null> {
        const a = Math.min(userId1, userId2);
        const b = Math.max(userId1, userId2);
        const { rows } = await this.db.query(
            'SELECT * FROM friendships WHERE user_a_id = $1 AND user_b_id = $2',
            [a, b]
        );
        return rows.length > 0 ? (rows[0] as FriendshipRow) : null;
    }

    // crée une demande d'amitié (statut pending)
    private async createFriendshipRequest(requesterId: number, targetUserId: number): Promise<FriendshipRow> {
        const a = Math.min(requesterId, targetUserId);
        const b = Math.max(requesterId, targetUserId);
        const { rows } = await this.db.query(
            `INSERT INTO friendships (user_a_id, user_b_id, status, requested_by)
             VALUES ($1, $2, $3, $4)
             RETURNING *`,
            [a, b, 'pending' satisfies FriendshipStatus, requesterId]
        );
        return rows[0] as FriendshipRow;
    }

    // accepte une demande d'amitié en attente
    private async acceptFriendship(userId1: number, userId2: number): Promise<boolean> {
        const a = Math.min(userId1, userId2);
        const b = Math.max(userId1, userId2);
        const { rowCount } = await this.db.query(
            `UPDATE friendships
             SET status = 'accepted'
             WHERE user_a_id = $1 AND user_b_id = $2 AND status = 'pending'`,
            [a, b]
        );
        return (rowCount ?? 0) > 0;
    }

    // supprime une amitié (quel que soit le statut)
    private async deleteFriendship(userId1: number, userId2: number): Promise<boolean> {
        const a = Math.min(userId1, userId2);
        const b = Math.max(userId1, userId2);
        const { rowCount } = await this.db.query(
            'DELETE FROM friendships WHERE user_a_id = $1 AND user_b_id = $2',
            [a, b]
        );
        return (rowCount ?? 0) > 0;
    }

    // liste les amis acceptés d'un utilisateur
    private async listFriendsForUser(userId: number): Promise<Array<{ friendship: FriendshipRow; friend: Pick<User, 'id' | 'pseudo' | 'avatar'> }>> {
        const { rows } = await this.db.query(
            `SELECT
               f.*,
               u.id   AS friend_id,
               u.pseudo AS friend_pseudo,
               COALESCE(u.avatar, $2) AS friend_avatar
             FROM friendships f
             JOIN users u
               ON u.id = CASE WHEN f.user_a_id = $1 THEN f.user_b_id ELSE f.user_a_id END
             WHERE (f.user_a_id = $1 OR f.user_b_id = $1)
               AND f.status = 'accepted'
             ORDER BY f.updated_at DESC`,
            [userId, DEFAULT_AVATAR]
        );
        return rows.map((r: any) => ({
            friendship: r as FriendshipRow,
            friend: { id: Number(r.friend_id), pseudo: String(r.friend_pseudo), avatar: String(r.friend_avatar) },
        }));
    }

    // liste les demandes en attente (entrantes + sortantes)
    private async listPendingFriendRequestsForUser(userId: number): Promise<{
        incoming: Array<{ friendship: FriendshipRow; from: Pick<User, 'id' | 'pseudo' | 'avatar'> }>;
        outgoing: Array<{ friendship: FriendshipRow; to:   Pick<User, 'id' | 'pseudo' | 'avatar'> }>;
    }> {
        const { rows: incomingRows } = await this.db.query(
            `SELECT f.*, u.id AS from_id, u.pseudo AS from_pseudo, COALESCE(u.avatar, $2) AS from_avatar
             FROM friendships f
             JOIN users u ON u.id = f.requested_by
             WHERE (f.user_a_id = $1 OR f.user_b_id = $1)
               AND f.status = 'pending'
               AND f.requested_by <> $1
             ORDER BY f.created_at DESC`,
            [userId, DEFAULT_AVATAR]
        );

        const { rows: outgoingRows } = await this.db.query(
            `SELECT
               f.*,
               u.id     AS to_id,
               u.pseudo AS to_pseudo,
               COALESCE(u.avatar, $2) AS to_avatar
             FROM friendships f
             JOIN users u
               ON u.id = CASE WHEN f.user_a_id = $1 THEN f.user_b_id ELSE f.user_a_id END
             WHERE (f.user_a_id = $1 OR f.user_b_id = $1)
               AND f.status = 'pending'
               AND f.requested_by = $1
             ORDER BY f.created_at DESC`,
            [userId, DEFAULT_AVATAR]
        );

        return {
            incoming: incomingRows.map((r: any) => ({
                friendship: r as FriendshipRow,
                from: { id: Number(r.from_id), pseudo: String(r.from_pseudo), avatar: String(r.from_avatar) },
            })),
            outgoing: outgoingRows.map((r: any) => ({
                friendship: r as FriendshipRow,
                to: { id: Number(r.to_id), pseudo: String(r.to_pseudo), avatar: String(r.to_avatar) },
            })),
        };
    }

    // crée un message dans une amitié
    private async createFriendshipMessage(friendshipId: number, senderId: number, body: string): Promise<FriendshipMessageRow> {
        const { rows } = await this.db.query(
            `INSERT INTO friendship_messages (friendship_id, sender_id, body)
             VALUES ($1, $2, $3)
             RETURNING *`,
            [friendshipId, senderId, body]
        );
        return rows[0] as FriendshipMessageRow;
    }

    // liste les messages d'une amitié (du plus récent au plus ancien)
    private async listFriendshipMessages(
        friendshipId: number,
        { limit, beforeId }: { limit: number; beforeId?: number }
    ): Promise<Array<FriendshipMessageRow & { sender_pseudo: string }>> {
        const lim = Math.max(1, Math.min(200, Math.floor(limit)));
        const params: any[] = [friendshipId];
        let sql = `
            SELECT m.*, u.pseudo AS sender_pseudo
            FROM friendship_messages m
            JOIN users u ON u.id = m.sender_id
            WHERE m.friendship_id = $1`;

        if (beforeId && Number.isFinite(beforeId)) {
            params.push(beforeId);
            sql += ` AND m.id < $${params.length}`;
        }
        params.push(lim);
        sql += ` ORDER BY m.id DESC LIMIT $${params.length}`;

        const { rows } = await this.db.query(sql, params);
        return rows as any[];
    }

    // récupère le marqueur de lecture d'un utilisateur dans une amitié
    private async getReadMarker(friendshipId: number, userId: number): Promise<number> {
        const { rows } = await this.db.query(
            'SELECT last_read_message_id FROM friendship_read_markers WHERE friendship_id = $1 AND user_id = $2',
            [friendshipId, userId]
        );
        return rows.length > 0 ? Number(rows[0].last_read_message_id) : 0;
    }

    // met à jour le marqueur de lecture (upsert)
    private async upsertReadMarker(friendshipId: number, userId: number, lastReadMessageId: number): Promise<void> {
        await this.db.query(
            `INSERT INTO friendship_read_markers (friendship_id, user_id, last_read_message_id)
             VALUES ($1, $2, $3)
             ON CONFLICT (friendship_id, user_id)
             DO UPDATE SET last_read_message_id = GREATEST(friendship_read_markers.last_read_message_id, EXCLUDED.last_read_message_id)`,
            [friendshipId, userId, lastReadMessageId]
        );
    }

    // compte les messages non lus d'un utilisateur dans une amitié
    private async countUnreadMessages(friendshipId: number, userId: number): Promise<number> {
        const lastReadId = await this.getReadMarker(friendshipId, userId);
        const { rows } = await this.db.query(
            `SELECT COUNT(*) AS count
             FROM friendship_messages
             WHERE friendship_id = $1 AND id > $2 AND sender_id <> $3`,
            [friendshipId, lastReadId, userId]
        );
        return Number(rows[0].count);
    }

    async buildSocialSync(userId: number): Promise<SocialSyncPayload> {
        const [acceptedFriends, pending] = await Promise.all([
            this.listFriendsForUser(userId),
            this.listPendingFriendRequestsForUser(userId),
        ]);

        const friends: SocialSyncPayload['friends'] = [];
        for (const row of acceptedFriends) {
            friends.push({
                user_id: row.friend.id,
                pseudo: row.friend.pseudo,
                avatar: row.friend.avatar || DEFAULT_AVATAR,
                status: 'accepted',
                last_event_at: row.friendship.updated_at ?? row.friendship.created_at,
            });
        }
        for (const row of pending.incoming) {
            friends.push({
                user_id: row.from.id,
                pseudo: row.from.pseudo,
                avatar: row.from.avatar || DEFAULT_AVATAR,
                status: 'pending_in',
                last_event_at: row.friendship.created_at,
            });
        }
        for (const row of pending.outgoing) {
            friends.push({
                user_id: row.to.id,
                pseudo: row.to.pseudo,
                avatar: row.to.avatar || DEFAULT_AVATAR,
                status: 'pending_out',
                last_event_at: row.friendship.created_at,
            });
        }

        friends.sort((a, b) => b.last_event_at.getTime() - a.last_event_at.getTime());
        const messageGroups = await Promise.all(
            friends.map(async (friend) => {
                if (friend.status !== 'accepted') {
                    return { user_id: friend.user_id, messages: [] };
                }
                const friendship = await this.findFriendshipBetweenUsers(userId, friend.user_id);
                if (!friendship) {
                    return { user_id: friend.user_id, messages: [] };
                }
                const rows = await this.listFriendshipMessages(friendship.id, { limit: 50 });
                const messages = [...rows]
                    .sort((a, b) => Number(a.id) - Number(b.id))
                    .map((m) => ({
                        message_id: m.id,
                        from_user_id: m.sender_id,
                        to_user_id: m.sender_id === userId ? friend.user_id : userId,
                        body: m.body,
                        created_at: m.created_at,
                    }));
                return { user_id: friend.user_id, messages };
            })
        );

        const unreadCounts: Record<number, number> = {};
        for (const friend of friends) {
            if (friend.status === 'accepted') {
                const friendship = await this.findFriendshipBetweenUsers(userId, friend.user_id);
                if (friendship) {
                    unreadCounts[friend.user_id] = await this.countUnreadMessages(friendship.id, userId);
                }
            }
        }

        return { friends, online_user_ids: [], messages_by_user_id: messageGroups, unread_counts: unreadCounts };
    }

    async markAsRead(userId: number, friendId: number): Promise<void> {
        const friendship = await this.findFriendshipBetweenUsers(userId, friendId);
        if (!friendship) return;

        // dernier message connu pour positionner le marqueur
        const messages = await this.listFriendshipMessages(friendship.id, { limit: 1 });
        if (messages.length > 0) {
            await this.upsertReadMarker(friendship.id, userId, messages[0].id);
        }
    }

    async listRelatedUserIds(userId: number): Promise<number[]> {
        const [acceptedFriends, pending] = await Promise.all([
            this.listFriendsForUser(userId),
            this.listPendingFriendRequestsForUser(userId),
        ]);
        const ids = new Set<number>();
        for (const row of acceptedFriends) ids.add(row.friend.id);
        for (const row of pending.incoming) ids.add(row.from.id);
        for (const row of pending.outgoing) ids.add(row.to.id);
        return [...ids];
    }

    async searchUsers(fromUserId: number, query: string, limit = 10): Promise<SocialSearchResult[]> {
        const normalized = query.trim();
        if (normalized.length < 2) return [];
        const users = await this.usersService.searchByPseudo(normalized, { excludeUserId: fromUserId, limit });
        return users.map((u) => ({ user_id: u.id, pseudo: u.pseudo, avatar: u.avatar || DEFAULT_AVATAR }));
    }

    async createFriendRequest(fromUserId: number, targetPseudo: string): Promise<FriendRequestEvent> {
        const normalizedPseudo = targetPseudo.trim();
        if (!normalizedPseudo) {
            throw new BadRequestException('target_pseudo_required');
        }

        const requester = await this.usersService.findById(fromUserId);
        if (!requester) {
            throw new NotFoundException('requester_user_not_found');
        }

        const target = await this.usersService.findByPseudo(normalizedPseudo);
        if (!target) {
            throw new NotFoundException('target_user_not_found');
        }
        const toUserId = target.id;

        if (fromUserId === toUserId) {
            throw new BadRequestException('cannot_add_self');
        }

        const existing = await this.findFriendshipBetweenUsers(fromUserId, toUserId);
        if (existing) {
            if (existing.status === 'accepted') {
                throw new BadRequestException('already_friends');
            }
            if (existing.status === 'blocked') {
                throw new BadRequestException('friendship_blocked');
            }
            throw new BadRequestException('friend_request_already_exists');
        }

        const friendship = await this.createFriendshipRequest(fromUserId, toUserId);
        const fromUser = await this.getSocialUserSummary(fromUserId);
        const toUser = this.toSocialUserSummary(target);
        return {
            friendship_id: friendship.id,
            from_user_id: fromUserId,
            from_user_pseudo: requester.pseudo,
            to_user_id: toUserId,
            to_user_pseudo: target.pseudo,
            from_user: fromUser,
            to_user: toUser,
            requested_by: friendship.requested_by,
            status: friendship.status,
            created_at: friendship.created_at,
        };
    }

    async acceptFriendRequest(currentUserId: number, requesterUserId: number): Promise<FriendRequestEvent> {
        if (currentUserId === requesterUserId) {
            throw new BadRequestException('cannot_accept_self');
        }

        const friendship = await this.findFriendshipBetweenUsers(currentUserId, requesterUserId);
        if (!friendship || friendship.status !== 'pending') {
            throw new BadRequestException('friend_request_not_pending');
        }
        if (friendship.requested_by !== requesterUserId) {
            throw new BadRequestException('cannot_accept_outgoing_request');
        }

        const accepted = await this.acceptFriendship(currentUserId, requesterUserId);
        if (!accepted) {
            throw new BadRequestException('friend_request_not_pending');
        }

        const updated = await this.findFriendshipBetweenUsers(currentUserId, requesterUserId);
        if (!updated) {
            throw new BadRequestException('friendship_not_found_after_accept');
        }

        const [fromUser, toUser] = await Promise.all([
            this.getSocialUserSummary(requesterUserId),
            this.getSocialUserSummary(currentUserId),
        ]);
        return {
            friendship_id: updated.id,
            from_user_id: requesterUserId,
            from_user_pseudo: fromUser.pseudo,
            to_user_id: currentUserId,
            to_user_pseudo: toUser.pseudo,
            from_user: fromUser,
            to_user: toUser,
            requested_by: updated.requested_by,
            status: updated.status,
            created_at: updated.updated_at ?? updated.created_at,
        };
    }

    async rejectFriendRequest(currentUserId: number, requesterUserId: number): Promise<FriendRequestRejectedEvent> {
        if (currentUserId === requesterUserId) {
            throw new BadRequestException('cannot_reject_self');
        }

        const friendship = await this.findFriendshipBetweenUsers(currentUserId, requesterUserId);
        if (!friendship || friendship.status !== 'pending') {
            throw new BadRequestException('friend_request_not_pending');
        }
        if (friendship.requested_by !== requesterUserId) {
            throw new BadRequestException('cannot_reject_outgoing_request');
        }

        const removed = await this.deleteFriendship(currentUserId, requesterUserId);
        if (!removed) {
            throw new BadRequestException('friend_request_reject_failed');
        }

        return {
            by_user_id: currentUserId,
            requester_user_id: requesterUserId,
            rejected_at: new Date(),
        };
    }

    async cancelFriendRequest(currentUserId: number, targetUserId: number): Promise<FriendRequestCanceledEvent> {
        if (currentUserId === targetUserId) {
            throw new BadRequestException('cannot_cancel_self');
        }

        const friendship = await this.findFriendshipBetweenUsers(currentUserId, targetUserId);
        if (!friendship || friendship.status !== 'pending') {
            throw new BadRequestException('friend_request_not_pending');
        }
        if (friendship.requested_by !== currentUserId) {
            throw new BadRequestException('cannot_cancel_incoming_request');
        }

        const removed = await this.deleteFriendship(currentUserId, targetUserId);
        if (!removed) {
            throw new BadRequestException('friend_request_cancel_failed');
        }

        return {
            by_user_id: currentUserId,
            target_user_id: targetUserId,
            canceled_at: new Date(),
        };
    }

    async removeFriend(currentUserId: number, targetUserId: number): Promise<FriendRemovedEvent> {
        if (currentUserId === targetUserId) {
            throw new BadRequestException('cannot_remove_self');
        }

        const friendship = await this.findFriendshipBetweenUsers(currentUserId, targetUserId);
        if (!friendship) {
            throw new NotFoundException('friendship_not_found');
        }
        if (friendship.status !== 'accepted') {
            throw new BadRequestException('friendship_not_accepted');
        }

        const removed = await this.deleteFriendship(currentUserId, targetUserId);
        if (!removed) {
            throw new BadRequestException('friendship_delete_failed');
        }

        return {
            by_user_id: currentUserId,
            removed_user_id: targetUserId,
            removed_at: new Date(),
        };
    }

    async sendPrivateMessage(fromUserId: number, toUserId: number, body: string): Promise<PrivateMessageEvent> {
        if (fromUserId === toUserId) {
            throw new BadRequestException('cannot_message_self');
        }

        const friendship = await this.findFriendshipBetweenUsers(fromUserId, toUserId);
        if (!friendship || friendship.status !== 'accepted') {
            throw new BadRequestException('friendship_not_accepted');
        }

        const trimmedBody = body.trim();
        const message = await this.createFriendshipMessage(friendship.id, fromUserId, trimmedBody);

        return {
            friendship_id: friendship.id,
            message_id: message.id,
            from_user_id: fromUserId,
            to_user_id: toUserId,
            body: message.body,
            created_at: message.created_at,
        };
    }

    async areFriends(user1Id: number, user2Id: number): Promise<boolean> {
        const friendship = await this.findFriendshipBetweenUsers(user1Id, user2Id);
        return !!friendship && friendship.status === 'accepted';
    }
}
