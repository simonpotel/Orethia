import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { Request } from 'express';
import { AuthService } from './auth.service';

// after valid bearer access token, sets req.auth { userId, sessionId }
@Injectable()
export class AccessTokenGuard implements CanActivate {
    constructor(private readonly authService: AuthService) { }

    async canActivate(context: ExecutionContext): Promise<boolean> {
        const req = context.switchToHttp().getRequest<Request>();
        const auth = req.headers.authorization;
        if (!auth || !auth.startsWith('Bearer ')) {
            throw new UnauthorizedException('missing access token');
        }
        const result = await this.authService.validate(auth.substring(7));
        if (!result.valid) {
            throw new UnauthorizedException('invalid token');
        }
        req.auth = { userId: result.user_id, sessionId: result.session_id };
        return true;
    }
}
