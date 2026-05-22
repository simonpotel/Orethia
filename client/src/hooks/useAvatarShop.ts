import { useEffect, useState } from 'react';
import { DEFAULT_PROFILE_AVATAR, LOCAL_PROFILE_AVATAR_CATALOG, type ProfileAvatarOption } from '@/constants/avatars';
import { authService, type AvatarShopPayload } from '@/services/authService';

const SHOP_TIME_ZONE = 'Europe/Paris';
const SHOP_COLORS: ProfileAvatarOption['color'][] = ['blue', 'green', 'orange', 'purple'];

function createFallbackShop(): AvatarShopPayload {
    const items = SHOP_COLORS.map((color) => {
        return LOCAL_PROFILE_AVATAR_CATALOG.find((avatar) => avatar.color === color && avatar.path !== DEFAULT_PROFILE_AVATAR)
            ?? LOCAL_PROFILE_AVATAR_CATALOG.find((avatar) => avatar.color === color)
            ?? LOCAL_PROFILE_AVATAR_CATALOG[0];
    });
    const generatedAt = new Date();
    return {
        items,
        generated_at: generatedAt.toISOString(),
        next_rotation_at: getNextParisMidnight(generatedAt).toISOString(),
    };
}

let cachedShop: AvatarShopPayload | null = null;
let pendingShop: Promise<AvatarShopPayload> | null = null;

function isShopExpired(shop: AvatarShopPayload): boolean {
    return new Date(shop.next_rotation_at).getTime() <= Date.now();
}

async function loadAvatarShop(force = false): Promise<AvatarShopPayload> {
    if (cachedShop && !force && !isShopExpired(cachedShop)) return cachedShop;
    if (!pendingShop) {
        pendingShop = authService.avatarShop().then((shop) => {
            cachedShop = shop.items.length ? shop : createFallbackShop();
            pendingShop = null;
            return cachedShop;
        }).catch((err) => {
            pendingShop = null;
            throw err;
        });
    }
    return pendingShop;
}

export function useAvatarShop() {
    const [shop, setShop] = useState<AvatarShopPayload>(cachedShop ?? createFallbackShop());
    const [isLoading, setIsLoading] = useState(!cachedShop || isShopExpired(cachedShop));
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        let alive = true;
        let rotationTimer: number | null = null;

        const scheduleRefresh = (nextShop: AvatarShopPayload) => {
            if (rotationTimer !== null) {
                window.clearTimeout(rotationTimer);
            }
            const delay = Math.max(1000, new Date(nextShop.next_rotation_at).getTime() - Date.now() + 1000);
            rotationTimer = window.setTimeout(() => refreshShop(true), delay);
        };

        const refreshShop = (force = false) => {
            setIsLoading(!cachedShop || force);
            loadAvatarShop(force)
                .then((nextShop) => {
                    if (!alive) return;
                    setShop(nextShop);
                    setError(null);
                    scheduleRefresh(nextShop);
                })
                .catch((err) => {
                    if (!alive) return;
                    const fallback = createFallbackShop();
                    setShop(fallback);
                    setError((err as Error).message);
                    scheduleRefresh(fallback);
                })
                .finally(() => {
                    if (alive) setIsLoading(false);
                });
        };

        refreshShop();

        return () => {
            alive = false;
            if (rotationTimer !== null) {
                window.clearTimeout(rotationTimer);
            }
        };
    }, []);

    return { shop, isLoading, error };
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
