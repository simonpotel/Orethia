import {
    Controller,
    Post,
    Body,
    Headers,
    UnauthorizedException,
    Get,
    Req,
    UseGuards,
    Delete,
    Param,
    ParseIntPipe,
    Patch,
} from '@nestjs/common';
import { Request } from 'express';
import { Throttle } from '@nestjs/throttler';
import { AuthService } from './auth.service';
import { AccessTokenGuard } from './access-token.guard';
import { AuthResult, SafeUser, SessionListItem } from '../types/user.type';
import { ValidateResult } from '../types/token.type';
import { RegisterDto, LoginDto, UpdateAvatarDto } from '../dto/auth.dto';
import { AuthRequestMeta } from '../types/session.type';
import { hashClientIp } from '../utils/hashing';
import { AVATAR_CATALOG, type AvatarCatalogEntry } from '../constants/avatar-catalog';

@Controller('auth')
export class AuthController {
    constructor(private readonly authService: AuthService) { }

    // parse ip / ua / optional device label for session rows
    private metaFromReq(req: Request, dto: { device_label?: string }): AuthRequestMeta {
        const fwd = req.headers['x-forwarded-for'];
        const raw =
            typeof fwd === 'string' && fwd.length > 0
                ? fwd.split(',')[0].trim()
                : req.ip || req.socket?.remoteAddress || '';
        const ip = raw || '0.0.0.0';
        const ua = req.headers['user-agent'];
        return {
            device_label: dto.device_label ?? null,
            user_agent: typeof ua === 'string' ? ua.slice(0, 512) : null,
            ip_hash: hashClientIp(ip),
        };
    }

    @Throttle({ default: { limit: 8, ttl: 60000 } })
    @Post('register')
    async register(@Req() req: Request, @Body() dto: RegisterDto): Promise<AuthResult> {
        return this.authService.register(dto, this.metaFromReq(req, dto));
    }

    @Throttle({ default: { limit: 8, ttl: 60000 } })
    @Post('login')
    async login(@Req() req: Request, @Body() dto: LoginDto): Promise<AuthResult> {
        return this.authService.login(dto, this.metaFromReq(req, dto));
    }

    @Post('logout')
    async logout(@Headers('authorization') auth: string): Promise<{ success: boolean }> {
        if (!auth || !auth.startsWith('Bearer ')) {
            throw new UnauthorizedException('missing access token');
        }
        const token = auth.substring(7);
        return this.authService.logout(token);
    }

    @Get('validate')
    async validate(@Headers('authorization') auth: string): Promise<ValidateResult> {
        if (!auth || !auth.startsWith('Bearer ')) {
            return { valid: false, user_id: 0, pseudo: '', session_id: 0, type: '', expires_at: new Date(0) };
        }
        const token = auth.substring(7);
        return this.authService.validate(token);
    }

    @Post('refresh')
    async refresh(@Headers('authorization') auth: string): Promise<AuthResult> {
        if (!auth || !auth.startsWith('Bearer ')) {
            throw new UnauthorizedException('missing refresh token');
        }
        const token = auth.substring(7);
        return this.authService.refresh(token);
    }

    @UseGuards(AccessTokenGuard)
    @Get('sessions')
    async sessions(@Req() req: Request): Promise<SessionListItem[]> {
        const auth = req.headers.authorization as string;
        return this.authService.listSessions(auth.substring(7));
    }

    @UseGuards(AccessTokenGuard)
    @Delete('sessions/:id')
    async deleteSession(
        @Req() req: Request,
        @Param('id', ParseIntPipe) id: number
    ): Promise<{ success: boolean }> {
        const auth = req.headers.authorization as string;
        return this.authService.revokeSession(auth.substring(7), id);
    }

    @UseGuards(AccessTokenGuard)
    @Patch('avatar')
    async updateAvatar(@Req() req: Request, @Body() dto: UpdateAvatarDto): Promise<SafeUser> {
        return this.authService.updateAvatar(req.auth!.userId, dto.avatar);
    }

    @UseGuards(AccessTokenGuard)
    @Post('avatar/purchase')
    async purchaseAvatar(@Req() req: Request, @Body() dto: UpdateAvatarDto): Promise<SafeUser> {
        return this.authService.purchaseAvatar(req.auth!.userId, dto.avatar);
    }

    @Get('avatar/catalog')
    async avatarCatalog(): Promise<AvatarCatalogEntry[]> {
        return AVATAR_CATALOG;
    }

    @UseGuards(AccessTokenGuard)
    @Post('logout-all')
    async logoutAll(@Req() req: Request): Promise<{ success: boolean }> {
        const auth = req.headers.authorization as string;
        return this.authService.logoutAll(auth.substring(7));
    }
}
