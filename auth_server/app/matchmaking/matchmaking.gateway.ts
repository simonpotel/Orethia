import {
    ConnectedSocket,
    MessageBody,
    OnGatewayConnection,
    OnGatewayDisconnect,
    SubscribeMessage,
    WebSocketGateway,
    WebSocketServer,
} from '@nestjs/websockets';
import { Logger } from '@nestjs/common';
import { Server, Socket } from 'socket.io';
import { AuthService } from '../auth/auth.service';
import { MatchmakingService } from './matchmaking.service';
import { RankService } from './rank.service';
import { UsersService } from '../users/users.service';

type MatchmakingSocketData = { userId: number };
type MatchmakingSocket = Socket<any, any, any, MatchmakingSocketData>;

@WebSocketGateway({
    namespace: '/matchmaking',
    cors: { origin: true, credentials: false },
})
export class MatchmakingGateway implements OnGatewayConnection, OnGatewayDisconnect {
    @WebSocketServer()
    server: Server;

    private readonly logger = new Logger(MatchmakingGateway.name);
    private readonly connectedSocketsByUser = new Map<number, MatchmakingSocket>();
    // Un pending track un match en cours d'établissement : entre l'envoi de match_found_*
    // et le moment où l'host confirme via match_lobby_created. Si timeout, on remet en queue.
    private readonly pendingMatches = new Map<string, {
        hostId: number;
        guestIds: number[];
        type: 'ranked' | 'unranked';
        createdAt: number;
        searchStartByUser: Map<number, number>;
    }>();
    private static readonly PENDING_TIMEOUT_MS = 15_000;

    constructor(
        private readonly authService: AuthService,
        private readonly matchmakingService: MatchmakingService,
        private readonly rankService: RankService,
        private readonly usersService: UsersService,
    ) {
        setInterval(() => this.processQueueAndNotify(), 3000);
        setInterval(() => this.sweepPendingMatches(), 1000);
    }

    async handleConnection(client: MatchmakingSocket): Promise<void> {
        const token = this.extractToken(client);
        if (!token) {
            client.emit('match_error', { reason: 'missing token' });
            client.disconnect(true);
            return;
        }

        try {
            const validated = await this.authService.validate(token);
            if (!validated.valid) {
                client.emit('match_error', { reason: 'invalid token' });
                client.disconnect(true);
                return;
            }

            client.data.userId = validated.user_id;
            this.connectedSocketsByUser.set(validated.user_id, client);
            client.emit('queue_ready');
        } catch (err) {
            this.logger.error(`auth error: ${(err as Error).message}`);
            client.emit('match_error', { reason: 'auth error' });
            client.disconnect(true);
        }
    }

    async handleDisconnect(client: MatchmakingSocket): Promise<void> {
        const userId = client.data.userId;
        if (!userId) return;

        const currentSocket = this.connectedSocketsByUser.get(userId);
        if (currentSocket && currentSocket.id === client.id) {
            this.connectedSocketsByUser.delete(userId);
            this.matchmakingService.removeFromQueue(userId.toString());
        }
    }

    @SubscribeMessage('join_queue')
    async onJoinQueue(
        @ConnectedSocket() client: MatchmakingSocket,
        @MessageBody() payload: { type: 'ranked' | 'unranked' },
    ): Promise<{ ok: boolean; reason?: string }> {
        const userId = client.data.userId;
        const user = await this.usersService.findById(userId);

        if (!user) return { ok: false, reason: 'user_not_found' };

        for (const info of this.pendingMatches.values()) {
            if (info.hostId === userId || info.guestIds.includes(userId)) {
                client.emit('match_error', { reason: 'already_in_match' });
                return { ok: false, reason: 'already_in_match' };
            }
        }

        this.matchmakingService.removeFromQueue(userId.toString());

        let elo = user.elo;

        if (payload.type === 'ranked') {
            const lastRankedAt = await this.usersService.getLastRankedMatchAt(userId);
            const decayedElo = this.rankService.applyDecay(elo, lastRankedAt);
            if (decayedElo !== elo) {
                await this.usersService.setElo(userId, decayedElo);
                elo = decayedElo;
            }
        }

        this.matchmakingService.addToQueue({
            userId: userId.toString(),
            type: payload.type,
            elo,
            totalMatches: (user.ranked_wins || 0) + (user.ranked_losses || 0),
            searchStartTime: Date.now(),
        });
        this.broadcastQueueStatus();

        return { ok: true };
    }

