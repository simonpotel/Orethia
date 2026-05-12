import { Injectable, Logger } from '@nestjs/common';
import { MatchmakingGroup, Match } from './matchmaking.types';
import { RankService } from './rank.service';
import { Rank } from './matchmaking.types';
import { randomUUID } from 'crypto';

@Injectable()
export class MatchmakingService {
    private readonly logger = new Logger(MatchmakingService.name);
    private queue: MatchmakingGroup[] = [];

    constructor(private readonly rankService: RankService) {}

    /**
     * Adds a group (or solo player) to the matchmaking queue.
     * @param group The group to add
     */
    public addToQueue(group: MatchmakingGroup): void {
        this.rankService.validatePremadeGroup(group.players);
        this.queue.push({
            ...group,
            searchStartTime: Date.now(),
        });
        this.logger.log(`Group ${group.groupId} joined queue. Average Elo: ${group.averageElo}`);
        
        // We rely on the Gateway's setInterval to process and notify
    }

    /**
     * Removes a group from the queue.
     * @param groupId The ID of the group to remove
     */
    public removeFromQueue(groupId: string): void {
        this.queue = this.queue.filter(g => g.groupId !== groupId);
        this.logger.log(`Group ${groupId} left queue.`);
    }

    /**
     * Calculates the allowed Elo delta based on wait time.
     * @param waitTimeMs Wait time in milliseconds
     * @param averageElo The average Elo of the group
     * @returns The allowed Elo delta, or Infinity for High Elo exception
     */
    public getAllowedDelta(waitTimeMs: number, averageElo: number): number {
        const waitTimeSeconds = waitTimeMs / 1000;

        // Exception for Grand Champion and Orethian Legend (>= 3300)
        if (averageElo >= RankService.ELO_THRESHOLDS[Rank.GRAND_CHAMPION] && waitTimeSeconds >= 120) {
            // Infinity indicates no upper bound (or any bound), but will be handled specially
            // They can face any player >= 3300
            return Infinity; 
        }

        if (waitTimeSeconds < 30) {
            return 100;
        } else if (waitTimeSeconds < 90) {
            return 200;
        } else {
            return 400; // Strict limit at 90s+
        }
    }

    /**
     * Checks if two groups can match with each other based on their respective allowed deltas.
     */
    private canMatch(groupA: MatchmakingGroup, groupB: MatchmakingGroup, now: number): boolean {
        // Must be queueing for the same type of match
        if (groupA.type !== groupB.type) {
            return false;
        }

        // Unranked matches ignore Elo rules and can match immediately
        if (groupA.type === 'unranked') {
            return true;
        }

        // Simple logic assuming 1v1 groups or groups representing an entire team.

        // For a real game, you might combine smaller groups to form a team,
        // but this logic assumes matching one entity to another entity (e.g. 1v1, or full team vs full team).
        
        const waitTimeA = now - groupA.searchStartTime;
        const waitTimeB = now - groupB.searchStartTime;

        const deltaA = this.getAllowedDelta(waitTimeA, groupA.averageElo);
        const deltaB = this.getAllowedDelta(waitTimeB, groupB.averageElo);

        const eloDiff = Math.abs(groupA.averageElo - groupB.averageElo);

        // High Elo exception check
        const isHighEloA = groupA.averageElo >= RankService.ELO_THRESHOLDS[Rank.GRAND_CHAMPION];
        const isHighEloB = groupB.averageElo >= RankService.ELO_THRESHOLDS[Rank.GRAND_CHAMPION];

        if (deltaA === Infinity && deltaB === Infinity) {
            return isHighEloA && isHighEloB;
        }

        if (deltaA === Infinity) {
            // A has no limit, so A can match with B if B's delta allows it AND B is also high Elo
            return eloDiff <= deltaB && isHighEloB;
        }

        if (deltaB === Infinity) {
            // B has no limit, so B can match with A if A's delta allows it AND A is also high Elo
            return eloDiff <= deltaA && isHighEloA;
        }

        // Mutual agreement: both deltas must allow the elo difference
        return eloDiff <= deltaA && eloDiff <= deltaB;
    }

    /**
     * Processes the queue to find matches.
     * Should be called periodically via a Cron or Interval.
     */
    public processQueue(): Match[] {
        const matchesCreated: Match[] = [];
        const now = Date.now();

        // Sort queue by wait time (longest waiting first)
        this.queue.sort((a, b) => a.searchStartTime - b.searchStartTime);

        const matchedIndices = new Set<number>();

        for (let i = 0; i < this.queue.length; i++) {
            if (matchedIndices.has(i)) continue;

            const groupA = this.queue[i];

            for (let j = i + 1; j < this.queue.length; j++) {
                if (matchedIndices.has(j)) continue;

                const groupB = this.queue[j];

                if (this.canMatch(groupA, groupB, now)) {
                    // Match found!
                    matchedIndices.add(i);
                    matchedIndices.add(j);

                    const match: Match = {
                        matchId: randomUUID(),
                        type: groupA.type,
                        teamA: [groupA],

                        teamB: [groupB],
                        averageEloA: groupA.averageElo,
                        averageEloB: groupB.averageElo,
                    };

                    matchesCreated.push(match);
                    this.logger.log(`Match created: ${match.matchId} (Elo A: ${groupA.averageElo}, Elo B: ${groupB.averageElo})`);
                    break; // Move to next groupA
                }
            }
        }

        // Remove matched groups from queue
        this.queue = this.queue.filter((_, index) => !matchedIndices.has(index));

        return matchesCreated;
    }
}
