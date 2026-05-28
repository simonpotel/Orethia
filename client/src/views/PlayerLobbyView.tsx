import { useState, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/Button';
import { Avatar } from '@/components/ui/Avatar';
import { DEFAULT_PROFILE_AVATAR } from '@/constants/avatars';
import { CoinBalanceButton } from '@/components/shop/CoinBalanceButton';
import { LanguageSelector } from '@/components/ui/LanguageSelector';
import { GameModeCard } from '@/components/ui/GameModeCard';
import { FeaturedCard } from '@/components/ui/FeaturedCard';
import { SocialPanel } from '@/components/social/SocialPanel';
import { SocialPage } from '@/components/social/SocialPage';
import { CustomLobbyPageView } from '@/views/CustomLobbyPageView';
import { ProfileView } from '@/views/ProfileView';
import { LeaderboardView } from '@/views/LeaderboardView';
import { ShopView } from '@/views/ShopView';
import { authStore } from '@/store/authStore';
import { socialStore, type SocialState } from '@/store/socialStore';
import type { SafeUser } from '@/services/authService';
import { Particles } from '@/components/ui/UIParticle';
import { PlayerLobbyMobileMenu } from '@/components/lobby/PlayerLobbyMobileMenu';
import { AI_DIFFICULTY_OPTIONS } from '@/constants/ai';
import type { AIDifficulty } from '@/network/client/messageTypes';

export interface PlayerLobbyViewProps {
    user?: SafeUser | null;
    activeMenu?: 'play' | 'social' | 'lobby' | 'profile' | 'leaderboard' | 'shop';
    onOpenPlay?: () => void;
    onOpenSocial?: () => void;
    onOpenLobby?: () => void;
    onOpenProfile?: () => void;
    onOpenLeaderboard?: () => void;
    onOpenShop?: () => void;
    onEnterNormal?: () => void;
    onEnterRanked?: () => void;
    onEnterAI?: (difficulty: AIDifficulty) => void;
    onLogout?: () => void;
}

export function PlayerLobbyView({
    user,
    activeMenu = 'play',
    onOpenPlay,
    onOpenSocial,
    onOpenLobby,
    onOpenProfile,
    onOpenLeaderboard,
    onOpenShop,
    onEnterNormal,
    onEnterRanked,
    onEnterAI,
    onLogout,
}: PlayerLobbyViewProps) {
    const { t } = useTranslation();
    const [, setAccessToken] = useState<string | null>(null);
    const [isSidebarOpen, setIsSidebarOpen] = useState(true);
    const [socialState, setSocialState] = useState<SocialState>(() => socialStore.getState());
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    const [aiMenuOpen, setAiMenuOpen] = useState(false);
    const [desktopNavVisible, setDesktopNavVisible] = useState(false);
    const [desktopNavScale, setDesktopNavScale] = useState(1);
    const navSlotRef = useRef<HTMLElement | null>(null);
    const navContentRef = useRef<HTMLDivElement | null>(null);
    const pendingIncomingCount = socialState.friends.filter((f) => f.status === 'pending_in').length;
    const coins = user?.coins ?? 0;
    const currentAvatar = user?.avatar || DEFAULT_PROFILE_AVATAR;

    useEffect(() => {
        authStore.getValidAccessToken().then(setAccessToken);
    }, []);

    useEffect(() => {
        socialStore.init();
        return socialStore.subscribe(setSocialState);
    }, []);

    useEffect(() => {
        const navSlot = navSlotRef.current;
        const navContent = navContentRef.current;
        if (!navSlot || !navContent) return;

        let rafId = 0;
        const updateNavSize = () => {
            cancelAnimationFrame(rafId);
            rafId = requestAnimationFrame(() => {
                if (!window.matchMedia('(min-width: 1280px)').matches) {
                    setDesktopNavVisible(false);
                    setDesktopNavScale(1);
                    return;
                }

                const contentWidth = navContent.scrollWidth;
                const availableWidth = navSlot.clientWidth - 4;
                if (contentWidth <= 0 || availableWidth <= 0) {
                    setDesktopNavVisible(false);
                    setDesktopNavScale(1);
                    return;
                }

                const scale = Math.min(1, availableWidth / contentWidth);
                const canUseDesktopNav = scale >= 0.62;
                setDesktopNavVisible(canUseDesktopNav);
                setDesktopNavScale(canUseDesktopNav ? Math.max(0.62, scale) : 1);
            });
        };

        updateNavSize();

        const resizeObserver = new ResizeObserver(updateNavSize);
        resizeObserver.observe(navSlot);
        resizeObserver.observe(navContent);
        if (navSlot.parentElement) {
            resizeObserver.observe(navSlot.parentElement);
        }

        document.fonts?.ready.then(updateNavSize);
        window.addEventListener('resize', updateNavSize);

        return () => {
            cancelAnimationFrame(rafId);
            resizeObserver.disconnect();
            window.removeEventListener('resize', updateNavSize);
        };
    }, [t, pendingIncomingCount, coins, user?.pseudo]);

    useEffect(() => {
        if (desktopNavVisible) {
            setMobileMenuOpen(false);
        }
    }, [desktopNavVisible]);

    const navItemClass = (isActive: boolean) =>
        `lobby-header-nav-item group/nav relative h-auto min-h-0 shrink-0 whitespace-nowrap rounded-none border-none bg-transparent px-0 py-0 font-bold shadow-none transition-colors hover:border-transparent hover:bg-transparent active:scale-100 ${
            isActive
                ? 'text-[#F5D76E]'
                : 'text-[#8b9ba0] hover:text-[#f4eef5]'
        }`;

    return (
        <div className="min-h-screen bg-[#080c0e] text-[#f4eef5] font-sans flex flex-col relative w-full h-screen overflow-hidden">
            <style dangerouslySetInnerHTML={{
                __html: `
                @import url('https://fonts.googleapis.com/css2?family=Cinzel:wght@400;500;600;700;800&family=Lato:wght@300;400;700&display=swap');
                .font-cinzel { font-family: 'Cinzel', serif; }
                .font-lato { font-family: 'Lato', sans-serif; }
                .lobby-header {
                    container-type: inline-size;
                }
                .lobby-header-nav {
                    container-type: inline-size;
                }
                .lobby-header-nav-content {
                    gap: clamp(0.9rem, 1.7cqw, 2.1rem);
                    transform-origin: center;
                    transition: transform 160ms ease;
                }
                .lobby-header-nav-item {
                    font-size: clamp(0.85rem, 2.15cqw, 1.375rem);
                    letter-spacing: clamp(0.08em, 0.18cqw, 0.16em);
                    gap: clamp(0.5rem, 0.8cqw, 0.85rem);
                }
                .lobby-header-nav-icon {
                    width: clamp(1.2rem, 3cqw, 2.05rem);
                    height: clamp(1.2rem, 3cqw, 2.05rem);
                }
            `}} />

            <div className="absolute inset-0 pointer-events-none z-0 overflow-hidden">
                <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_rgba(245,215,110,0.04)_0%,_transparent_60%)]" />
                <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_left,_rgba(96,165,250,0.05)_0%,_transparent_55%)]" />
                <div className="absolute inset-0 opacity-70">
                    <Particles theme="white" density={80} />
                </div>
                <div className="absolute inset-0 opacity-50">
                    <Particles theme="gold" density={35} />
                </div>
            </div>

            <header className="lobby-header h-20 lg:h-24 shrink-0 border-b border-[#314245]/40 bg-gradient-to-b from-[#080c0e] to-transparent flex items-center justify-between gap-4 px-4 lg:px-10 relative z-20">
                <div className="absolute inset-0 pointer-events-none overflow-hidden opacity-60">
                    <Particles theme="white" density={12} />
                </div>
                <div className="flex min-w-0 flex-1 items-center gap-4 lg:gap-8">
                    <img
                        src="/Logo_title_orethia.svg"
                        alt="Orethia"
                        className="h-8 lg:h-10 shrink-0 hover:brightness-110 transition-all cursor-pointer"
                        style={{ filter: 'drop-shadow(0 0 15px rgba(203,168,93,0.15))' }}
                    />

                    <nav
                        ref={navSlotRef}
                        aria-hidden={!desktopNavVisible}
                        className={`lobby-header-nav hidden min-w-0 flex-1 items-center justify-center overflow-visible xl:flex ${desktopNavVisible ? 'visible' : 'invisible pointer-events-none'}`}
                    >
                        <div
                            ref={navContentRef}
                            className="lobby-header-nav-content flex shrink-0 items-center justify-center"
                            style={{ transform: `scale(${desktopNavScale})` }}
                        >
                        <Button
                            variant="simple"
                            size="sm"
                            className={navItemClass(activeMenu === 'play')}
                            onClick={onOpenPlay}
                        >
                            <img src="/ui/Sword.webp" alt="" className="lobby-header-nav-icon object-contain" />
                            <span>{t('lobby.play')}</span>
                            <span className={`absolute -bottom-2 left-0 h-px bg-[#F5D76E] transition-all duration-200 ${activeMenu === 'play' ? 'w-full opacity-100' : 'w-0 opacity-0 group-hover/nav:w-full group-hover/nav:opacity-60'}`} />
                        </Button>
                        <Button
                            variant="simple"
                            size="sm"
                            className={navItemClass(activeMenu === 'social')}
                            onClick={onOpenSocial}
                        >
                            <img src="/ui/Beer.webp" alt="" className="lobby-header-nav-icon object-contain" />
                            <span>{t('lobby.social')}</span>
                            {pendingIncomingCount > 0 && (
                                <span className="ml-2 inline-flex min-w-[18px] h-[18px] px-1 items-center justify-center rounded-full bg-[#d94848] text-white text-[10px] leading-none font-bold">
                                    {pendingIncomingCount > 99 ? '99+' : pendingIncomingCount}
                                </span>
                            )}
                            <span className={`absolute -bottom-2 left-0 h-px bg-[#F5D76E] transition-all duration-200 ${activeMenu === 'social' ? 'w-full opacity-100' : 'w-0 opacity-0 group-hover/nav:w-full group-hover/nav:opacity-60'}`} />
                        </Button>
                        <Button
                            variant="simple"
                            size="sm"
                            className={navItemClass(activeMenu === 'lobby')}
                            onClick={onOpenLobby}
                        >
                            <img src="/ui/House.webp" alt="" className="lobby-header-nav-icon object-contain" />
                            <span>{t('lobby.browser_title')}</span>
                            <span className={`absolute -bottom-2 left-0 h-px bg-[#F5D76E] transition-all duration-200 ${activeMenu === 'lobby' ? 'w-full opacity-100' : 'w-0 opacity-0 group-hover/nav:w-full group-hover/nav:opacity-60'}`} />
                        </Button>
                        <Button
                            variant="simple"
                            size="sm"
                            className={navItemClass(activeMenu === 'leaderboard')}
                            onClick={onOpenLeaderboard}
                        >
                            <img src="/ui/Sword.webp" alt="" className="lobby-header-nav-icon object-contain" />
                            <span>{t('lobby.leaderboard')}</span>
                            <span className={`absolute -bottom-2 left-0 h-px bg-[#F5D76E] transition-all duration-200 ${activeMenu === 'leaderboard' ? 'w-full opacity-100' : 'w-0 opacity-0 group-hover/nav:w-full group-hover/nav:opacity-60'}`} />
                        </Button>
                        <Button
                            variant="simple"
                            size="sm"
                            className={navItemClass(activeMenu === 'profile')}
                            onClick={onOpenProfile}
                        >
                            <img src="/ui/Support.webp" alt="" className="lobby-header-nav-icon object-contain" />
                            <span>{t('lobby.profile')}</span>
                            <span className={`absolute -bottom-2 left-0 h-px bg-[#F5D76E] transition-all duration-200 ${activeMenu === 'profile' ? 'w-full opacity-100' : 'w-0 opacity-0 group-hover/nav:w-full group-hover/nav:opacity-60'}`} />
                        </Button>
                        <Button
                            variant="simple"
                            size="sm"
                            className={navItemClass(activeMenu === 'shop')}
                            onClick={onOpenShop}
                        >
                            <img src="/ui/Market.png" alt="" className="lobby-header-nav-icon object-contain" />
                            <span>BOUTIQUE</span>
                            <span className={`absolute -bottom-2 left-0 h-px bg-[#F5D76E] transition-all duration-200 ${activeMenu === 'shop' ? 'w-full opacity-100' : 'w-0 opacity-0 group-hover/nav:w-full group-hover/nav:opacity-60'}`} />
                        </Button>
                        </div>
                    </nav>
                </div>
                <div className="flex shrink-0 items-center gap-3 lg:gap-6">
                    <LanguageSelector />
                    <CoinBalanceButton coins={coins} />
                    <div className="flex items-center gap-3 lg:gap-4">
                        {user && (
                            <span
                                className="hidden sm:block font-lato text-sm text-[#8b9ba0] max-w-[100px] md:max-w-[140px] truncate"
                                title={user.pseudo}
                            >
                                {user.pseudo}
                            </span>
                        )}
                        <div className="cursor-pointer transition-transform hover:scale-105" onClick={onOpenProfile}>
                            <Avatar
                                src={currentAvatar}
                                alt="Avatar"
                                shape="circle"
                                borderVariant="gold"
                                hoverScale
                                className="w-10 h-10 lg:w-14 lg:h-14"
                            />
                        </div>
                        <Button
                            variant="simple"
                            className={`${desktopNavVisible ? 'xl:hidden' : ''} text-[#F5D76E] bg-transparent border-none p-2 ml-1 cursor-pointer transition-transform hover:scale-110`}
                            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                            aria-label="Toggle mobile menu"
                        >
                            <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                {mobileMenuOpen
                                    ? <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                    : <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                                }
                            </svg>
                        </Button>
                    </div>
                </div>
            </header>

            <PlayerLobbyMobileMenu
                isOpen={mobileMenuOpen}
                onClose={() => setMobileMenuOpen(false)}
                activeMenu={activeMenu}
                pendingIncomingCount={pendingIncomingCount}
                onOpenPlay={onOpenPlay}
                onOpenSocial={onOpenSocial}
                onOpenLobby={onOpenLobby}
                onOpenLeaderboard={onOpenLeaderboard}
                onOpenProfile={onOpenProfile}
                onOpenShop={onOpenShop}
                onLogout={onLogout}
            />

            <main className="flex-1 flex flex-col lg:flex-row relative z-10 px-4 lg:px-10 pb-4 lg:pb-10 pt-4 lg:pt-6 gap-6 lg:gap-8 overflow-y-auto lg:overflow-hidden">
                {activeMenu === 'play' && (
                    <>
                <div
                    className={`relative flex h-auto lg:h-full shrink-0 transition-[width] duration-500 ease-in-out z-30 ${isSidebarOpen ? 'w-full lg:w-[340px]' : 'w-full lg:w-0'}`}
                >
                    <aside className={`w-full lg:w-[340px] h-full transition-all duration-500 ease-in-out ${!isSidebarOpen ? 'lg:opacity-0 lg:invisible' : ''}`}>
                        <SocialPanel variant="sidebar" className="h-full min-h-[420px] lg:min-h-0 shadow-2xl" />
                    </aside>

                    <Button
                        variant="simple"
                        onClick={() => setIsSidebarOpen((v) => !v)}
                        className="hidden lg:flex absolute top-1/2 left-full w-6 h-16 bg-[#263335] border border-[#314245] border-l-0 rounded-r-sm items-center justify-center cursor-pointer hover:bg-[#F5D76E]/20 transition-all z-40 transform -translate-y-1/2"
                        aria-label={isSidebarOpen ? 'Close social sidebar' : 'Open social sidebar'}
                    >
                        <svg
                            className={`w-4 h-4 text-[#8b9ba0] transition-transform duration-500 ${!isSidebarOpen ? 'rotate-180' : ''}`}
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                        >
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                        </svg>
                    </Button>
                </div>

                <section className="w-full min-w-0 flex-1 flex flex-col justify-center items-center gap-5 lg:gap-6 h-auto lg:h-full relative z-20 py-2">
                    <div className="w-full max-w-[1100px] flex flex-col gap-5 lg:gap-6">
                        <FeaturedCard
                            title={t('lobby.naval_battle')}
                            description={t('lobby.naval_desc')}
                            imageSrc="/photos/Naval.webp"
                            label={t('lobby.new_event')}
                            disabled
                            className="lg:flex-none lg:h-[260px]"
                        />
                        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5 lg:gap-6 lg:h-[260px]">
                            <GameModeCard
                                title={t('lobby.normal')}
                                subtitle={t('lobby.normal_subtitle')}
                                description={t('lobby.normal_desc')}
                                imageSrc="/photos/Boats.webp"
                                onClick={() => {
                                    setAiMenuOpen(false);
                                    onEnterNormal?.();
                                }}
                                colorScheme="gold"
                                className="h-full"
                            />
                            <GameModeCard
                                title={t('lobby.ranked')}
                                subtitle={t('lobby.ranked_subtitle')}
                                description={t('lobby.ranked_desc')}
                                imageSrc="/photos/Fight.webp"
                                colorScheme="ranked"
                                onClick={() => {
                                    setAiMenuOpen(false);
                                    onEnterRanked?.();
                                }}
                                className="h-full"
                            />
                            <div className="relative h-full min-h-[260px]">
                                <GameModeCard
                                    title={t('ai.card_title')}
                                    subtitle={t('ai.solo_skirmish')}
                                    description={t('ai.card_desc')}
                                    imageSrc="/photos/Snow2House.png"
                                    colorScheme="blue"
                                    onClick={() => setAiMenuOpen(true)}
                                    className="h-full"
                                    badge={
                                        <span className="rounded-full border border-[#60a5fa]/40 bg-[#0d1417]/70 px-3 py-1 text-[10px] font-black uppercase tracking-[0.2em] text-[#93c5fd]">
                                            {t('ai.solo')}
                                        </span>
                                    }
                                />
                            </div>
                        </div>
                    </div>
                </section>
                    </>
                )}
                {activeMenu === 'social' && <SocialPage />}
                {activeMenu === 'lobby' && <CustomLobbyPageView onOpenPlay={onOpenPlay!} />}
                {activeMenu === 'profile' && <ProfileView onLogout={onLogout} />}
                {activeMenu === 'leaderboard' && <LeaderboardView />}
                {activeMenu === 'shop' && <ShopView />}
            </main>
            {aiMenuOpen && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-[#02070a]/78 px-4 py-6 backdrop-blur-sm"
                    onClick={() => setAiMenuOpen(false)}
                >
                    <div
                        className="w-full max-w-[620px] rounded-sm border border-[#60a5fa]/30 bg-[#071014]/96 p-4 shadow-[0_24px_80px_rgba(0,0,0,0.62)] md:p-6"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="mb-4 flex items-start justify-between gap-4">
                            <div>
                                <div className="text-[10px] font-black uppercase tracking-[0.24em] text-[#93c5fd]">
                                    {t('ai.choose_rival')}
                                </div>
                                <h3 className="mt-2 font-cinzel text-2xl font-bold uppercase tracking-[0.14em] text-[#f4eef5]">
                                    {t('ai.difficulty')}
                                </h3>
                                <div className="mt-2 max-w-[420px] text-sm leading-relaxed text-[#8b9ba0]">
                                    {t('ai.difficulty_desc')}
                                </div>
                            </div>
                            <Button
                                variant="simple"
                                className="h-9 w-9 shrink-0 border border-[#1d2a2f] bg-[#0b1519] p-0 text-[#8b9ba0] hover:text-white"
                                onClick={() => setAiMenuOpen(false)}
                            >
                                ×
                            </Button>
                        </div>
                        <div className="grid gap-3">
                            {AI_DIFFICULTY_OPTIONS.map(option => (
                                <button
                                    key={option.value}
                                    type="button"
                                    className="flex items-center gap-4 rounded-sm border border-[#1d2a2f] bg-[#0b1519]/90 px-4 py-4 text-left transition-colors hover:border-[#60a5fa]/40 hover:bg-[#10202a]"
                                    onClick={() => {
                                        setAiMenuOpen(false);
                                        onEnterAI?.(option.value);
                                    }}
                                >
                                    <img
                                        src={`/avatars/${option.name.toLowerCase()}.png`}
                                        alt={option.name}
                                        className="h-14 w-14 rounded-sm border border-[#314245] object-cover"
                                    />
                                    <div className="min-w-0 flex-1">
                                        <div className="font-cinzel text-base font-bold uppercase tracking-[0.16em] text-[#f4eef5]">
                                            {option.name}
                                        </div>
                                        <div className="mt-1 text-[11px] font-bold uppercase tracking-[0.18em] text-[#93c5fd]">
                                            {t(`ai.${option.name.toLowerCase()}_title`)}
                                        </div>
                                        <div className="mt-2 text-sm leading-relaxed text-[#8b9ba0]">
                                            {t(`ai.${option.name.toLowerCase()}_desc`)}
                                        </div>
                                    </div>
                                </button>
                            ))}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
