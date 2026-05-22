import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { AVATAR_CATALOG, DEFAULT_AVATAR, type AvatarCatalogEntry, type AvatarColor } from '../constants/avatar-catalog';

const SHOP_TIME_ZONE = 'Europe/Paris';
const SHOP_COLORS: AvatarColor[] = ['blue', 'green', 'orange', 'purple'];

export interface AvatarShopPayload {
    items: AvatarCatalogEntry[];
    generated_at: Date;
    next_rotation_at: Date;
}

@Injectable()
export class ShopService implements OnModuleInit, OnModuleDestroy {
    private readonly logger = new Logger(ShopService.name);
    private items: AvatarCatalogEntry[] = [];
    private generatedAt = new Date(0);
    private nextRotationAt = new Date(0);
    private rotationTimer: NodeJS.Timeout | null = null;

    onModuleInit(): void {
        this.rotateShop();
        this.scheduleNextRotation();
    }

    onModuleDestroy(): void {
        if (this.rotationTimer) {
            clearTimeout(this.rotationTimer);
            this.rotationTimer = null;
        }
    }

    getAvatarCatalog(): AvatarCatalogEntry[] {
        return AVATAR_CATALOG;
    }

    getAvatarShop(): AvatarShopPayload {
        return {
            items: this.items,
            generated_at: this.generatedAt,
            next_rotation_at: this.nextRotationAt,
        };
    }

    isAvatarInCurrentShop(avatar: string): boolean {
        return this.items.some((item) => item.path === avatar);
    }

    private rotateShop(): void {
        const previousByColor = new Map(this.items.map((item) => [item.color, item.path]));
        this.generatedAt = new Date();
        this.nextRotationAt = getNextParisMidnight(this.generatedAt);
        this.items = SHOP_COLORS.map((color) => this.pickRandomAvatar(color, previousByColor.get(color)));
        this.logger.log(`Avatar shop rotated with ${this.items.length} items until ${this.nextRotationAt.toISOString()}`);
    }

    private scheduleNextRotation(): void {
        const delay = Math.max(1000, this.nextRotationAt.getTime() - Date.now());
        this.rotationTimer = setTimeout(() => {
            this.rotateShop();
            this.scheduleNextRotation();
        }, delay);
    }

    private pickRandomAvatar(color: AvatarColor, previousPath?: string): AvatarCatalogEntry {
        const candidates = AVATAR_CATALOG.filter((avatar) => avatar.color === color && avatar.path !== DEFAULT_AVATAR);
        const rotationCandidates = candidates.length > 1
            ? candidates.filter((avatar) => avatar.path !== previousPath)
            : candidates;
        return rotationCandidates[Math.floor(Math.random() * rotationCandidates.length)];
    }
}

function getNextParisMidnight(date: Date): Date {
    const { year, month, day } = getZonedDateParts(date, SHOP_TIME_ZONE);
    return zonedDateTimeToUtc(year, month, day + 1, SHOP_TIME_ZONE);
}

function getZonedDateParts(date: Date, timeZone: string): { year: number; month: number; day: number } {
    const parts = new Intl.DateTimeFormat('en-US', {
        timeZone,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
    }).formatToParts(date);

    return {
        year: Number(parts.find((part) => part.type === 'year')?.value),
        month: Number(parts.find((part) => part.type === 'month')?.value),
        day: Number(parts.find((part) => part.type === 'day')?.value),
    };
}

function zonedDateTimeToUtc(year: number, month: number, day: number, timeZone: string): Date {
    const localAsUtcMs = Date.UTC(year, month - 1, day, 0, 0, 0, 0);
    let utcMs = localAsUtcMs;

    for (let i = 0; i < 3; i += 1) {
        const offsetMs = getTimeZoneOffsetMs(new Date(utcMs), timeZone);
        const nextUtcMs = localAsUtcMs - offsetMs;
        if (nextUtcMs === utcMs) break;
        utcMs = nextUtcMs;
    }

    return new Date(utcMs);
}

function getTimeZoneOffsetMs(date: Date, timeZone: string): number {
    const parts = new Intl.DateTimeFormat('en-US', {
        timeZone,
        hourCycle: 'h23',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
    }).formatToParts(date);
    const part = (type: string) => Number(parts.find((entry) => entry.type === type)?.value);
    const zonedAsUtcMs = Date.UTC(
        part('year'),
        part('month') - 1,
        part('day'),
        part('hour'),
        part('minute'),
        part('second'),
        0,
    );

    return zonedAsUtcMs - date.getTime();
}
