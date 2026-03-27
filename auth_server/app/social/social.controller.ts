import {
    Body,
    Controller,
    Delete,
    Get,
    Param,
    ParseIntPipe,
    Post,
    Query,
    Req,
    UseGuards,
    DefaultValuePipe,
} from '@nestjs/common';
import { Request } from 'express';
import { AccessTokenGuard } from '../auth/access-token.guard';
import { FriendRequestDto, SendFriendMessageDto } from '../dto/social.dto';
import { SocialService } from './social.service';

@UseGuards(AccessTokenGuard)
@Controller('social')
export class SocialController {
    constructor(private readonly social: SocialService) { }

    @Post('friends/requests')
    async requestFriend(@Req() req: Request, @Body() dto: FriendRequestDto) {
        // req.auth est défini par AccessTokenGuard
        return this.social.requestFriend(req.auth!.userId, dto.user_id);
    }

    @Get('friends/requests')
    async listRequests(@Req() req: Request) {
        return this.social.listRequests(req.auth!.userId);
    }

    @Post('friends/requests/:userId/accept')
    async acceptRequest(@Req() req: Request, @Param('userId', ParseIntPipe) userId: number) {
        return this.social.acceptFriend(req.auth!.userId, userId);
    }

    @Delete('friends/:userId')
    async removeFriend(@Req() req: Request, @Param('userId', ParseIntPipe) userId: number) {
        return this.social.removeFriend(req.auth!.userId, userId);
    }

    @Get('friends')
    async listFriends(@Req() req: Request) {
        return this.social.listFriends(req.auth!.userId);
    }

    @Post('friends/:userId/messages')
    async sendMessage(
        @Req() req: Request,
        @Param('userId', ParseIntPipe) userId: number,
        @Body() dto: SendFriendMessageDto
    ) {
        return this.social.sendMessage(req.auth!.userId, userId, dto.body);
    }

    @Get('friends/:userId/messages')
    async listMessages(
        @Req() req: Request,
        @Param('userId', ParseIntPipe) userId: number,
        @Query('limit', new DefaultValuePipe('50')) limitRaw: string,
        @Query('before_id') beforeRaw?: string
    ) {
        // query params sont des strings (pas de transform global)
        const limit = Number.parseInt(limitRaw, 10);
        const beforeId = beforeRaw ? Number.parseInt(beforeRaw, 10) : undefined;
        const safeLimit = Number.isFinite(limit) ? Math.max(1, Math.min(200, limit)) : 50;
        const safeBefore = beforeId && Number.isFinite(beforeId) ? beforeId : undefined;
        return this.social.listMessages(req.auth!.userId, userId, { limit: safeLimit, beforeId: safeBefore });
    }
}

