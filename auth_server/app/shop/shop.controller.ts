import { Controller, Get } from '@nestjs/common';
import { type AvatarCatalogEntry } from '../constants/avatar-catalog';
import { ShopService, type AvatarShopPayload } from './shop.service';

@Controller('shop')
export class ShopController {
    constructor(private readonly shopService: ShopService) {}

    @Get('avatar/catalog')
    avatarCatalog(): AvatarCatalogEntry[] {
        return this.shopService.getAvatarCatalog();
    }

    @Get('avatar')
    avatarShop(): AvatarShopPayload {
        return this.shopService.getAvatarShop();
    }
}
