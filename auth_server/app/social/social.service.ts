import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import { FriendshipRow } from '../types/friendship.type';

@Injectable()
export class SocialService {
    constructor(private readonly db: DatabaseService) { }

    // demande d'ami: crée une relation pending
    async requestFriend(userId: number, targetUserId: number): Promise<{ friendship: FriendshipRow }> {
        if (userId === targetUserId) {
            throw new BadRequestException('cannot_friend_self');
        }

        const target = await this.db.findUserById(targetUserId);
        if (!target) {
            throw new NotFoundException('user_not_found');
        }

        const existing = await this.db.findFriendshipBetweenUsers(userId, targetUserId);
        if (existing) {
            throw new BadRequestException('friendship_already_exists');
        }

        try {
            const friendship = await this.db.createFriendshipRequest(userId, targetUserId);
            return { friendship };
        } catch (err: any) {
            // contrainte unique (paire déjà existante) ou check user_a_id < user_b_id
            throw new BadRequestException('friend_request_failed');
        }
    }

    // accepte une demande entrante
    async acceptFriend(userId: number, fromUserId: number): Promise<{ success: true }> {
        if (userId === fromUserId) {
            throw new BadRequestException('cannot_accept_self');
        }

        const friendship = await this.db.findFriendshipBetweenUsers(userId, fromUserId);
        if (!friendship) {
            throw new NotFoundException('friend_request_not_found');
        }
        if (friendship.status !== 'pending') {
            throw new BadRequestException('friend_request_not_pending');
        }
        if (friendship.requested_by === userId) {
            // l'utilisateur ne peut pas accepter sa propre demande
            throw new BadRequestException('cannot_accept_outgoing_request');
        }
        if (friendship.requested_by !== fromUserId) {
            throw new BadRequestException('friend_request_mismatch');
        }

        const ok = await this.db.acceptFriendship(userId, fromUserId);
        if (!ok) {
            throw new BadRequestException('friend_accept_failed');
        }
        return { success: true };
    }

    // supprime une relation (pending ou accepted)
    async removeFriend(userId: number, otherUserId: number): Promise<{ success: true }> {
        if (userId === otherUserId) {
            throw new BadRequestException('cannot_remove_self');
        }
        const ok = await this.db.deleteFriendship(userId, otherUserId);
        if (!ok) {
            throw new NotFoundException('friendship_not_found');
        }
        return { success: true };
    }

    // liste les amis acceptés
    async listFriends(userId: number): Promise<Array<{ friendship_id: number; friend: { id: number; pseudo: string } }>> {
        const rows = await this.db.listFriendsForUser(userId);
        return rows.map((r) => ({
            friendship_id: r.friendship.id,
            friend: r.friend,
        }));
    }

    // liste les demandes en attente
    async listRequests(userId: number): Promise<{
        incoming: Array<{ friendship_id: number; from: { id: number; pseudo: string } }>;
        outgoing: Array<{ friendship_id: number; to: { id: number; pseudo: string } }>;
    }> {
        const { incoming, outgoing } = await this.db.listPendingFriendRequestsForUser(userId);
        return {
            incoming: incoming.map((r) => ({ friendship_id: r.friendship.id, from: r.from })),
            outgoing: outgoing.map((r) => ({ friendship_id: r.friendship.id, to: r.to })),
        };
    }

    // envoie un message dans une relation acceptée
    async sendMessage(
        userId: number,
        otherUserId: number,
        body: string
    ): Promise<{ message: { id: number; body: string; sender_id: number; created_at: Date } }> {
        // protection: empêche d'écrire si pas amis
        const friendship = await this.db.findFriendshipBetweenUsers(userId, otherUserId);
        if (!friendship || friendship.status !== 'accepted') {
            throw new BadRequestException('friendship_not_accepted');
        }
        const msg = await this.db.createFriendshipMessage(friendship.id, userId, body);
        return { message: { id: msg.id, body: msg.body, sender_id: msg.sender_id, created_at: msg.created_at } };
    }

    // récupère les messages (newest first)
    async listMessages(
        userId: number,
        otherUserId: number,
        { limit, beforeId }: { limit: number; beforeId?: number }
    ): Promise<{ friendship_id: number; messages: Array<{ id: number; body: string; sender_id: number; sender_pseudo: string; created_at: Date }> }> {
        const friendship = await this.db.findFriendshipBetweenUsers(userId, otherUserId);
        if (!friendship || friendship.status !== 'accepted') {
            throw new BadRequestException('friendship_not_accepted');
        }
        const messages = await this.db.listFriendshipMessages(friendship.id, { limit, beforeId });
        return {
            friendship_id: friendship.id,
            messages: messages.map((m) => ({
                id: m.id,
                body: m.body,
                sender_id: m.sender_id,
                sender_pseudo: (m as any).sender_pseudo,
                created_at: m.created_at,
            })),
        };
    }
}

