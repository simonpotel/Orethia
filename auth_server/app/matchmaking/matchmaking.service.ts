import { Injectable, Logger } from '@nestjs/common';
import { QueuedPlayer, Match } from './matchmaking.types';
import { randomUUID } from 'crypto';

@Injectable()
export class MatchmakingService {
    private static readonly FORCE_MATCH_RANKED_MS = 30_000;
    private static readonly FORCE_MATCH_UNRANKED_MS = 10_000;
    private static readonly MAX_LOBBY_SIZE = 9;
    private static readonly MIN_LOBBY_SIZE = 2;
    private static readonly DELTA_START = 100;
    private static readonly DELTA_MAX = 400;
    private static readonly DELTA_GROWTH_PER_SEC = 10;

    private forceMatchMs(type: 'ranked' | 'unranked'): number {
        return type === 'ranked'
            ? MatchmakingService.FORCE_MATCH_RANKED_MS
            : MatchmakingService.FORCE_MATCH_UNRANKED_MS;
    }

    private readonly logger = new Logger(MatchmakingService.name);
    private rankedQueue: QueuedPlayer[] = [];
    private unrankedQueue: QueuedPlayer[] = [];
    private rankedReadySince: number | null = null;
    private unrankedReadySince: number | null = null;

    public addToQueue(player: QueuedPlayer): void {
        const entry = { ...player, searchStartTime: player.searchStartTime || Date.now() };
        if (player.type === 'ranked') {
            this.rankedQueue.push(entry);
        } else {
            this.unrankedQueue.push(entry);
        }
        this.updateReadySince(player.type);
        this.logQueueSizes(`+ ${player.userId} (${player.type}, elo ${player.elo})`);
    }

    public removeFromQueue(userId: string): void {
        const before = this.rankedQueue.length + this.unrankedQueue.length;
        this.rankedQueue = this.rankedQueue.filter((p) => p.userId !== userId);
        this.unrankedQueue = this.unrankedQueue.filter((p) => p.userId !== userId);
        this.updateReadySince('ranked');
        this.updateReadySince('unranked');
        if (this.rankedQueue.length + this.unrankedQueue.length !== before) {
            this.logQueueSizes(`- ${userId}`);
        }
    }

    private updateReadySince(type: 'ranked' | 'unranked', now = Date.now()): void {
        const queue = type === 'ranked' ? this.rankedQueue : this.unrankedQueue;
        const hasMinimumPlayers = queue.length >= MatchmakingService.MIN_LOBBY_SIZE;

        if (type === 'ranked') {
            this.rankedReadySince = hasMinimumPlayers
                ? (this.rankedReadySince ?? now)
                : null;
            return;
        }

        this.unrankedReadySince = hasMinimumPlayers
            ? (this.unrankedReadySince ?? now)
            : null;
    }

    private getReadySince(type: 'ranked' | 'unranked'): number | null {
        return type === 'ranked' ? this.rankedReadySince : this.unrankedReadySince;
    }

    private logQueueSizes(reason: string): void {
        const r = this.rankedQueue.length;
        const u = this.unrankedQueue.length;
        if (r + u >= 1) {
            this.logger.log(`Queue update [${reason}] → ranked=${r}, unranked=${u}`);
        }
    }

    public getStatusFor(userId: string): { type: 'ranked' | 'unranked'; queueSize: number; waitedMs: number; forceStartInMs: number | null } | null {
        const queues: Array<{ type: 'ranked' | 'unranked'; arr: QueuedPlayer[] }> = [
            { type: 'ranked', arr: this.rankedQueue },
            { type: 'unranked', arr: this.unrankedQueue },
        ];
        for (const { type, arr } of queues) {
            const me = arr.find((p) => p.userId === userId);
            if (!me) continue;
            const now = Date.now();
            this.updateReadySince(type, now);
            const readySince = this.getReadySince(type);
            const forceStartInMs = arr.length >= MatchmakingService.MIN_LOBBY_SIZE
                ? Math.max(0, this.forceMatchMs(type) - Math.max(0, now - (readySince ?? now)))
                : null;
            return {
                type,
                queueSize: arr.length,
                waitedMs: now - me.searchStartTime,
                forceStartInMs,
            };
        }
        return null;
    }

    public getAllowedDelta(waitMs: number): number {
        const seconds = Math.floor(waitMs / 1000);
        return Math.min(
            MatchmakingService.DELTA_START + seconds * MatchmakingService.DELTA_GROWTH_PER_SEC,
            MatchmakingService.DELTA_MAX,
        );
    }

    public processQueue(): Match[] {
        const now = Date.now();
        this.updateReadySince('ranked', now);
        this.updateReadySince('unranked', now);
        const ranked = this.buildMatches(this.rankedQueue, now, true);
        const unranked = this.buildMatches(this.unrankedQueue, now, false);

        const matchedIds = new Set<string>([
            ...ranked.matchedUserIds,
            ...unranked.matchedUserIds,
        ]);
        this.rankedQueue = this.rankedQueue.filter((p) => !matchedIds.has(p.userId));
        this.unrankedQueue = this.unrankedQueue.filter((p) => !matchedIds.has(p.userId));
        this.updateReadySince('ranked', now);
        this.updateReadySince('unranked', now);

        return [...ranked.matches, ...unranked.matches];
    }

    private buildMatches(queue: QueuedPlayer[], now: number, ranked: boolean): { matches: Match[]; matchedUserIds: Set<string> } {
        const matches: Match[] = [];
        const matchedUserIds = new Set<string>();
        const sorted = [...queue].sort((a, b) => a.searchStartTime - b.searchStartTime);

        for (const seed of sorted) {
            if (matchedUserIds.has(seed.userId)) continue;

            const seedWait = now - seed.searchStartTime;
            const forceThreshold = this.forceMatchMs(seed.type);
            const readySince = this.getReadySince(seed.type);
            const forceAllowed = readySince !== null && now - readySince >= forceThreshold;
            const candidates = sorted
                .filter((p) => p.userId !== seed.userId && !matchedUserIds.has(p.userId))
                .filter((p) => {
                    if (!ranked || forceAllowed) return true;
                    const wait = Math.max(seedWait, now - p.searchStartTime);
                    return Math.abs(seed.elo - p.elo) <= this.getAllowedDelta(wait);
                })
                .sort((a, b) => Math.abs(a.elo - seed.elo) - Math.abs(b.elo - seed.elo));

            const totalAvailable = candidates.length + 1;
            const canFillMax = totalAvailable >= MatchmakingService.MAX_LOBBY_SIZE;
            const canForce = forceAllowed && totalAvailable >= MatchmakingService.MIN_LOBBY_SIZE;

            if (!canFillMax && !canForce) continue;

            const take = canFillMax ? MatchmakingService.MAX_LOBBY_SIZE - 1 : Math.min(candidates.length, MatchmakingService.MAX_LOBBY_SIZE - 1);
            const players = [seed, ...candidates.slice(0, take)];
            for (const p of players) matchedUserIds.add(p.userId);

            matches.push({
                matchId: randomUUID(),
                type: seed.type,
                players,
            });

            this.logger.log(`Match created with ${players.length} players (${seed.type})`);
        }

        return { matches, matchedUserIds };
    }
}
