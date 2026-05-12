import { Module } from '@nestjs/common';
import { MatchmakingService } from './matchmaking.service';
import { RankService } from './rank.service';
import { EloCalculator } from './elo.calculator';
import { MatchmakingGateway } from './matchmaking.gateway';
import { UsersModule } from '../users/users.module';
import { AuthModule } from '../auth/auth.module';


@Module({
    imports: [UsersModule, AuthModule],
    providers: [MatchmakingService, RankService, EloCalculator, MatchmakingGateway],
    exports: [MatchmakingService, RankService, EloCalculator],
})
export class MatchmakingModule {}