    @SubscribeMessage('leave_queue')
    async onLeaveQueue(@ConnectedSocket() client: MatchmakingSocket): Promise<{ ok: boolean }> {
        const userId = client.data.userId;
        const currentSocket = this.connectedSocketsByUser.get(userId);
        if (currentSocket && currentSocket.id === client.id) {
            this.matchmakingService.removeFromQueue(userId.toString());
            this.broadcastQueueStatus();
        }
        return { ok: true };
    }

    @SubscribeMessage('match_lobby_created')
    async onMatchLobbyCreated(
        @ConnectedSocket() client: MatchmakingSocket,
        @MessageBody() payload: { matchId: string; code: string },
    ): Promise<void> {
        const userId = client.data.userId;
        const matchInfo = this.pendingMatches.get(payload.matchId);
        this.logger.log(`match_lobby_created received from user=${userId} match=${payload.matchId} code=${payload.code} matchInfo?=${!!matchInfo}`);

        if (!matchInfo) {
            this.logger.warn(`no pending match for ${payload.matchId} from user ${userId}`);
            return;
        }
        if (matchInfo.hostId !== userId) {
            this.logger.warn(`user ${userId} is not host (host=${matchInfo.hostId}) of match ${payload.matchId}`);
            return;
        }

        for (const guestId of matchInfo.guestIds) {
            const guestSocket = this.connectedSocketsByUser.get(guestId);
            if (guestSocket) {
                this.logger.log(`emitting match_ready to guest ${guestId}`);
                guestSocket.emit('match_ready', { code: payload.code, type: matchInfo.type });
            } else {
                this.logger.warn(`guest ${guestId} has no socket`);
            }
        }
        const updated = { ...matchInfo, code: payload.code };
        this.pendingMatches.set(payload.matchId, updated as typeof matchInfo);
    }

    // Notification "j'ai bien rejoint le lobby de jeu" envoyée par chaque joueur (host + guests)
    @SubscribeMessage('match_joined')
    async onMatchJoined(
        @ConnectedSocket() client: MatchmakingSocket,
        @MessageBody() payload: { matchId: string },
    ): Promise<void> {
        const userId = client.data.userId;
        const matchInfo = this.pendingMatches.get(payload.matchId);
        if (!matchInfo) return;

        // Tout le monde a confirmé → on peut purger ce pending.
        const allUsers = [matchInfo.hostId, ...matchInfo.guestIds];
        if (!allUsers.includes(userId)) return;

        // Tracking minimal : on supprime simplement le pending au premier guest qui confirme.
        // Si on voulait du tracking fin par-utilisateur, il faudrait un Set<number> joined.
        // Ici, dès qu'on a au moins un guest joined, on considère que l'host n'a plus besoin
        // d'être re-queue. On nettoie immédiatement.
        if (userId !== matchInfo.hostId) {
            this.pendingMatches.delete(payload.matchId);
        }
    }

    @SubscribeMessage('match_join_failed')
    async onMatchJoinFailed(
        @ConnectedSocket() client: MatchmakingSocket,
        @MessageBody() payload: { matchId: string; reason?: string },
    ): Promise<void> {
        const userId = client.data.userId;
        const matchInfo = this.pendingMatches.get(payload.matchId);
        if (!matchInfo) return;

        const allUsers = [matchInfo.hostId, ...matchInfo.guestIds];
        if (!allUsers.includes(userId)) return;

        this.logger.warn(`match_join_failed from user ${userId} on match ${payload.matchId}: ${payload.reason ?? 'unknown'}`);
        this.cancelPendingMatch(payload.matchId, payload.reason ?? 'join_failed');
    }

