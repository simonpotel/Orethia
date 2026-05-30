import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/Button';
import { Particles } from '@/components/ui/UIParticle';
import { useTranslation } from 'react-i18next';

interface PlayerLobbyMobileMenuProps {
    isOpen: boolean;
    onClose: () => void;
    activeMenu: 'play' | 'social' | 'lobby' | 'profile' | 'leaderboard' | 'shop';
    socialNotificationCount: number;
    onOpenPlay?: () => void;
    onOpenSocial?: () => void;
    onOpenLobby?: () => void;
    onOpenLeaderboard?: () => void;
    onOpenProfile?: () => void;
    onOpenShop?: () => void;
    onLogout?: () => void;
}

export function PlayerLobbyMobileMenu({
    isOpen,
    onClose,
    activeMenu,
    socialNotificationCount,
    onOpenPlay,
    onOpenSocial,
    onOpenLobby,
    onOpenLeaderboard,
    onOpenProfile,
    onOpenShop,
    onLogout,
}: PlayerLobbyMobileMenuProps) {
    const [render, setRender] = useState(isOpen);
    const [animateIn, setAnimateIn] = useState(false);
    const { t } = useTranslation();

    useEffect(() => {
        let timer: ReturnType<typeof setTimeout>;
        if (isOpen) {
            setRender(true);
            // Small delay to ensure DOM is updated before triggering transition
            timer = setTimeout(() => setAnimateIn(true), 10);
        } else {
            setAnimateIn(false);
            // Wait for transition to finish before unmounting
            timer = setTimeout(() => setRender(false), 300);
        }
        return () => clearTimeout(timer);
    }, [isOpen]);

    if (!render) return null;

    const menuItems = [
        { id: 'play', label: t('lobby.play', 'PLAY'), icon: '/ui/Sword.webp', onClick: onOpenPlay, badge: 0 },
        { id: 'social', label: t('lobby.social', 'SOCIAL'), icon: '/ui/Beer.webp', onClick: onOpenSocial, badge: socialNotificationCount },
        { id: 'lobby', label: t('lobby.browser_title', 'LOBBY'), icon: '/ui/House.webp', onClick: onOpenLobby, badge: 0 },
        { id: 'leaderboard', label: t('lobby.leaderboard', 'LEADERBOARD'), icon: '/ui/Sword.webp', onClick: onOpenLeaderboard, badge: 0 },
        { id: 'profile', label: t('lobby.profile', 'PROFILE'), icon: '/ui/Support.webp', onClick: onOpenProfile, badge: 0 },
        { id: 'shop', label: t('lobby.shop', 'SHOP'), icon: '/ui/Market.png', onClick: onOpenShop, badge: 0 },
    ] as const;

    return (
        <div 
            data-tutorial-layer="mobile-lobby-menu"
            className={`absolute top-20 lg:top-24 left-0 w-full overflow-hidden transition-all duration-300 ease-out z-[100] ${
                animateIn ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-4'
            }`}
        >
            <div className="relative bg-[#080c0e]/95 backdrop-blur-xl border-b border-[#F5D76E]/40 shadow-[0_15px_50px_rgba(0,0,0,0.8)] pb-8 pt-2">
                {/* Background effects matching game DA */}
                <div className="absolute inset-0 pointer-events-none overflow-hidden">
                    <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_rgba(245,215,110,0.08)_0%,_transparent_70%)]" />
                    <div className="absolute inset-0 opacity-40">
                        <Particles theme="gold" density={25} />
                    </div>
                </div>

                <div className="relative z-10 flex flex-col">
                    {menuItems.map((item, index) => {
                        const isActive = activeMenu === item.id;
                        return (
                            <Button
                                variant="simple"
                                key={item.id}
                                data-tutorial-target={item.id}
                                className={`group relative w-full bg-transparent border-none cursor-pointer flex items-center justify-between py-4 px-8 transition-all duration-300 opacity-0 translate-y-4 ${animateIn ? 'animate-fade-in-up' : ''}`}
                                style={{ animationFillMode: 'forwards', animationDelay: `${index * 40 + 50}ms` }}
                                onClick={() => { item.onClick?.(); onClose(); }}
                            >
                                {/* Hover background gradient */}
                                <div className={`absolute inset-0 bg-gradient-to-r from-[#F5D76E]/0 via-[#F5D76E]/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 ${isActive ? 'opacity-100' : ''}`} />
                                
                                {/* Left active indicator */}
                                <div className={`absolute left-0 top-1/2 -translate-y-1/2 w-1 h-0 bg-[#F5D76E] transition-all duration-300 group-hover:h-2/3 ${isActive ? 'h-full shadow-[0_0_12px_#F5D76E]' : ''}`} />

                                <div className="flex items-center gap-4 relative z-10">
                                    <img 
                                        src={item.icon} 
                                        alt="" 
                                        className={`w-6 h-6 object-contain transition-transform duration-500 group-hover:scale-110 group-hover:brightness-125 ${isActive ? 'brightness-125 scale-110 drop-shadow-[0_0_8px_rgba(245,215,110,0.6)]' : 'opacity-60'}`} 
                                    />
                                    <span className={`font-cinzel text-xl font-bold tracking-[0.2em] uppercase transition-all duration-300 ${isActive ? 'text-[#F5D76E] drop-shadow-[0_0_8px_rgba(245,215,110,0.4)]' : 'text-[#8b9ba0] group-hover:text-[#e0dcd0]'}`}>
                                        {item.label}
                                    </span>
                                </div>

                                {item.badge > 0 && (
                                    <span className="relative z-10 inline-flex min-w-[22px] h-[22px] px-1.5 items-center justify-center rounded-full bg-[#d94848] text-white text-xs font-bold shadow-[0_0_10px_rgba(217,72,72,0.5)]">
                                        {item.badge > 99 ? '99+' : item.badge}
                                    </span>
                                )}
                            </Button>
                        );
                    })}

                    {onLogout && (
                        <div 
                            className={`mt-4 mx-8 pt-6 border-t border-[#314245]/50 opacity-0 translate-y-4 ${animateIn ? 'animate-fade-in-up' : ''}`} 
                            style={{ animationFillMode: 'forwards', animationDelay: `${menuItems.length * 40 + 50}ms` }}
                        >
                            <Button
                                variant="simple"
                                onClick={() => { onLogout(); onClose(); }}
                                className="w-full bg-transparent border-none cursor-pointer text-[#d94848] font-bold text-lg uppercase tracking-[0.2em] transition-all duration-300 hover:text-[#ff5e5e] hover:drop-shadow-[0_0_8px_rgba(217,72,72,0.5)] hover:scale-105 py-2"
                            >
                                {t('lobby.logout', 'LOGOUT')}
                            </Button>
                        </div>
                    )}
                </div>
            </div>
            
            <style dangerouslySetInnerHTML={{
                __html: `
                @keyframes fadeInUpMenu {
                    from { opacity: 0; transform: translateY(15px); }
                    to { opacity: 1; transform: translateY(0); }
                }
                .animate-fade-in-up {
                    animation: fadeInUpMenu 0.4s cubic-bezier(0.16, 1, 0.3, 1) forwards;
                }
            `}} />
        </div>
    );
}
