import { BadRequestException, Injectable, UnauthorizedException } from '@nestjs/common';
import { UsersService } from '../users/users.service';
import { AuthService } from '../auth/auth.service';
import { ShopService } from '../shop/shop.service';
import { SafeUser } from '../types/user.type';
import { isKnownAvatar } from '../constants/avatar-catalog';

@Injectable()
export class PreferencesService {
    constructor(
        private readonly usersService: UsersService,
        private readonly authService: AuthService,
        private readonly shopService: ShopService,
    ) {}

    async updateAvatar(userId: number, avatar: string): Promise<SafeUser> {
        if (!isKnownAvatar(avatar)) {
            throw new BadRequestException('invalid_avatar');
        }
        const ownsAvatar = await this.usersService.ownsAvatar(userId, avatar);
        if (!ownsAvatar) {
            throw new BadRequestException('avatar_locked');
        }
        const user = await this.usersService.updateAvatar(userId, avatar);
        if (!user) {
            throw new UnauthorizedException('user not found');
        }
        return this.authService.buildSafeUser(user);
    }

    async purchaseAvatar(userId: number, avatar: string): Promise<SafeUser> {
        if (!isKnownAvatar(avatar)) {
            throw new BadRequestException('invalid_avatar');
        }
        const ownsAvatar = await this.usersService.ownsAvatar(userId, avatar);
        if (!ownsAvatar && !this.shopService.isAvatarInCurrentShop(avatar)) {
            throw new BadRequestException('avatar_not_in_shop');
        }

        try {
            const user = await this.usersService.purchaseAvatar(userId, avatar);
            if (!user) {
                throw new UnauthorizedException('user not found');
            }
            return this.authService.buildSafeUser(user);
        } catch (err) {
            if ((err as Error).message === 'not_enough_coins') {
                throw new BadRequestException('not_enough_coins');
            }
            throw err;
        }
    }
}
