import { useState } from 'react';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { FriendListItem } from '@/components/ui/FriendListItem';
import { GameModeCard } from '@/components/ui/GameModeCard';
import { FeaturedCard } from '@/components/ui/FeaturedCard';

export interface PlayerLobbyViewProps {
    onEnterNormal?: () => void;
}

const MOCK_GOLD = 0;

const friends: { id: number; status: 'online' | 'in-match' | 'offline'; statusText: string }[] = [];

export function PlayerLobbyView({ onEnterNormal }: PlayerLobbyViewProps) {
    const [isSidebarOpen, setIsSidebarOpen] = useState(true);

    return (
        <div className="min-h-screen bg-[#141311] text-[#e0dcd0] font-sans flex flex-col relative w-full h-screen overflow-hidden">
            <style dangerouslySetInnerHTML={{
                __html: `
                @import url('https://fonts.googleapis.com/css2?family=Cinzel:wght@400;500;600;700;800&family=Lato:wght@300;400;700&display=swap');
                .font-cinzel { font-family: 'Cinzel', serif; }
                .font-lato { font-family: 'Lato', sans-serif; }
                .scrollbar-hide::-webkit-scrollbar {
                    display: none;
                }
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
                        <button className="text-[#cba85d] font-cinzel text-lg font-bold tracking-[0.2em] border-b-2 border-[#cba85d] pb-2 text-shadow-sm">PLAY</button>
                        <button className="text-[#8c8577] hover:text-[#e0dcd0] font-cinzel text-lg font-semibold tracking-[0.2em] transition-colors pb-2">STORE</button>
                        <button className="text-[#8c8577] hover:text-[#e0dcd0] font-cinzel text-lg font-semibold tracking-[0.2em] transition-colors pb-2">LEADERBOARD</button>
                    </nav>
                </div>
                <div className="flex items-center gap-4 lg:gap-8">
                    <div className="hidden sm:flex items-center gap-2 lg:gap-3 bg-[#1a1814] px-3 lg:px-4 py-1 lg:py-2 border border-[#3a352a] rounded-sm group cursor-pointer hover:border-[#cba85d]/50 transition-colors">
                        <img src="/Gold.png" alt="Gold" className="w-5 h-5 lg:w-6 lg:h-6 rounded-full group-hover:scale-110 transition-transform" />
                        <span className="font-cinzel font-bold text-[#e0dcd0] text-sm lg:text-lg">{MOCK_GOLD.toLocaleString()}</span>
                        <div className="w-[1px] h-4 lg:h-6 bg-[#3a352a] mx-1 lg:mx-2" />
                        <span className="text-lg lg:text-xl text-[#cba85d] font-bold pb-1">+</span>
                    </div>
                    <div className="flex items-center gap-3 lg:gap-4 cursor-pointer group">
                        <Avatar
                            src="/photos/ARVR.png"
                            alt="Avatar"
                            shape="circle"
                            borderVariant="gold"
                            hoverScale
                            className="w-10 h-10 lg:w-14 lg:h-14"
                        />
                        <button className="xl:hidden text-[#cba85d]">
                            <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" /></svg>
                        </button>
                    </div>
                </div>
            </header>

            <main className="flex-1 flex flex-col lg:flex-row relative z-10 px-4 lg:px-10 pb-4 lg:pb-10 pt-4 lg:pt-6 gap-6 lg:gap-8 overflow-y-auto lg:overflow-hidden overflow-x-hidden">

                <div
                    className={`relative flex h-auto lg:h-full shrink-0 transition-[width,margin] duration-500 ease-in-out z-30
                    ${isSidebarOpen ? 'w-full lg:w-[340px]' : 'w-full lg:w-0'}`}
                >
                    <aside className={`w-full lg:w-[340px] flex flex-col gap-6 h-full transition-all duration-500 ease-in-out ${!isSidebarOpen && 'lg:opacity-0 lg:invisible'}`}>
                        <div className="flex-1 min-h-[400px] lg:min-h-0 bg-[#1a1814]/70 border border-[#3a352a] rounded-sm backdrop-blur-md overflow-hidden flex flex-col shadow-2xl relative">
                            <div className="absolute top-0 left-0 w-full h-[2px] bg-gradient-to-r from-transparent via-[#cba85d]/30 to-transparent" />

                            <div className="p-4 lg:p-6 border-b border-[#3a352a]/50 bg-gradient-to-b from-[#2a2620]/30 to-transparent">
                                <div className="flex items-center justify-between mb-4">
                                    <h3 className="font-cinzel font-bold text-[#cba85d] text-xs lg:text-sm tracking-[0.2em]">SOCIAL NETWORK</h3>
                                    <Badge variant="neutral">{friends.length} ONLINE</Badge>
                                </div>
                                <div className="relative">
                                    <input
                                        type="text"
                                        placeholder="Search friend..."
                                        className="w-full bg-[#0a0908] border border-[#3a352a] text-[#e0dcd0] text-sm font-lato px-4 py-2 focus:outline-none focus:border-[#cba85d]/50 transition-colors"
                                    />
                                </div>
                            </div>

                            <div className="flex-1 overflow-y-auto scrollbar-hide space-y-1 p-2 lg:p-4">
                                {friends.map((friend) => (
                                    <FriendListItem
                                        key={friend.id}
                                        name={`Commandant_${friend.id}9x`}
                                        status={friend.status}
                                        statusText={friend.statusText}
                                        avatarSrc="/photos/ARRender.png"
                                    />
                                ))}
                            </div>
                        </div>
                    </aside>

                    <button
                        onClick={() => setIsSidebarOpen(!isSidebarOpen)}
                        className="hidden lg:flex absolute top-1/2 left-full w-6 h-16 bg-[#1a1814] border border-[#3a352a] rounded-r-sm border-l-0 items-center justify-center cursor-pointer hover:bg-[#cba85d]/20 hover:text-[#cba85d] transition-all z-40 transform -translate-y-1/2"
                    >
                        <svg className={`w-4 h-4 text-[#8c8577] transition-transform duration-500 ${!isSidebarOpen ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                        </svg>
                    </button>
                </div>

                <section className="flex-1 flex flex-col gap-6 lg:gap-8 h-auto lg:h-full lg:min-w-0 relative z-20">

                    <FeaturedCard
                        title="OPENFRONT"
                        imageSrc="/Background.png"
                        label="FEATURED EVENT"
                    />

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:flex-1 lg:min-h-0 min-h-[480px] md:min-h-0">

                        <GameModeCard
                            title="NORMAL"
                            imageSrc="/normal.png"
                            onClick={onEnterNormal}
                            colorScheme="gold"
                            icon={
                                <svg className="w-4 h-4 lg:w-5 lg:h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" />
                                </svg>
                            }
                        />

                        <GameModeCard
                            title="RANKED"
                            imageSrc="/ranked.png"
                            colorScheme="gold"
                            badge={<Badge variant="gold">SEASON 0</Badge>}
                            icon={
                                <svg className="w-4 h-4 lg:w-5 lg:h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                                </svg>
                            }
                        />

                        <GameModeCard
                            title="NAVAL BATTLE"
                            imageSrc="/warship.png"
                            colorScheme="blue"
                            imagePosition="object-cover object-[center_100%]"
                            badge={<Badge variant="blue" pulse>NEW EVENT</Badge>}
                            icon={
                                <svg className="w-4 h-4 lg:w-5 lg:h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 15a4 4 0 004 4h9a5 5 0 10-.1-9.999 5.002 5.002 0 10-9.78 2.096A4.001 4.001 0 003 15z" />
                                </svg>
                            }
                        />

                    </div>

                </section>
            </main>
        </div>
    );
}
