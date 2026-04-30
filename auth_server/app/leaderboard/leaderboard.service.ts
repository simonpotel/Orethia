import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';

@Injectable()
export class LeaderboardService {
    constructor(private readonly db: DatabaseService) {}

    async getLeaderboard(mode: 'ranked' | 'unranked', limit: number = 100) {
        return this.db.getLeaderboard(mode, limit);
    }
}