    // Re-met en queue les survivants d'un pending qui a échoué, avec leur searchStartTime initial
    // pour préserver leur ancienneté (sinon les anciens joueurs reculeraient à chaque échec).
    private cancelPendingMatch(matchId: string, reason: string): void {
        const matchInfo = this.pendingMatches.get(matchId);
        if (!matchInfo) return;
        this.pendingMatches.delete(matchId);

        const allUsers = [matchInfo.hostId, ...matchInfo.guestIds];
        for (const uid of allUsers) {
            const sock = this.connectedSocketsByUser.get(uid);
            if (!sock) continue;
            const start = matchInfo.searchStartByUser.get(uid) ?? Date.now();
            sock.emit('match_failed', { reason, requeued: true });
            // re-enqueue avec le searchStartTime d'origine si on retrouve l'user
            this.requeueUser(uid, matchInfo.type, start).catch((err) => {
                this.logger.error(`requeue failed for user ${uid}: ${(err as Error).message}`);
            });
        }
    }

    private async requeueUser(userId: number, type: 'ranked' | 'unranked', searchStartTime: number): Promise<void> {
        const user = await this.usersService.findById(userId);
        if (!user) return;
        this.matchmakingService.removeFromQueue(userId.toString());
        this.matchmakingService.addToQueue({
            userId: userId.toString(),
            type,
            elo: user.elo,
            totalMatches: (user.ranked_wins || 0) + (user.ranked_losses || 0),
            searchStartTime,
        });
    }

    private sweepPendingMatches(): void {
        const now = Date.now();
        for (const [matchId, info] of this.pendingMatches) {
            if (now - info.createdAt > MatchmakingGateway.PENDING_TIMEOUT_MS) {
                this.logger.warn(`pending match ${matchId} timed out, requeuing players`);
                this.cancelPendingMatch(matchId, 'timeout');
            }
        }
    }

    private async processQueueAndNotify() {
        const matches = this.matchmakingService.processQueue();
        this.broadcastQueueStatus();

        for (const match of matches) {
            if (match.players.length < 2) continue;

            const hostId = parseInt(match.players[0].userId, 10);
            const guestIds = match.players.slice(1).map(p => parseInt(p.userId, 10));

            const hostSocket = this.connectedSocketsByUser.get(hostId);
            const guestSockets = guestIds
                .map(id => this.connectedSocketsByUser.get(id))
                .filter(Boolean) as MatchmakingSocket[];

            if (hostSocket && guestSockets.length > 0) {
                const activeGuestIds = guestSockets.map(s => s.data.userId);

                const searchStartByUser = new Map<number, number>();
                for (const p of match.players) {
                    searchStartByUser.set(parseInt(p.userId, 10), p.searchStartTime ?? Date.now());
                }

                this.pendingMatches.set(match.matchId, {
                    hostId,
                    guestIds: activeGuestIds,
                    type: match.type,
                    createdAt: Date.now(),
                    searchStartByUser,
                });

                const playerCount = 1 + activeGuestIds.length;
                hostSocket.emit('match_found_host', { matchId: match.matchId, type: match.type, playerCount });
                for (const socket of guestSockets) {
                    socket.emit('match_found_guest', { matchId: match.matchId, type: match.type, playerCount });
                }
            } else {
                if (hostSocket) hostSocket.emit('match_error', { reason: 'Opponent disconnected' });
                for (const socket of guestSockets) {
                    socket.emit('match_error', { reason: 'Opponent disconnected' });
                }
            }
        }
    }

    private broadcastQueueStatus(): void {
        for (const [userId, socket] of this.connectedSocketsByUser) {
            const status = this.matchmakingService.getStatusFor(userId.toString());
            if (status) socket.emit('queue_status', status);
        }
    }

    private extractToken(client: MatchmakingSocket): string | null {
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
}
