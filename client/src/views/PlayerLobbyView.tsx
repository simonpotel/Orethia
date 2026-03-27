import { useState } from 'react';

export interface PlayerLobbyViewProps {
    onEnterNormal?: () => void;
}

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

            {/* Cinematic Background effect */}
            <div className="absolute inset-0 pointer-events-none z-0">
                <img src="/Background.png" className="w-full h-full object-cover opacity-10 blur-[8px]" alt="" />
                <div className="absolute inset-0 bg-gradient-to-b from-[#141311] via-[#141311]/80 to-[#141311]" />
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-transparent via-[#141311]/80 to-[#141311]" />
            </div>

            {/* Header */}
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
                        <button className="text-[#8c8577] hover:text-[#e0dcd0] font-cinzel text-lg font-semibold tracking-[0.2em] transition-colors pb-2">ARMORY</button>
                        <button className="text-[#8c8577] hover:text-[#e0dcd0] font-cinzel text-lg font-semibold tracking-[0.2em] transition-colors pb-2">STORE</button>
                        <button className="text-[#8c8577] hover:text-[#e0dcd0] font-cinzel text-lg font-semibold tracking-[0.2em] transition-colors pb-2">LEADERBOARD</button>
                    </nav>
                </div>
                <div className="flex items-center gap-4 lg:gap-8">
                    <div className="hidden sm:flex items-center gap-2 lg:gap-3 bg-[#1a1814] px-3 lg:px-4 py-1 lg:py-2 border border-[#3a352a] rounded-sm group cursor-pointer hover:border-[#cba85d]/50 transition-colors">
                        <img src="/Gold.png" alt="Gold" className="w-5 h-5 lg:w-6 lg:h-6 rounded-full group-hover:scale-110 transition-transform" />
                        <span className="font-cinzel font-bold text-[#e0dcd0] text-sm lg:text-lg">12,450</span>
                        <div className="w-[1px] h-4 lg:h-6 bg-[#3a352a] mx-1 lg:mx-2"></div>
                        <span className="text-lg lg:text-xl text-[#cba85d] font-bold pb-1">+</span>
                    </div>
                    <div className="flex items-center gap-3 lg:gap-4 cursor-pointer group">
                        <div className="text-right hidden sm:block">
                            <div className="font-lato font-bold text-[#e0dcd0] text-xs lg:text-sm tracking-wide group-hover:text-[#cba85d] transition-colors">WARRIOR_77</div>
                            <div className="font-cinzel text-[10px] lg:text-xs text-[#8c8577] tracking-widest text-[#cba85d]">RANK 42</div>
                        </div>
                        <div className="w-10 h-10 lg:w-14 lg:h-14 rounded-full border-2 border-[#cba85d] overflow-hidden bg-[#2a2620] shadow-[0_0_15px_rgba(203,168,93,0.3)] shrink-0">
                            <img src="/photos/ARVR.png" alt="Avatar" className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" />
                        </div>
                        {/* Mobile Menu Icon */}
                        <button className="xl:hidden text-[#cba85d]">
                            <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" /></svg>
                        </button>
                    </div>
                </div>
            </header>

            <main className="flex-1 flex flex-col lg:flex-row relative z-10 px-4 lg:px-10 pb-4 lg:pb-10 pt-4 lg:pt-6 gap-6 lg:gap-8 overflow-y-auto lg:overflow-hidden overflow-x-hidden">

                {/* Responsive Sidebar Container */}
                <div
                    className={`relative flex h-auto lg:h-full shrink-0 transition-[width,margin] duration-500 ease-in-out z-30 
                    ${isSidebarOpen ? 'w-full lg:w-[340px]' : 'w-full lg:w-0'}`}
                >
                    <aside className={`w-full lg:w-[340px] flex flex-col gap-6 h-full transition-all duration-500 ease-in-out ${!isSidebarOpen && 'lg:opacity-0 lg:invisible'}`}>
                        <div className="flex-1 min-h-[400px] lg:min-h-0 bg-[#1a1814]/70 border border-[#3a352a] rounded-sm backdrop-blur-md overflow-hidden flex flex-col shadow-2xl relative">
                            <div className="absolute top-0 left-0 w-full h-[2px] bg-gradient-to-r from-transparent via-[#cba85d]/30 to-transparent"></div>

                            <div className="p-4 lg:p-6 border-b border-[#3a352a]/50 bg-gradient-to-b from-[#2a2620]/30 to-transparent">
                                <div className="flex items-center justify-between mb-4">
                                    <h3 className="font-cinzel font-bold text-[#cba85d] text-xs lg:text-sm tracking-[0.2em]">SOCIAL NETWORK</h3>
                                    <span className="text-[#8c8577] text-[10px] lg:text-xs font-lato">5 ONLINE</span>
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
                                {[1, 2, 3, 4, 5, 6, 7].map((i) => (
                                    <div key={i} className="flex items-center gap-3 lg:gap-4 p-2 lg:p-3 hover:bg-[#2a2620]/80 border border-transparent hover:border-[#3a352a] rounded-sm cursor-pointer transition-all group">
                                        <div className="relative shrink-0">
                                            <div className="w-10 h-10 lg:w-12 lg:h-12 rounded-sm bg-[#3a352a] overflow-hidden border border-[#141311]">
                                                <img src="/photos/ARRender.png" alt="Friend" className="w-full h-full object-cover opacity-70 group-hover:opacity-100 transition-opacity" />
                                            </div>
                                            <div className={`absolute -bottom-1 -right-1 w-3 h-3 lg:w-3.5 lg:h-3.5 rounded-full border-2 border-[#1a1814] ${i <= 3 ? 'bg-green-500 shadow-[0_0_10px_rgba(34,197,94,0.5)]' : i === 4 ? 'bg-yellow-500' : 'bg-gray-600'}`} />
                                        </div>
                                        <div className="min-w-0 flex-1">
                                            <div className="font-lato font-bold text-xs lg:text-sm text-[#e0dcd0] truncate group-hover:text-white transition-colors">Commandant_{i}9x</div>
                                            <div className="font-cinzel text-[8px] lg:text-[10px] text-[#8c8577] tracking-wider truncate">
                                                {i <= 3 ? 'IN LOBBY' : i === 4 ? 'IN MATCH - MINUTE 14' : 'OFFLINE'}
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </aside>

                    {/* Toggle Button for Desktop Sidebar */}
                    <button
                        onClick={() => setIsSidebarOpen(!isSidebarOpen)}
                        className={`hidden lg:flex absolute top-1/2 left-full w-6 h-16 bg-[#1a1814] border border-[#3a352a] ${!isSidebarOpen ? 'rounded-r-sm border-l-0' : 'rounded-r-sm border-l-0'} items-center justify-center cursor-pointer hover:bg-[#cba85d]/20 hover:text-[#cba85d] transition-all z-40 transform -translate-y-1/2`}
                    >
                        <svg className={`w-4 h-4 text-[#8c8577] group-hover:text-[#cba85d] transition-transform duration-500 ${!isSidebarOpen ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                        </svg>
                    </button>
                </div>

                {/* Center / Right: Game Modes Area */}
                <section className="flex-1 flex flex-col gap-6 lg:gap-8 h-auto lg:h-full lg:min-w-0 relative z-20">

                    {/* Featured Mode */}
                    <div className="relative shrink-0 lg:flex-1 group rounded-sm border border-[#cba85d]/30 hover:border-[#cba85d] overflow-hidden cursor-pointer shadow-[0_0_30px_rgba(203,168,93,0.05)] hover:shadow-[0_0_50px_rgba(203,168,93,0.15)] transition-all duration-700 min-h-[400px] lg:min-h-0 lg:max-h-[50%] [@media(min-aspect-ratio:2/1)]:min-h-[350px] [@media(min-aspect-ratio:2/1)]:max-h-[60%] flex flex-col bg-[#0a0908]">
                        <div className="absolute inset-0 z-0 overflow-hidden">
                            <img src="/Background.png" alt="Openfront" className="w-full h-full object-cover transform scale-100 group-hover:scale-105 group-hover:-translate-y-2 transition-transform duration-[3s] ease-out opacity-80" />
                            <div className="absolute inset-0 bg-gradient-to-r from-[#0a0908] via-[#0a0908]/80 lg:via-[#0a0908]/70 to-transparent" />
                            <div className="absolute inset-0 bg-gradient-to-t from-[#0a0908] via-transparent to-[#0a0908]/20" />

                            {/* Particles/Sparks Overlay */}
                            <div className="absolute inset-0 opacity-0 group-hover:opacity-30 transition-opacity duration-1000 bg-[url('data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI0MDAiIGhlaWdodD0iNDAwIj48ZmlsdGVyIGlkPSJuIj48ZmVUdXJidWxlbmNlIHR5cGU9ImZyYWN0YWxOb2lzZSIgYmFzZUZyZXF1ZW5jeT0iMSIgbnVtT2N0YXZlcz0iMyIgc3RpdGNoVGlsZXM9InN0aXRjaCIvPjwvZmlsdGVyPjxyZWN0IHdpZHRoPSI0MDAiIGhlaWdodD0iNDAwIiBmaWxsPSJ0cmFuc3BhcmVudCIgZmlsdGVyPSJ1cmwoI24pIi8+PC9zdmc+')] mix-blend-color-dodge"></div>
                        </div>

                        <div className="relative z-10 p-6 lg:p-12 lg:pr-24 [@media(min-aspect-ratio:2/1)]:p-8 flex flex-col justify-end h-full">
                            <div className="text-[#cba85d] font-cinzel text-[10px] lg:text-xs font-bold tracking-[0.4em] mb-2 lg:mb-4 flex items-center gap-3 lg:gap-4 shrink-0 transform lg:translate-y-4 group-hover:translate-y-0 transition-transform duration-500">
                                <span className="w-8 lg:w-12 h-[2px] bg-gradient-to-r from-[#cba85d] to-transparent"></span>
                                FEATURED EVENT
                            </div>
                            <h2 className="font-cinzel text-[2.5rem] sm:text-5xl md:text-6xl xl:text-8xl [@media(min-aspect-ratio:2/1)]:text-6xl font-black text-white tracking-wider sm:tracking-widest leading-none mb-4 lg:mb-6 [@media(min-aspect-ratio:2/1)]:mb-4 group-hover:text-[#f0d494] transition-colors drop-shadow-2xl">
                                OPENFRONT
                            </h2>
                            <p className="font-lato text-sm lg:text-base xl:text-lg text-[#dcd7c6] max-w-3xl mb-6 lg:mb-10 [@media(min-aspect-ratio:2/1)]:mb-6 leading-relaxed opacity-90 border-l-2 border-[#cba85d]/30 pl-3 lg:pl-4 py-1">
                                The ultimate massive battle experience. Command sprawling legions, conquer immense territories, and carve your legacy in an ever-shifting frontline. The war for Orethia has reached its boiling point.
                            </p>

                            <div className="flex flex-wrap gap-4 lg:gap-6 mt-auto">
                                <button className="relative overflow-hidden px-8 lg:px-14 py-3 lg:py-5 bg-gradient-to-b from-[#dfbe73] to-[#b38e40] text-black font-cinzel font-bold tracking-[0.2em] text-sm lg:text-xl hover:brightness-110 transition-all duration-300 border border-[#f0d494] shadow-[0_0_30px_rgba(223,190,115,0.2)] group-hover:shadow-[0_0_40px_rgba(223,190,115,0.5)] rounded-sm">
                                    <span className="relative z-10 flex items-center justify-center gap-2 lg:gap-3">
                                        <svg className="w-5 h-5 lg:w-6 lg:h-6 fill-current" viewBox="0 0 24 24"><path d="M8 5v14l11-7z" /></svg>
                                        ENTER QUEUE
                                    </span>
                                    <div className="absolute inset-0 bg-white/20 translate-y-full hover:translate-y-0 transition-transform duration-300" />
                                </button>

                                <button className="px-6 lg:px-8 py-3 lg:py-5 border border-[#cba85d]/40 text-[#cba85d] font-cinzel font-bold tracking-[0.2em] text-xs lg:text-sm hover:bg-[#cba85d]/10 transition-colors backdrop-blur-sm rounded-sm">
                                    LEARN MORE
                                </button>
                            </div>
                        </div>
                    </div>

                    {/* Other Modes (3 Cards side-by-side) */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 shrink-0 lg:flex-1 min-h-[600px] md:min-h-[200px] lg:min-h-[300px] [@media(min-aspect-ratio:2/1)]:min-h-[220px]">

                        {/* Normal */}
                        <div
                            onClick={onEnterNormal}
                            className="group relative overflow-hidden rounded-sm border border-[#3a352a] hover:border-[#cba85d]/80 cursor-pointer transition-all duration-500 bg-[#1a1814] flex flex-col justify-end p-6 lg:p-8 shadow-xl"
                        >
                            <div className="absolute inset-0 z-0 overflow-hidden">
                                <img src="/normal.png" alt="Normal" className="w-full h-full object-cover transform scale-100 group-hover:scale-110 transition-transform duration-[3s] ease-out opacity-60" />
                                <div className="absolute inset-0 bg-gradient-to-t from-[#1a1814] via-[#1a1814]/40 to-transparent" />
                                <div className="absolute inset-0 bg-gradient-to-br from-[#2a2620]/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
                            </div>

                            <div className="relative z-20">
                                <div className="w-8 h-8 lg:w-10 lg:h-10 border border-[#3a352a] rounded-sm flex items-center justify-center mb-4 lg:mb-6 group-hover:border-[#cba85d]/50 group-hover:bg-[#cba85d]/10 transition-colors">
                                    <svg className="w-4 h-4 lg:w-5 lg:h-5 text-[#8c8577] group-hover:text-[#cba85d] transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" /></svg>
                                </div>
                                <h4 className="font-cinzel font-bold text-[#e0dcd0] tracking-[0.2em] text-xl lg:text-2xl group-hover:text-[#cba85d] transition-colors mb-2">NORMAL</h4>
                                <p className="font-lato text-xs lg:text-sm text-[#8c8577] group-hover:text-[#b5af9f] transition-colors">Standard 5v5 unranked battles. Perfect for practicing new strategies.</p>
                            </div>

                            <div className="absolute bottom-0 left-0 w-full h-[3px] bg-gradient-to-r from-transparent via-[#cba85d]/0 to-transparent group-hover:via-[#cba85d] transition-all duration-700" />
                        </div>

                        {/* Ranked */}
                        <div className="group relative overflow-hidden rounded-sm border border-[#3a352a] hover:border-[#cba85d]/80 cursor-pointer transition-all duration-500 bg-[#1a1814] flex flex-col justify-end p-6 lg:p-8 shadow-xl">
                            <div className="absolute inset-0 z-0 overflow-hidden">
                                <img src="/ranked.png" alt="Ranked" className="w-full h-full object-cover transform scale-100 group-hover:scale-110 transition-transform duration-[3s] ease-out opacity-60" />
                                <div className="absolute inset-0 bg-gradient-to-t from-[#1a1814] via-[#1a1814]/40 to-transparent" />
                                <div className="absolute inset-0 bg-gradient-to-br from-[#2a2620]/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
                            </div>
                            <div className="absolute top-0 right-0 z-10 p-3 lg:p-4">
                                <div className="text-[9px] lg:text-[10px] bg-[#cba85d]/20 text-[#cba85d] font-bold px-2 py-1 rounded-sm border border-[#cba85d]/30 font-cinzel tracking-wider">SEASON 0</div>
                            </div>

                            <div className="relative z-20">
                                <div className="w-8 h-8 lg:w-10 lg:h-10 border border-[#3a352a] rounded-sm flex items-center justify-center mb-4 lg:mb-6 group-hover:border-[#cba85d]/50 group-hover:bg-[#cba85d]/10 transition-colors">
                                    <svg className="w-4 h-4 lg:w-5 lg:h-5 text-[#8c8577] group-hover:text-[#cba85d] transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
                                </div>
                                <h4 className="font-cinzel font-bold text-[#e0dcd0] tracking-[0.2em] text-xl lg:text-2xl group-hover:text-[#cba85d] transition-colors mb-2">RANKED</h4>
                                <p className="font-lato text-xs lg:text-sm text-[#8c8577] group-hover:text-[#b5af9f] transition-colors">Highly competitive ladder. Prove your worth on the battlefield.</p>
                            </div>

                            <div className="absolute bottom-0 left-0 w-full h-[3px] bg-gradient-to-r from-transparent via-[#cba85d]/0 to-transparent group-hover:via-[#cba85d] transition-all duration-700" />
                        </div>

                        {/* Naval Battle Event */}
                        <div className="group relative overflow-hidden rounded-sm border border-[#1e3a5f] hover:border-[#4299e1] cursor-pointer transition-all duration-700 bg-[#0a121a] flex flex-col justify-end p-6 lg:p-8 shadow-xl">
                            <div className="absolute inset-0 z-0 overflow-hidden">
                                <img src="/warship.png" alt="Naval Battle" className="w-full h-full object-cover object-[center_100%] transform scale-100 group-hover:scale-110 transition-transform duration-[3s] ease-out opacity-80" />
                                <div className="absolute inset-0 bg-gradient-to-t from-[#0a121a] via-[#0a121a]/40 to-transparent" />
                                <div className="absolute right-0 top-0 w-48 h-48 lg:w-64 lg:h-64 bg-blue-500/20 rounded-full blur-[60px] lg:blur-[80px] group-hover:bg-blue-400/40 transition-colors duration-700" />
                            </div>
                            <div className="absolute inset-0 z-10 bg-[url('data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI4IiBoZWlnaHQ9IjgiPgo8cGF0aCBkPSJNMCAwbDhfOFpNOCAwbC04IDgiIHN0cm9rZT0icmdiYSg2NiwgMTUzLCAyMjUsIDAuMDUpIiBzdHJva2Utd2lkdGg9IjEiLz4KPC9zdmc+')] opacity-20 group-hover:opacity-40 transition-opacity pointer-events-none"></div>

                            <div className="relative z-20">
                                <div className="flex justify-between items-center mb-4 lg:mb-6">
                                    <div className="w-8 h-8 lg:w-10 lg:h-10 border border-[#1e3a5f] rounded-sm flex items-center justify-center group-hover:border-[#4299e1]/50 group-hover:bg-[#4299e1]/10 transition-colors">
                                        <svg className="w-4 h-4 lg:w-5 lg:h-5 text-[#4a729e] group-hover:text-[#90cdf4] transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 15a4 4 0 004 4h9a5 5 0 10-.1-9.999 5.002 5.002 0 10-9.78 2.096A4.001 4.001 0 003 15z" /></svg>
                                    </div>
                                    <div className="text-[8px] lg:text-[10px] bg-blue-900/40 text-[#90cdf4] font-bold px-2 py-1 rounded-sm border border-blue-500/30 font-cinzel tracking-[0.1em] animate-pulse">NEW EVENT</div>
                                </div>
                                <h4 className="font-cinzel font-bold text-[#e0dcd0] tracking-[0.2em] text-xl lg:text-2xl group-hover:text-[#90cdf4] transition-colors mb-2">NAVAL BATTLE</h4>
                                <p className="font-lato text-xs lg:text-sm text-[#4a729e] group-hover:text-[#63b3ed] transition-colors">Rule the rough seas. Command mighty dreadnoughts and sink enemy fleets.</p>
                            </div>

                            <div className="absolute bottom-0 left-0 w-full h-[3px] bg-gradient-to-r from-transparent via-[#4299e1]/0 to-transparent group-hover:via-[#4299e1] transition-all duration-700 shadow-[0_0_10px_rgba(66,153,225,0.5)]" />
                        </div>

                    </div>

                </section>
            </main>
        </div>
    );
}
