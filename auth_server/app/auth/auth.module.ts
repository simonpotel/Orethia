import { Module } from '@nestjs/common';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { AccessTokenGuard } from './access-token.guard';
import { SessionsService } from './sessions.service';
import { TokensService } from './tokens.service';
import { ProfileModule } from '../profile/profile.module';
import { UsersModule } from '../users/users.module';

@Module({
    imports: [UsersModule, ProfileModule],
    controllers: [AuthController],
    providers: [AuthService, AccessTokenGuard, SessionsService, TokensService],
    exports: [AuthService, AccessTokenGuard],
})
export class AuthModule { }
