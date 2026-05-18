interface PlayerLobbyMobileMenuProps {
    isOpen: boolean;
    onClose: () => void;
    activeMenu: 'play' | 'social' | 'lobby' | 'profile' | 'leaderboard';
    pendingIncomingCount: number;
    onOpenPlay?: () => void;
    onOpenSocial?: () => void;
    onOpenLobby?: () => void;
    onOpenLeaderboard?: () => void;
    onOpenProfile?: () => void;
    onLogout?: () => void;
}

export function PlayerLobbyMobileMenu({
    isOpen,
    onClose,
    activeMenu,
    pendingIncomingCount,
    onOpenPlay,
    onOpenSocial,
    onOpenLobby,
    onOpenLeaderboard,
    onOpenProfile,
    onLogout,
}: PlayerLobbyMobileMenuProps) {
    if (!isOpen) return null;

    return (
        <div className="xl:hidden absolute top-20 lg:top-24 left-0 w-full bg-[#080c0e]/95 backdrop-blur-md border-b border-[#F5D76E]/20 py-6 px-6 flex flex-col items-center space-y-6 text-center z-[100] shadow-[0_4px_30px_rgba(0,0,0,0.5)]">
            <button
                className={`bg-transparent border-none cursor-pointer flex items-center gap-2 ${activeMenu === 'play' ? 'text-[#F5D76E]' : 'text-[#8b9ba0] hover:text-[#e0dcd0]'} font-cinzel text-lg font-bold tracking-[0.2em] uppercase transition-colors`}
                onClick={() => { onOpenPlay?.(); onClose(); }}
            >
                PLAY
            </button>
            <button
                className={`bg-transparent border-none cursor-pointer flex items-center gap-2 ${activeMenu === 'social' ? 'text-[#F5D76E]' : 'text-[#8b9ba0] hover:text-[#e0dcd0]'} font-cinzel text-lg font-bold tracking-[0.2em] uppercase transition-colors`}
                onClick={() => { onOpenSocial?.(); onClose(); }}
            >
                SOCIAL
                {pendingIncomingCount > 0 && (
                    <span className="ml-2 inline-flex min-w-[18px] h-[18px] px-1 items-center justify-center rounded-full bg-[#d94848] text-white text-[10px] leading-none font-bold">
                        {pendingIncomingCount > 99 ? '99+' : pendingIncomingCount}
                    </span>
                )}
            </button>
            <button
                className={`bg-transparent border-none cursor-pointer flex items-center gap-2 ${activeMenu === 'lobby' ? 'text-[#cba85d]' : 'text-[#8c8577] hover:text-[#e0dcd0]'} font-cinzel text-lg font-bold tracking-[0.2em] uppercase transition-colors`}
                onClick={() => { onOpenLobby?.(); onClose(); }}
            >
                LOBBY
            </button>
            <button
                className={`bg-transparent border-none cursor-pointer flex items-center gap-2 ${activeMenu === 'leaderboard' ? 'text-[#cba85d]' : 'text-[#8c8577] hover:text-[#e0dcd0]'} font-cinzel text-lg font-bold tracking-[0.2em] uppercase transition-colors`}
                onClick={() => { onOpenLeaderboard?.(); onClose(); }}
            >
                LEADERBOARD
            </button>
            <button
                className={`bg-transparent border-none cursor-pointer flex items-center gap-2 ${activeMenu === 'profile' ? 'text-[#cba85d]' : 'text-[#8c8577] hover:text-[#e0dcd0]'} font-cinzel text-lg font-bold tracking-[0.2em] uppercase transition-colors`}
                onClick={() => { onOpenProfile?.(); onClose(); }}
            >
                PROFILE
            </button>
            {onLogout && (
                <button
                    onClick={() => { onLogout(); onClose(); }}
                    className="sm:hidden bg-transparent border-none cursor-pointer text-[#d94848] font-bold text-lg uppercase tracking-[0.2em] mt-4 pt-6 border-t border-[#314245]/40 w-[80%] transition-colors hover:brightness-125"
                >
                    LOGOUT
                </button>
            )}
        </div>
    );
}
