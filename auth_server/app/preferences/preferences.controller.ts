import { Body, Controller, Patch, Post, Req, UseGuards } from '@nestjs/common';
import { Request } from 'express';
import { AccessTokenGuard } from '../auth/access-token.guard';
import { UpdateAvatarDto } from '../dto/preferences.dto';
import { SafeUser } from '../types/user.type';
import { PreferencesService } from './preferences.service';

@Controller('preferences')
@UseGuards(AccessTokenGuard)
export class PreferencesController {
    constructor(private readonly preferencesService: PreferencesService) {}

    @Patch('avatar')
    updateAvatar(@Req() req: Request, @Body() dto: UpdateAvatarDto): Promise<SafeUser> {
        return this.preferencesService.updateAvatar(req.auth!.userId, dto.avatar);
    }

    @Post('avatar/purchase')
    purchaseAvatar(@Req() req: Request, @Body() dto: UpdateAvatarDto): Promise<SafeUser> {
        return this.preferencesService.purchaseAvatar(req.auth!.userId, dto.avatar);
    }
}
