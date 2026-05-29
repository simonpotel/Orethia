import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '@/hooks/useAuth';
import { useAvatarCatalog } from '@/hooks/useAvatarCatalog';
import { useAvatarShop } from '@/hooks/useAvatarShop';
import { AvatarShopCard } from '@/components/shop/AvatarShopCard';
import { DEFAULT_PROFILE_AVATAR } from '@/constants/avatars';

const SHOP_REVEALS_STORAGE_PREFIX = 'orethia_shop_reveals';

function readRevealedAvatars(storageKey: string, allowedAvatars: Set<string>): Set<string> {
    if (typeof window === 'undefined') return new Set();

    try {
        const rawValue = window.localStorage.getItem(storageKey);
        if (!rawValue) return new Set();

        const parsedValue = JSON.parse(rawValue);
        if (!Array.isArray(parsedValue)) return new Set();

        return new Set(parsedValue.filter((avatar): avatar is string => typeof avatar === 'string' && allowedAvatars.has(avatar)));
    } catch {
        return new Set();
    }
}

function writeRevealedAvatars(storageKey: string, avatars: Set<string>) {
    if (typeof window === 'undefined') return;

    try {
        window.localStorage.setItem(storageKey, JSON.stringify([...avatars]));
    } catch {
        // The reveal state is cosmetic, so storage failures should not block the shop.
    }
}

function shopErrorLabel(error: string | null, t: (key: string, fallback: string) => string): string | null {
    if (!error) return null;
    if (error === 'not_enough_coins') return t('shop.errors.not_enough_coins', 'Not enough coins');
    if (error === 'avatar_locked') return t('shop.errors.avatar_locked', 'Avatar locked');
    if (error === 'avatar_not_in_shop') return t('shop.errors.avatar_not_in_shop', 'Avatar not in shop');
    return error;
}

function formatCountdown(value: string, now: number): string {
    const target = new Date(value).getTime();
    if (Number.isNaN(target)) return '--:--:--';
    const remaining = Math.max(0, target - now);
    const hours = Math.floor(remaining / 3_600_000);
    const minutes = Math.floor((remaining % 3_600_000) / 60_000);
    const seconds = Math.floor((remaining % 60_000) / 1000);
    return [hours, minutes, seconds].map((part) => String(part).padStart(2, '0')).join(':');
}

function CountdownText({ value }: { value: string }) {
    return (
        <div className="flex w-[9.5ch] shrink-0 items-center justify-end font-cinzel text-4xl font-black leading-none tracking-normal text-[#F5D76E] [text-shadow:0_0_18px_rgba(245,215,110,0.4)] sm:text-5xl">
            {value.split('').map((char, index) => (
                <span
                    key={`${char}-${index}`}
                    className={char === ':' ? 'w-[0.5ch] text-center' : 'w-[1ch] text-center'}
                >
                    {char}
                </span>
            ))}
        </div>
    );
}

