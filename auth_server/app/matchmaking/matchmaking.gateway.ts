import {
    ConnectedSocket,
    MessageBody,
    OnGatewayConnection,
    OnGatewayDisconnect,
    SubscribeMessage,
    WebSocketGateway,
    WebSocketServer,
} from '@nestjs/websockets';
import { UsePipes, ValidationPipe } from '@nestjs/common';
import { Server, Socket } from 'socket.io';
import { AuthService } from '../auth/auth.service';
import { MatchmakingService } from './matchmaking.service';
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

    private readonly connectedSocketsByUser = new Map<number, MatchmakingSocket>();
    // Store ongoing matches to handle host creating the lobby
    private readonly pendingMatches = new Map<string, { hostId: number, guestId: number }>();

    constructor(
        private readonly authService: AuthService,
        private readonly matchmakingService: MatchmakingService,
        private readonly usersService: UsersService,
    ) {
        // Start processing queue periodically
        setInterval(() => this.processQueueAndNotify(), 3000);
    }

    async handleConnection(client: MatchmakingSocket): Promise<void> {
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
        this.connectedSocketsByUser.set(validated.user_id, client);
        client.emit('queue_ready');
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
        @MessageBody() payload: { type: 'ranked' | 'unranked' }
    ): Promise<{ ok: boolean }> {
        const userId = client.data.userId;
        const user = await this.usersService.findById(userId);

        if (!user) return { ok: false };

        // Ensure user is not already in queue
        this.matchmakingService.removeFromQueue(userId.toString());

        const elo = payload.type === 'ranked' ? user.elo : 0; // Unranked elo doesn't matter much for matching

        this.matchmakingService.addToQueue({
            groupId: userId.toString(),
            type: payload.type,
            players: [{
                userId: userId.toString(),
                elo: elo,
                totalMatches: (user.ranked_wins || 0) + (user.ranked_losses || 0),
            }],
            averageElo: elo,
            highestElo: elo,
            lowestElo: elo,
            searchStartTime: Date.now(),
        });

        return { ok: true };
    }

    @SubscribeMessage('leave_queue')
    async onLeaveQueue(@ConnectedSocket() client: MatchmakingSocket): Promise<{ ok: boolean }> {
        const userId = client.data.userId;
        const currentSocket = this.connectedSocketsByUser.get(userId);
        if (currentSocket && currentSocket.id === client.id) {
            this.matchmakingService.removeFromQueue(userId.toString());
        }
        return { ok: true };
    }

    @SubscribeMessage('match_lobby_created')
    async onMatchLobbyCreated(
        @ConnectedSocket() client: MatchmakingSocket,
        @MessageBody() payload: { matchId: string, code: string }
    ): Promise<void> {
        const userId = client.data.userId;
        const matchInfo = this.pendingMatches.get(payload.matchId);

        if (matchInfo && matchInfo.hostId === userId) {
            // Forward the code to the guest
            const guestSocket = this.connectedSocketsByUser.get(matchInfo.guestId);
            if (guestSocket) {
                guestSocket.emit('match_ready', { code: payload.code, type: 'ranked' }); // Assume ranked for now, or fetch from matchInfo
            }
            this.pendingMatches.delete(payload.matchId);
        }
    }

    private async processQueueAndNotify() {
        const matches = this.matchmakingService.processQueue();

        for (const match of matches) {
            // Assumes 1v1 for now
            const groupA = match.teamA[0];
            const groupB = match.teamB[0];
            
            const playerAId = parseInt(groupA.groupId, 10);
            const playerBId = parseInt(groupB.groupId, 10);

            const socketA = this.connectedSocketsByUser.get(playerAId);
            const socketB = this.connectedSocketsByUser.get(playerBId);

            if (socketA && socketB) {
                // Designate A as host, B as guest
                this.pendingMatches.set(match.matchId, { hostId: playerAId, guestId: playerBId });

                // Tell A to create the lobby
                socketA.emit('match_found_host', { matchId: match.matchId, type: match.type });
                // Tell B to wait for the code
                socketB.emit('match_found_guest', { matchId: match.matchId, type: match.type });
            } else {
                // Someone disconnected while in queue or during processing, we should ideally put the other back in queue
                // but for simplicity, just log it.
                if (socketA) socketA.emit('match_error', { reason: 'Opponent disconnected' });
                if (socketB) socketB.emit('match_error', { reason: 'Opponent disconnected' });
            }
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
