import { Injectable, Logger } from '@nestjs/common';
import { QueuedPlayer, Match } from './matchmaking.types';
import { RankService } from './rank.service';
import { Rank } from './matchmaking.types';
import { randomUUID } from 'crypto';

@Injectable()
export class MatchmakingService {
    private static readonly WAIT_TIER_1_MS = 30_000;
    private static readonly WAIT_TIER_2_MS = 90_000;
    private static readonly FORCE_MATCH_MS = 180_000;
    private static readonly HIGH_ELO_WAIT_MS = 120_000;
    private static readonly ELO_BUCKET_SIZE = 50;
    private static readonly MAX_RANKED_DELTA = 400;

    private readonly logger = new Logger(MatchmakingService.name);
    private queue: QueuedPlayer[] = [];

    public addToQueue(player: QueuedPlayer): void {
        this.queue.push({
            ...player,
            searchStartTime: Date.now(),
        });
        this.logger.log(`Player ${player.userId} joined ${player.type} queue (Elo: ${player.elo})`);
    }

    public removeFromQueue(userId: string): void {
        this.queue = this.queue.filter((p) => p.userId !== userId);
        this.logger.log(`Player ${userId} left queue.`);
    }

    public getAllowedDelta(waitTimeMs: number, elo: number): number {
        const waitSeconds = waitTimeMs / 1000;
        const highEloThreshold = RankService.ELO_THRESHOLDS[Rank.GRAND_CHAMPION];

        if (elo >= highEloThreshold && waitSeconds >= MatchmakingService.HIGH_ELO_WAIT_MS / 1000) {
            return Infinity;
        }
        if (waitSeconds < MatchmakingService.WAIT_TIER_1_MS / 1000) {
            return 100;
        }
        if (waitSeconds < MatchmakingService.WAIT_TIER_2_MS / 1000) {
            return 200;
        }
        return MatchmakingService.MAX_RANKED_DELTA;
    }

    private shouldForceMatch(waitA: number, waitB: number, queueSize: number): boolean {
        if (waitA >= MatchmakingService.FORCE_MATCH_MS || waitB >= MatchmakingService.FORCE_MATCH_MS) {
            return true;
        }
        if (
            queueSize === 2 &&
            waitA >= MatchmakingService.WAIT_TIER_2_MS &&
            waitB >= MatchmakingService.WAIT_TIER_2_MS
        ) {
            return true;
        }
        return false;
    }

    private canMatchRanked(a: QueuedPlayer, b: QueuedPlayer, now: number, queueSize: number): boolean {
        const waitA = now - a.searchStartTime;
        const waitB = now - b.searchStartTime;

        if (this.shouldForceMatch(waitA, waitB, queueSize)) {
            return true;
        }

        const highEloThreshold = RankService.ELO_THRESHOLDS[Rank.GRAND_CHAMPION];
        const bothHighElo = a.elo >= highEloThreshold && b.elo >= highEloThreshold;
        if (
            bothHighElo &&
            waitA >= MatchmakingService.HIGH_ELO_WAIT_MS &&
            waitB >= MatchmakingService.HIGH_ELO_WAIT_MS
        ) {
            return true;
        }

        const deltaA = this.getAllowedDelta(waitA, a.elo);
        const deltaB = this.getAllowedDelta(waitB, b.elo);

        if (deltaA === Infinity || deltaB === Infinity) {
            return bothHighElo;
        }

        const eloDiff = Math.abs(a.elo - b.elo);
        return eloDiff <= Math.min(deltaA, deltaB);
    }

    private canMatch(a: QueuedPlayer, b: QueuedPlayer, now: number, queueSize: number): boolean {
        if (a.type !== b.type) {
            return false;
        }
        if (a.type === 'unranked') {
            return true;
        }
        return this.canMatchRanked(a, b, now, queueSize);
    }

    private getEloBucket(elo: number): number {
        return Math.floor(elo / MatchmakingService.ELO_BUCKET_SIZE);
    }

    private findPartner(
        player: QueuedPlayer,
        candidates: QueuedPlayer[],
        matched: Set<string>,
        now: number,
    ): QueuedPlayer | null {
        const queueSize = candidates.length;

        if (player.type === 'unranked') {
            for (const other of candidates) {
                if (other.userId === player.userId || matched.has(other.userId)) {
                    continue;
                }
                return other;
            }
            return null;
        }

        const searchRadius = MatchmakingService.MAX_RANKED_DELTA;
        const minBucket = this.getEloBucket(player.elo - searchRadius);
        const maxBucket = this.getEloBucket(player.elo + searchRadius);

        const buckets = new Map<number, QueuedPlayer[]>();
        for (const candidate of candidates) {
            if (matched.has(candidate.userId) || candidate.userId === player.userId) {
                continue;
            }
            const bucket = this.getEloBucket(candidate.elo);
            if (bucket < minBucket || bucket > maxBucket) {
                continue;
            }
            const list = buckets.get(bucket) ?? [];
            list.push(candidate);
            buckets.set(bucket, list);
        }

        let best: QueuedPlayer | null = null;
        for (let bucket = minBucket; bucket <= maxBucket; bucket++) {
            for (const other of buckets.get(bucket) ?? []) {
                if (!this.canMatch(player, other, now, queueSize)) {
                    continue;
                }
                if (!best || other.searchStartTime < best.searchStartTime) {
                    best = other;
                }
            }
        }

        if (best) {
            return best;
        }

        // Force-match or tiny queue: fall back to a full scan (rare path).
        if (queueSize > 3) {
            return null;
        }

        for (const other of candidates) {
            if (other.userId === player.userId || matched.has(other.userId)) {
                continue;
            }
            if (this.canMatch(player, other, now, queueSize)) {
                if (!best || other.searchStartTime < best.searchStartTime) {
                    best = other;
                }
            }
        }

        return best;
    }

    public processQueue(): Match[] {
        const matches: Match[] = [];
        const now = Date.now();
        const matched = new Set<string>();

        const byWait = [...this.queue].sort((a, b) => a.searchStartTime - b.searchStartTime);

        for (const player of byWait) {
            if (matched.has(player.userId)) {
                continue;
            }

            const partner = this.findPartner(player, this.queue, matched, now);
            if (!partner) {
                continue;
            }

            matched.add(player.userId);
            matched.add(partner.userId);

            matches.push({
                matchId: randomUUID(),
                type: player.type,
                playerA: player,
                playerB: partner,
            });

            this.logger.log(
                `Match created: ${player.userId} vs ${partner.userId} (${player.type}, Elo ${player.elo} vs ${partner.elo})`,
            );
        }

        this.queue = this.queue.filter((p) => !matched.has(p.userId));
        return matches;
    }
}
