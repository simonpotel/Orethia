import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { UsersModule } from '../users/users.module';
import { SocialGateway } from './social.gateway';
import { SocialService } from './social.service';

@Module({
    imports: [AuthModule, UsersModule],
    providers: [SocialGateway, SocialService],
})
export class SocialModule { }
