import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';
import { DatabaseModule } from './database/database.module';
import { AuthModule } from './auth/auth.module';
import { SocialModule } from './social/social.module';
import { LeaderboardModule } from './leaderboard/leaderboard.module';
import { MatchModule } from './match/match.module';
import { ProfileModule } from './profile/profile.module';
import { UsersModule } from './users/users.module';
import { MatchmakingModule } from './matchmaking/matchmaking.module';
import { ShopModule } from './shop/shop.module';
import { PreferencesModule } from './preferences/preferences.module';

// global throttle; stricter limits on auth/login and auth/register in controller
@Module({
    imports: [
        ThrottlerModule.forRoot([{ ttl: 60000, limit: 60 }]),
        DatabaseModule,
        UsersModule,
        AuthModule,
        SocialModule,
        LeaderboardModule,
        MatchModule,
        ProfileModule,
        MatchmakingModule,
        ShopModule,
        PreferencesModule,
    ],
    providers: [{ provide: APP_GUARD, useClass: ThrottlerGuard }],
})
export class AppModule { }
