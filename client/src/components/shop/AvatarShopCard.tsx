import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { ProfileAvatarOption } from '@/constants/avatars';
import { Button } from '@/components/ui/Button';

const REVEAL_ANIMATION_MS = 1250;
const CARD_CLASS = 'flex aspect-[0.72] flex-col rounded-sm border p-3';
const AVATAR_IMAGE_FRAME_CLASS = 'relative min-h-0 flex-1 overflow-hidden rounded-sm border border-[#1a2325] bg-[#0d1417]';
const AVATAR_IMAGE_CLASS = 'h-full w-full object-cover object-center';

function translationId(value: string): string {
    return value
        .replace(/([a-z0-9])([A-Z])/g, '$1_$2')
        .replace(/[\s-]+/g, '_')
        .toLowerCase();
}

interface AvatarShopCardProps {
    avatar: ProfileAvatarOption;
    canAfford: boolean;
    isBusy: boolean;
    isOwned: boolean;
    isRevealed: boolean;
    isSelected: boolean;
    onBuy: (avatar: string) => void;
    onEquip: (avatar: string) => void;
    onReveal: (avatar: string) => void;
}

export function AvatarShopCard({
    avatar,
    canAfford,
    isBusy,
    isOwned,
    isRevealed,
    isSelected,
    onBuy,
    onEquip,
    onReveal,
}: AvatarShopCardProps) {
    const { t } = useTranslation();
    const translatedName = t(`avatars.${translationId(avatar.name)}`, avatar.name);
    const translatedColor = t(`avatar_colors.${avatar.color}`, avatar.color);
    const actionLabel = isSelected ? t('shop.equipped') : isOwned ? t('shop.equip') : t('shop.buy');
    const [isOpening, setIsOpening] = useState(false);
    const revealTimeoutRef = useRef<number | null>(null);

    useEffect(() => {
        return () => {
            if (revealTimeoutRef.current) {
                window.clearTimeout(revealTimeoutRef.current);
            }
        };
    }, []);

    useEffect(() => {
        if (isRevealed) {
            setIsOpening(false);
        }
    }, [isRevealed]);

    const handleReveal = () => {
        if (isOpening) return;

        setIsOpening(true);
        revealTimeoutRef.current = window.setTimeout(() => {
            onReveal(avatar.path);
            revealTimeoutRef.current = null;
        }, REVEAL_ANIMATION_MS);
    };

    if (!isRevealed) {
        return (
            <button
                type="button"
                onClick={handleReveal}
                aria-label={t('shop.reveal_avatar')}
                disabled={isOpening}
                className={`group relative overflow-hidden bg-[#080c0e] text-left shadow-[0_18px_40px_rgba(0,0,0,0.35)] transition-all duration-300 hover:-translate-y-0.5 hover:border-[#F5D76E]/70 hover:shadow-[0_22px_46px_rgba(245,215,110,0.08)] disabled:cursor-wait appearance-none ${CARD_CLASS} ${isOpening ? 'border-[#F5D76E]/80 shadow-[0_24px_60px_rgba(245,215,110,0.16)]' : 'border-[#314245]'}`}
            >
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_15%,rgba(245,215,110,0.16),transparent_34%),linear-gradient(145deg,rgba(17,22,24,0.98),rgba(3,5,6,0.98))]" />
                <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#F5D76E]/70 to-transparent" />
                <div className="absolute inset-y-0 left-0 w-px bg-gradient-to-b from-[#F5D76E]/60 via-transparent to-transparent" />
                <div className="absolute inset-y-0 right-0 w-px bg-gradient-to-b from-transparent via-transparent to-[#F5D76E]/50" />

                <div className={AVATAR_IMAGE_FRAME_CLASS}>
                    {isOpening && (
                        <img
                            src={avatar.path}
                            alt=""
                            className={`${AVATAR_IMAGE_CLASS} opacity-0 [animation:shop-avatar-materialize_1250ms_cubic-bezier(0.16,1,0.3,1)_forwards]`}
                        />
                    )}
                    <div className={`absolute inset-0 flex flex-col justify-between rounded-sm bg-[repeating-linear-gradient(135deg,rgba(245,215,110,0.08)_0px,rgba(245,215,110,0.08)_1px,transparent_1px,transparent_9px)] p-4 ${isOpening ? '[animation:shop-cover-collapse_850ms_cubic-bezier(0.65,0,0.35,1)_forwards]' : ''}`}>
                        <div className="flex items-center justify-between">
                            <span className="h-2 w-2 rounded-full bg-[#F5D76E] shadow-[0_0_14px_rgba(245,215,110,0.75)]" />
                            <span className="h-px w-10 bg-[#F5D76E]/50" />
                        </div>
                        <div className="flex flex-1 items-center justify-center">
                            <div className="grid h-24 w-24 place-items-center rounded-sm border border-[#F5D76E]/30 bg-[#030506]/70 text-center font-cinzel text-5xl font-black text-[#F5D76E] shadow-[inset_0_0_24px_rgba(245,215,110,0.08),0_0_24px_rgba(245,215,110,0.08)] transition-transform duration-300 group-hover:scale-105">
                                ?
                            </div>
                        </div>
                        <div className="h-px w-full bg-gradient-to-r from-transparent via-[#F5D76E]/35 to-transparent" />
                    </div>
                    {isOpening && (
                        <>
                            <div className="pointer-events-none absolute inset-x-[-10%] top-[-34%] h-1/2 bg-gradient-to-b from-transparent via-[#F5D76E]/80 to-transparent blur-[1px] mix-blend-screen [animation:shop-reveal-scan_1050ms_cubic-bezier(0.22,1,0.36,1)_forwards]" />
                            <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(90deg,transparent,rgba(245,215,110,0.2),transparent),repeating-linear-gradient(0deg,rgba(255,255,255,0.08)_0px,rgba(255,255,255,0.08)_1px,transparent_1px,transparent_7px)] opacity-0 mix-blend-screen [animation:shop-reveal-signal_1250ms_steps(4,end)_forwards]" />
                        </>
                    )}
                </div>

                <div className="relative mt-3 flex min-h-[40px] items-start justify-between gap-2">
                    <div className="min-w-0 flex-1 space-y-2">
                        <div className="h-3 w-3/4 rounded-sm bg-[#314245]" />
                        <div className="h-2 w-1/2 rounded-sm bg-[#1a2325]" />
                    </div>
                    <div className="flex shrink-0 items-center gap-1 text-[#F5D76E]">
                        <img src="/ui/Gold.webp" alt="" className="h-4 w-4 object-contain opacity-60" />
                        <span className="font-cinzel text-sm font-black">{avatar.price}</span>
                    </div>
                </div>

                <div className="relative mt-3 h-[38px] w-full rounded-sm border border-[#F5D76E]/25 bg-[#F5D76E]/10" />
                <div className="pointer-events-none absolute inset-0 rounded-sm ring-1 ring-inset ring-[#F5D76E]/10" />
            </button>
        );
    }

    return (
        <div className={`${CARD_CLASS} bg-[#10171a] transition-colors animate-in fade-in duration-150 ${isSelected ? 'border-[#F5D76E]' : 'border-[#314245] hover:border-[#8b9ba0]'}`}>
            <div className={AVATAR_IMAGE_FRAME_CLASS}>
                <img src={avatar.path} alt={`${translatedName} ${translatedColor}`} className={AVATAR_IMAGE_CLASS} />
                {isOwned && (
                    <span className="absolute left-2 top-2 rounded-sm border border-black/40 bg-[#080c0e]/85 px-2 py-1 text-[9px] font-bold uppercase tracking-[0.16em] text-[#F5D76E]">
                        {t('shop.owned')}
                    </span>
                )}
            </div>

            <div className="mt-3 flex min-h-[40px] items-start justify-between gap-2">
                <div className="min-w-0">
                    <p className="truncate font-cinzel text-sm font-black uppercase tracking-[0.1em] text-white">{translatedName}</p>
                    <p className="mt-1 text-[10px] font-bold uppercase tracking-[0.18em] text-[#8b9ba0]">{translatedColor}</p>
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
