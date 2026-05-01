import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { Request } from 'express';

@Injectable()
export class InternalGuard implements CanActivate {
    async canActivate(context: ExecutionContext): Promise<boolean> {
        const req = context.switchToHttp().getRequest<Request>();
        const secret = req.headers['x-internal-secret'];
        const internalSecret = process.env.INTERNAL_API_SECRET;

        if (!internalSecret) {
            // If secret is not configured, we might want to block everything or log a warning
            // For safety, let's block if it's not configured but expected.
            throw new UnauthorizedException('Internal secret not configured on server');
        }

        if (!secret || secret !== internalSecret) {
            throw new UnauthorizedException('Invalid or missing internal secret');
        }
        return true;
    }
}
