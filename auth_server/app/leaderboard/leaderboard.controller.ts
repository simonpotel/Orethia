import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { LeaderboardService } from './leaderboard.service';
import { AccessTokenGuard } from '../auth/access-token.guard';

@Controller('leaderboard')
@UseGuards(AccessTokenGuard)
export class LeaderboardController {
    constructor(private readonly leaderboardService: LeaderboardService) {}

    @Get()
    async getLeaderboard(@Query('mode') mode?: string) {
        const validMode = mode === 'ranked' ? 'ranked' : 'unranked';
        return this.leaderboardService.getLeaderboard(validMode, 100);
    }
}
