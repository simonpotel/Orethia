import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { ShopModule } from '../shop/shop.module';
import { UsersModule } from '../users/users.module';
import { PreferencesController } from './preferences.controller';
import { PreferencesService } from './preferences.service';

@Module({
    imports: [AuthModule, UsersModule, ShopModule],
    controllers: [PreferencesController],
    providers: [PreferencesService],
})
export class PreferencesModule {}