export function ShopView() {
    const { t } = useTranslation();
    const { user, purchaseAvatar, updateAvatar } = useAuth();
    const { avatars: catalogAvatars, error: catalogError } = useAvatarCatalog();
    const { shop, isLoading: isShopLoading, error: shopError } = useAvatarShop();
    const [busyAvatar, setBusyAvatar] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [now, setNow] = useState(() => Date.now());
    const [revealedAvatars, setRevealedAvatars] = useState<Set<string>>(() => new Set());
    const shopItems = shop.items;
    const shopItemKey = shopItems.map((avatar) => avatar.path).join('|');
    const shopRevealStorageKey = useMemo(
        () => `${SHOP_REVEALS_STORAGE_PREFIX}:${shop.generated_at}:${shopItemKey}`,
        [shop.generated_at, shopItemKey],
    );

    useEffect(() => {
        const timer = window.setInterval(() => setNow(Date.now()), 1000);
        return () => window.clearInterval(timer);
    }, []);

    useEffect(() => {
        const allowedAvatars = new Set(shopItemKey ? shopItemKey.split('|') : []);
        setRevealedAvatars(readRevealedAvatars(shopRevealStorageKey, allowedAvatars));
    }, [shopRevealStorageKey, shopItemKey]);

    if (!user) return null;

    const currentAvatar = user.avatar || DEFAULT_PROFILE_AVATAR;
    const ownedAvatars = user.owned_avatar_paths?.length ? user.owned_avatar_paths : [DEFAULT_PROFILE_AVATAR];
    const ownedCount = ownedAvatars.length;
    const catalogCount = catalogAvatars.length;
    const visibleError = shopErrorLabel(error, t);

    const handleBuy = async (avatar: string) => {
        setBusyAvatar(avatar);
        setError(null);
        try {
            await purchaseAvatar(avatar);
        } catch (err) {
            setError((err as Error).message);
        } finally {
            setBusyAvatar(null);
        }
    };

    const handleEquip = async (avatar: string) => {
        setBusyAvatar(avatar);
        setError(null);
        try {
            await updateAvatar(avatar);
        } catch (err) {
            setError((err as Error).message);
        } finally {
            setBusyAvatar(null);
        }
    };

    const handleReveal = (avatar: string) => {
        setRevealedAvatars((current) => {
            if (current.has(avatar)) return current;

            const next = new Set(current);
            next.add(avatar);
            writeRevealedAvatars(shopRevealStorageKey, next);
            return next;
        });
    };

    return (
        <div className="h-full w-full overflow-y-auto custom-scrollbar animate-in fade-in duration-500">
            <div className="mx-auto flex w-full max-w-[1680px] flex-col gap-5 pb-6">
                <section className="rounded-sm border border-[#314245] bg-[linear-gradient(145deg,rgba(17,22,24,0.98),rgba(10,14,16,0.94))] p-5 shadow-2xl sm:p-6 lg:p-8">
                    <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
                        <div className="flex-1">
                            <p className="text-[10px] font-bold uppercase tracking-[0.42em] text-[#F5D76E]">{t('shop.title')}</p>
                            <div className="mt-2 flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
                                <h1 className="font-cinzel text-4xl font-black uppercase tracking-[0.12em] text-white sm:text-5xl">
                                    {t('shop.daily_avatars')}
                                </h1>
                                <CountdownText value={formatCountdown(shop.next_rotation_at, now)} />
                            </div>
                            <p className="mt-3 text-xs font-bold uppercase tracking-[0.2em] text-[#8b9ba0]">
                                {t('shop.unlocked_count', { owned: ownedCount, total: catalogCount })}
                            </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-3">
                            {isShopLoading && (
                                <span className="rounded-sm border border-[#314245] bg-[#0d1417] px-3 py-2 text-[10px] font-bold uppercase tracking-[0.18em] text-[#8b9ba0]">
                                    {t('shop.loading')}
                                </span>
                            )}
                            {(shopError || catalogError) && (
                                <span className="rounded-sm border border-[#7f1d1d]/60 bg-[#2a0d0d] px-3 py-2 text-[10px] font-bold uppercase tracking-[0.18em] text-[#fca5a5]">
                                    {t('shop.fallback')}
                                </span>
                            )}
                            {visibleError && (
                                <span className="rounded-sm border border-[#7f1d1d]/60 bg-[#2a0d0d] px-3 py-2 text-[10px] font-bold uppercase tracking-[0.18em] text-[#fca5a5]">
                                    {visibleError}
                                </span>
                            )}
                        </div>
                    </div>
                </section>

                <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                    {shopItems.map((avatar) => {
                        const isOwned = ownedAvatars.includes(avatar.path);
                        return (
                            <AvatarShopCard
                                key={avatar.path}
                                avatar={avatar}
                                canAfford={(user.coins ?? 0) >= avatar.price}
                                isBusy={busyAvatar === avatar.path}
                                isOwned={isOwned}
                                isRevealed={revealedAvatars.has(avatar.path)}
                                isSelected={currentAvatar === avatar.path}
                                onBuy={handleBuy}
                                onEquip={handleEquip}
                                onReveal={handleReveal}
                            />
                        );
                    })}
                </section>
            </div>
        </div>
    );
}
