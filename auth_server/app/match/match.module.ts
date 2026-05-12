import { Module } from '@nestjs/common';
import { MatchController } from './match.controller';
import { MatchService } from './match.service';
import { UsersModule } from '../users/users.module';
import { MatchmakingModule } from '../matchmaking/matchmaking.module';

@Module({
    imports: [UsersModule, MatchmakingModule],
    controllers: [MatchController],
    providers: [MatchService],
})
export class MatchModule {}
