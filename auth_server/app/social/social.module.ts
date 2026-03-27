import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { AccessTokenGuard } from '../auth/access-token.guard';
import { SocialController } from './social.controller';
import { SocialService } from './social.service';

@Module({
    imports: [AuthModule],
    controllers: [SocialController],
    providers: [SocialService, AccessTokenGuard],
})
export class SocialModule { }

