import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import { FriendRemovedEvent, FriendRequestCanceledEvent, FriendRequestEvent, FriendRequestRejectedEvent, PrivateMessageEvent, SocialSearchResult, SocialSyncPayload } from '../types/social-event.type';

@Injectable()
export class SocialService {
    constructor(private readonly db: DatabaseService) { }

    async buildSocialSync(userId: number): Promise<SocialSyncPayload> {
        const [acceptedFriends, pending] = await Promise.all([
            this.db.listFriendsForUser(userId),
            this.db.listPendingFriendRequestsForUser(userId),
        ]);

        const friends: SocialSyncPayload['friends'] = [];
        for (const row of acceptedFriends) {
            friends.push({
                user_id: row.friend.id,
                pseudo: row.friend.pseudo,
                status: 'accepted',
                last_event_at: row.friendship.updated_at ?? row.friendship.created_at,
            });
        }
        for (const row of pending.incoming) {
            friends.push({
                user_id: row.from.id,
                pseudo: row.from.pseudo,
                status: 'pending_in',
                last_event_at: row.friendship.created_at,
            });
        }
        for (const row of pending.outgoing) {
            friends.push({
                user_id: row.to.id,
                pseudo: row.to.pseudo,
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
                const friendship = await this.db.findFriendshipBetweenUsers(userId, friend.user_id);
                if (!friendship) {
                    return { user_id: friend.user_id, messages: [] };
                }
                const rows = await this.db.listFriendshipMessages(friendship.id, { limit: 50 });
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
                const friendship = await this.db.findFriendshipBetweenUsers(userId, friend.user_id);
                if (friendship) {
                    unreadCounts[friend.user_id] = await this.db.countUnreadMessages(friendship.id, userId);
                }
            }
        }

        return { friends, online_user_ids: [], messages_by_user_id: messageGroups, unread_counts: unreadCounts };
    }

    async markAsRead(userId: number, friendId: number): Promise<void> {
        const friendship = await this.db.findFriendshipBetweenUsers(userId, friendId);
        if (!friendship) return;

        // Get the latest message ID in this friendship
        const messages = await this.db.listFriendshipMessages(friendship.id, { limit: 1 });
        if (messages.length > 0) {
            await this.db.upsertReadMarker(friendship.id, userId, messages[0].id);
        }
    }

    async listRelatedUserIds(userId: number): Promise<number[]> {
        const [acceptedFriends, pending] = await Promise.all([
            this.db.listFriendsForUser(userId),
            this.db.listPendingFriendRequestsForUser(userId),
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
        const users = await this.db.searchUsersByPseudo(normalized, { excludeUserId: fromUserId, limit });
        return users.map((u) => ({ user_id: u.id, pseudo: u.pseudo }));
    }

    async createFriendRequest(fromUserId: number, targetPseudo: string): Promise<FriendRequestEvent> {
        const normalizedPseudo = targetPseudo.trim();
        if (!normalizedPseudo) {
            throw new BadRequestException('target_pseudo_required');
        }

        const target = await this.db.findUserByPseudo(normalizedPseudo);
        if (!target) {
            throw new NotFoundException('target_user_not_found');
        }
        const toUserId = target.id;

        if (fromUserId === toUserId) {
            throw new BadRequestException('cannot_add_self');
        }

        const existing = await this.db.findFriendshipBetweenUsers(fromUserId, toUserId);
        if (existing) {
            if (existing.status === 'accepted') {
                throw new BadRequestException('already_friends');
            }
            if (existing.status === 'blocked') {
                throw new BadRequestException('friendship_blocked');
            }
            throw new BadRequestException('friend_request_already_exists');
        }

        const friendship = await this.db.createFriendshipRequest(fromUserId, toUserId);
        return {
            friendship_id: friendship.id,
            from_user_id: fromUserId,
            to_user_id: toUserId,
            requested_by: friendship.requested_by,
            status: friendship.status,
            created_at: friendship.created_at,
        };
    }

    async acceptFriendRequest(currentUserId: number, requesterUserId: number): Promise<FriendRequestEvent> {
        if (currentUserId === requesterUserId) {
            throw new BadRequestException('cannot_accept_self');
        }

        const friendship = await this.db.findFriendshipBetweenUsers(currentUserId, requesterUserId);
        if (!friendship || friendship.status !== 'pending') {
            throw new BadRequestException('friend_request_not_pending');
        }
        if (friendship.requested_by !== requesterUserId) {
            throw new BadRequestException('cannot_accept_outgoing_request');
        }

        const accepted = await this.db.acceptFriendship(currentUserId, requesterUserId);
        if (!accepted) {
            throw new BadRequestException('friend_request_not_pending');
        }

        const updated = await this.db.findFriendshipBetweenUsers(currentUserId, requesterUserId);
        if (!updated) {
            throw new BadRequestException('friendship_not_found_after_accept');
        }

        return {
            friendship_id: updated.id,
            from_user_id: requesterUserId,
            to_user_id: currentUserId,
            requested_by: updated.requested_by,
            status: updated.status,
            created_at: updated.updated_at ?? updated.created_at,
        };
    }

    async rejectFriendRequest(currentUserId: number, requesterUserId: number): Promise<FriendRequestRejectedEvent> {
        if (currentUserId === requesterUserId) {
            throw new BadRequestException('cannot_reject_self');
        }

        const friendship = await this.db.findFriendshipBetweenUsers(currentUserId, requesterUserId);
        if (!friendship || friendship.status !== 'pending') {
            throw new BadRequestException('friend_request_not_pending');
        }
        if (friendship.requested_by !== requesterUserId) {
            throw new BadRequestException('cannot_reject_outgoing_request');
        }

        const removed = await this.db.deleteFriendship(currentUserId, requesterUserId);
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

        const friendship = await this.db.findFriendshipBetweenUsers(currentUserId, targetUserId);
        if (!friendship || friendship.status !== 'pending') {
            throw new BadRequestException('friend_request_not_pending');
        }
        if (friendship.requested_by !== currentUserId) {
            throw new BadRequestException('cannot_cancel_incoming_request');
        }

        const removed = await this.db.deleteFriendship(currentUserId, targetUserId);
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

        const friendship = await this.db.findFriendshipBetweenUsers(currentUserId, targetUserId);
        if (!friendship) {
            throw new NotFoundException('friendship_not_found');
        }
        if (friendship.status !== 'accepted') {
            throw new BadRequestException('friendship_not_accepted');
        }

        const removed = await this.db.deleteFriendship(currentUserId, targetUserId);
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

        const friendship = await this.db.findFriendshipBetweenUsers(fromUserId, toUserId);
        if (!friendship || friendship.status !== 'accepted') {
            throw new BadRequestException('friendship_not_accepted');
        }

        const trimmedBody = body.trim();
        const message = await this.db.createFriendshipMessage(friendship.id, fromUserId, trimmedBody);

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
        const friendship = await this.db.findFriendshipBetweenUsers(user1Id, user2Id);
        return !!friendship && friendship.status === 'accepted';
    }
}
