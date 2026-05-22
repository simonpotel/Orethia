import { useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { useAvatarCatalog } from '@/hooks/useAvatarCatalog';
import { AvatarShopCard } from '@/components/shop/AvatarShopCard';
import { DEFAULT_PROFILE_AVATAR } from '@/constants/avatars';

function shopErrorLabel(error: string | null): string | null {
    if (!error) return null;
    if (error === 'not_enough_coins') return 'Not enough coins';
    if (error === 'avatar_locked') return 'Avatar locked';
    return error;
}

export function ShopView() {
    const { user, purchaseAvatar, updateAvatar } = useAuth();
    const { avatars, isLoading: isCatalogLoading, error: catalogError } = useAvatarCatalog();
    const [busyAvatar, setBusyAvatar] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);

    if (!user) return null;

    const currentAvatar = user.avatar || DEFAULT_PROFILE_AVATAR;
    const ownedAvatars = user.owned_avatar_paths?.length ? user.owned_avatar_paths : [DEFAULT_PROFILE_AVATAR];
    const ownedCount = ownedAvatars.length;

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

    return (
        <div className="h-full w-full overflow-y-auto custom-scrollbar animate-in fade-in duration-500">
            <div className="mx-auto flex w-full max-w-[1680px] flex-col gap-5 pb-6">
                <section className="rounded-sm border border-[#314245] bg-[linear-gradient(145deg,rgba(17,22,24,0.98),rgba(10,14,16,0.94))] p-5 shadow-2xl sm:p-6 lg:p-8">
                    <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
                        <div>
                            <p className="text-[10px] font-bold uppercase tracking-[0.42em] text-[#F5D76E]">Boutique</p>
                            <h1 className="mt-2 font-cinzel text-4xl font-black uppercase tracking-[0.12em] text-white sm:text-5xl">
                                Avatars
                            </h1>
                            <p className="mt-3 text-xs font-bold uppercase tracking-[0.2em] text-[#8b9ba0]">
                                {ownedCount}/{avatars.length} unlocked
                            </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-3">
                            {isCatalogLoading && (
                                <span className="rounded-sm border border-[#314245] bg-[#0d1417] px-3 py-2 text-[10px] font-bold uppercase tracking-[0.18em] text-[#8b9ba0]">
                                    Loading
                                </span>
                            )}
                            {catalogError && (
                                <span className="rounded-sm border border-[#7f1d1d]/60 bg-[#2a0d0d] px-3 py-2 text-[10px] font-bold uppercase tracking-[0.18em] text-[#fca5a5]">
                                    Catalog unavailable
                                </span>
                            )}
                            {shopErrorLabel(error) && (
                                <span className="rounded-sm border border-[#7f1d1d]/60 bg-[#2a0d0d] px-3 py-2 text-[10px] font-bold uppercase tracking-[0.18em] text-[#fca5a5]">
                                    {shopErrorLabel(error)}
                                </span>
                            )}
                        </div>
                    </div>
                </section>

                <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5 2xl:grid-cols-8">
                    {avatars.map((avatar) => {
                        const isOwned = ownedAvatars.includes(avatar.path);
                        return (
                            <AvatarShopCard
                                key={avatar.path}
                                avatar={avatar}
                                canAfford={(user.coins ?? 0) >= avatar.price}
                                isBusy={busyAvatar === avatar.path}
                                isOwned={isOwned}
                                isSelected={currentAvatar === avatar.path}
                                onBuy={handleBuy}
                                onEquip={handleEquip}
                            />
                        );
                    })}
                </section>
            </div>
        </div>
    );
}
