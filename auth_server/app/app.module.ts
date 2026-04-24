import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';
import { DatabaseModule } from './database/database.module';
import { AuthModule } from './auth/auth.module';
import { SocialModule } from './social/social.module';
import { LeaderboardModule } from './leaderboard/leaderboard.module';
import { MatchModule } from './match/match.module';

// global throttle; stricter limits on auth/login and auth/register in controller
@Module({
    imports: [
        ThrottlerModule.forRoot([{ ttl: 60000, limit: 60 }]),
        DatabaseModule,
        AuthModule,
        SocialModule,
        LeaderboardModule,
        MatchModule,
    ],
    providers: [{ provide: APP_GUARD, useClass: ThrottlerGuard }],
})
export class AppModule { }
