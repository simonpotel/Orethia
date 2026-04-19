import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { SocialGateway } from './social.gateway';
import { SocialService } from './social.service';

@Module({
    imports: [AuthModule],
    providers: [SocialGateway, SocialService],
})
export class SocialModule { }
