import { AVATAR_COLOR_STYLES, type ProfileAvatarOption } from '@/constants/avatars';
import { Button } from '@/components/ui/Button';

interface AvatarShopCardProps {
    avatar: ProfileAvatarOption;
    canAfford: boolean;
    isBusy: boolean;
    isOwned: boolean;
    isSelected: boolean;
    onBuy: (avatar: string) => void;
    onEquip: (avatar: string) => void;
}

export function AvatarShopCard({
    avatar,
    canAfford,
    isBusy,
    isOwned,
    isSelected,
    onBuy,
    onEquip,
}: AvatarShopCardProps) {
    const actionLabel = isSelected ? 'Equipped' : isOwned ? 'Equip' : 'Buy';

    return (
        <div className={`rounded-sm border bg-[#10171a] p-3 transition-colors ${isSelected ? 'border-[#F5D76E]' : 'border-[#314245] hover:border-[#8b9ba0]'}`}>
            <div className="relative aspect-square overflow-hidden rounded-sm border border-[#1a2325] bg-[#0d1417]">
                <img src={avatar.path} alt={`${avatar.name} ${avatar.color}`} className="h-full w-full object-cover" />
                <span
                    className="absolute bottom-2 right-2 h-3 w-3 rounded-full border border-black/50"
                    style={{ backgroundColor: AVATAR_COLOR_STYLES[avatar.color] }}
                />
                {isOwned && (
                    <span className="absolute left-2 top-2 rounded-sm border border-black/40 bg-[#080c0e]/85 px-2 py-1 text-[9px] font-bold uppercase tracking-[0.16em] text-[#F5D76E]">
                        owned
                    </span>
                )}
            </div>

            <div className="mt-3 flex items-start justify-between gap-2">
                <div className="min-w-0">
                    <p className="truncate font-cinzel text-sm font-black uppercase tracking-[0.1em] text-white">{avatar.name}</p>
                    <p className="mt-1 text-[10px] font-bold uppercase tracking-[0.18em] text-[#8b9ba0]">{avatar.color}</p>
                </div>
                {!isOwned && (
                    <div className="flex shrink-0 items-center gap-1 text-[#F5D76E]">
                        <img src="/ui/Gold.webp" alt="" className="h-4 w-4 object-contain" />
                        <span className="font-cinzel text-sm font-black">{avatar.price}</span>
                    </div>
                )}
            </div>

            <Button
                variant={isOwned ? 'simple' : 'gold'}
                size="sm"
                disabled={isBusy || isSelected || (!isOwned && !canAfford)}
                onClick={() => (isOwned ? onEquip(avatar.path) : onBuy(avatar.path))}
                className="mt-3 w-full"
            >
                {!isOwned && (
                    <img src="/ui/Gold.webp" alt="" className="h-4 w-4 object-contain" />
                )}
                {actionLabel}
            </Button>
        </div>
    );
}
