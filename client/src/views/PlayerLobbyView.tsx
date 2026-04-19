import { useState, useEffect } from 'react';
import { Avatar } from '@/components/ui/Avatar';
import { GameModeCard } from '@/components/ui/GameModeCard';
import { FeaturedCard } from '@/components/ui/FeaturedCard';
import { SocialPanel } from '@/components/social/SocialPanel';
import { SocialPage } from '@/components/social/SocialPage';
import { authStore } from '@/store/authStore';
import { socialStore, type SocialState } from '@/store/socialStore';
import type { SafeUser } from '@/services/authService';
import { Button } from '@/components/ui/Button';

export interface PlayerLobbyViewProps {
    user?: SafeUser | null;
    activeMenu?: 'play' | 'social';
    onOpenPlay?: () => void;
    onOpenSocial?: () => void;
    onEnterNormal?: () => void;
    onLogout?: () => void;
}

const MOCK_GOLD = 0;

export function PlayerLobbyView({
    user,
    activeMenu = 'play',
    onOpenPlay,
    onOpenSocial,
    onEnterNormal,
    onLogout,
}: PlayerLobbyViewProps) {
    const [, setAccessToken] = useState<string | null>(null);
    const [isSidebarOpen, setIsSidebarOpen] = useState(true);
    const [socialState, setSocialState] = useState<SocialState>(() => socialStore.getState());

    useEffect(() => {
        authStore.getValidAccessToken().then(setAccessToken);
    }, []);

    useEffect(() => {
        socialStore.init();
        return socialStore.subscribe(setSocialState);
    }, []);

    const pendingIncomingCount = socialState.friends.filter((f) => f.status === 'pending_in').length;

    return (
        <div className="min-h-screen bg-[#141311] text-[#e0dcd0] font-sans flex flex-col relative w-full h-screen overflow-hidden">
            <style dangerouslySetInnerHTML={{
                __html: `
                @import url('https://fonts.googleapis.com/css2?family=Cinzel:wght@400;500;600;700;800&family=Lato:wght@300;400;700&display=swap');
                .font-cinzel { font-family: 'Cinzel', serif; }
                .font-lato { font-family: 'Lato', sans-serif; }
            `}} />

            <div className="absolute inset-0 pointer-events-none z-0">
                <img src="/Background.png" className="w-full h-full object-cover opacity-10 blur-[8px]" alt="" />
                <div className="absolute inset-0 bg-gradient-to-b from-[#141311] via-[#141311]/80 to-[#141311]" />
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-transparent via-[#141311]/80 to-[#141311]" />
            </div>

            <header className="h-20 lg:h-24 shrink-0 border-b border-[#3a352a]/40 bg-gradient-to-b from-[#141311] to-transparent flex items-center justify-between px-4 lg:px-10 relative z-20">
                <div className="flex items-center gap-4 lg:gap-10">
                    <img
                        src="/Logo_title_orethia.svg"
                        alt="Orethia"
                        className="h-8 lg:h-10 hover:brightness-110 transition-all cursor-pointer"
                        style={{ filter: 'drop-shadow(0 0 15px rgba(203,168,93,0.15))' }}
                    />

                    <nav className="hidden xl:flex gap-10 ml-8">
                        <Button
                            className={`bg-transparent border-none shadow-none rounded-none min-h-0 h-auto p-0 ${activeMenu === 'play' ? 'text-[#cba85d] border-b-2 border-[#cba85d] pb-2' : 'text-[#8c8577] border-b-2 border-transparent hover:text-[#e0dcd0] pb-2'} font-cinzel text-lg font-bold tracking-[0.2em] transition-colors`}
                            onClick={onOpenPlay}
                        >
                            PLAY
                        </Button>
                        <Button
                            className={`bg-transparent border-none shadow-none rounded-none min-h-0 h-auto p-0 ${activeMenu === 'social' ? 'text-[#cba85d] border-b-2 border-[#cba85d] pb-2' : 'text-[#8c8577] border-b-2 border-transparent hover:text-[#e0dcd0] pb-2'} font-cinzel text-lg font-bold tracking-[0.2em] transition-colors`}
                            onClick={onOpenSocial}
                        >
                            SOCIAL
                            {pendingIncomingCount > 0 && (
                                <span className="ml-2 inline-flex min-w-[18px] h-[18px] px-1 items-center justify-center rounded-full bg-red-600 text-white text-[10px] leading-none font-bold">
                                    {pendingIncomingCount > 99 ? '99+' : pendingIncomingCount}
                                </span>
                            )}
                        </Button>
                    </nav>
                </div>
                <div className="flex items-center gap-4 lg:gap-8">
                    <div className="hidden sm:flex items-center gap-2 lg:gap-3 bg-[#1a1814] px-3 lg:px-4 py-1 lg:py-2 border border-[#3a352a] rounded-sm group cursor-pointer hover:border-[#cba85d]/50 transition-colors">
                        <img src="/Gold.png" alt="Gold" className="w-5 h-5 lg:w-6 lg:h-6 rounded-full group-hover:scale-110 transition-transform" />
                        <span className="font-cinzel font-bold text-[#e0dcd0] text-sm lg:text-lg">{MOCK_GOLD.toLocaleString()}</span>
                        <div className="w-[1px] h-4 lg:h-6 bg-[#3a352a] mx-1 lg:mx-2" />
                        <span className="text-lg lg:text-xl text-[#cba85d] font-bold pb-1">+</span>
                    </div>
                    <div className="flex items-center gap-3 lg:gap-4">
                        {user && (
                            <span className="hidden sm:block font-lato text-sm text-[#8c8577]">{user.pseudo}</span>
                        )}
                        <Avatar
                            src="/avatars/healer.png"
                            alt="Avatar"
                            shape="circle"
                            borderVariant="gold"
                            hoverScale
                            className="w-10 h-10 lg:w-14 lg:h-14"
                        />
                        {onLogout && (
                            <Button
                                onClick={onLogout}
                                className="hidden sm:block text-[10px] font-bold text-[#8c8577] hover:text-red-400 uppercase tracking-widest transition-colors bg-transparent border-none shadow-none min-h-0 h-auto p-0"
                            >
                                Logout
                            </Button>
                        )}
                    </div>
                </div>
            </header>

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
                        onClick={() => setIsSidebarOpen((v) => !v)}
                        className="hidden lg:flex absolute top-1/2 left-full w-6 h-16 bg-[#1a1814] border border-[#3a352a] border-l-0 rounded-r-sm items-center justify-center cursor-pointer hover:bg-[#cba85d]/20 transition-all z-40 transform -translate-y-1/2 min-h-0 p-0 shadow-none"
                        aria-label={isSidebarOpen ? 'Close social sidebar' : 'Open social sidebar'}
                    >
                        <svg
                            className={`w-4 h-4 text-[#8c8577] transition-transform duration-500 ${!isSidebarOpen ? 'rotate-180' : ''}`}
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                        >
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                        </svg>
                    </Button>
                </div>

                <section className="w-full min-w-0 flex-1 flex flex-col gap-6 lg:gap-8 h-auto lg:h-full relative z-20">
                    <FeaturedCard
                        title="NAVAL BATTLE"
                        imageSrc="/warship.png"
                        label="NEW EVENT"
                        disabled
                        className="lg:flex-none lg:h-[280px]"
                    />
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 lg:flex-1 lg:min-h-0">
                        <GameModeCard
                            title="NORMAL"
                            imageSrc="/normal.png"
                            onClick={onEnterNormal}
                            colorScheme="gold"
                            className="h-full"
                        />

                        <GameModeCard
                            title="RANKED"
                            imageSrc="/ranked.png"
                            colorScheme="gold"
                            disabled
                            className="h-full"
                        />
                    </div>
                </section>
                    </>
                )}
                {activeMenu === 'social' && <SocialPage />}
            </main>
        </div>
    );
}
