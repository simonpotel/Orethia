import { useMemo } from 'react';
import { MarketHeader } from '@/components/market/MarketHeader';
import { MarketFooter } from '@/components/market/MarketFooter';
import { Button } from '@/components/ui/Button';

interface LandingViewProps {
    onEnterGame: () => void;
}

export function LandingView({ onEnterGame }: LandingViewProps) {
    const embers = useMemo(() => {
        return Array.from({ length: 40 }).map((_, i) => {
            const size = Math.random() * 4 + 2;
            const left = Math.random() * 100;
            const duration = Math.random() * 5 + 4;
            const delay = Math.random() * 5;

            return (
                <div
                    key={i}
                    className="ember"
                    style={{
                        left: `${left}%`,
                        width: `${size}px`,
                        height: `${size}px`,
                        animationDuration: `${duration}s`,
                        animationDelay: `${delay}s`
                    }}
                />
            );
        });
    }, []);

    return (
        <div className="min-h-screen bg-[#141311] text-[#e0dcd0] font-sans selection:bg-[#cba85d] selection:text-black overflow-x-hidden">
            <style dangerouslySetInnerHTML={{
                __html: `
                @import url('https://fonts.googleapis.com/css2?family=Cinzel:wght@400;500;600;700&family=Lato:wght@300;400;700&display=swap');
                .font-cinzel { font-family: 'Cinzel', serif; }
                .font-lato { font-family: 'Lato', sans-serif; }
                .bg-parchment {
                    background-color: #eaddca;
                    background-image: url("data:image/svg+xml,%3Csvg width='100' height='100' viewBox='0 0 100 100' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.8' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100' height='100' filter='url(%23noise)' opacity='0.08'/%3E%3C/svg%3E");
                }
                @keyframes fadeInUp {
                    from { opacity: 0; transform: translateY(30px); }
                    to { opacity: 1; transform: translateY(0); }
                }
                .animate-fade-in-up {
                    animation: fadeInUp 1s cubic-bezier(0.16, 1, 0.3, 1) forwards;
                    opacity: 0;
                }
                .delay-100 { animation-delay: 100ms; }
                .delay-300 { animation-delay: 300ms; }
                .delay-500 { animation-delay: 500ms; }
                .delay-700 { animation-delay: 700ms; }

                @keyframes floatUp {
                    0% { transform: translateY(0) translateX(0) scale(1); opacity: 0; }
                    10% { opacity: 1; }
                    90% { opacity: 1; }
                    100% { transform: translateY(-100vh) translateX(20px) scale(0.5); opacity: 0; }
                }
                .ember {
                    position: absolute;
                    bottom: -20px;
                    background: radial-gradient(circle, #ffaa00 0%, #ff5500 50%, rgba(255,85,0,0) 100%);
                    border-radius: 50%;
                    pointer-events: none;
                    animation: floatUp linear infinite;
                    opacity: 0;
                }
            `}} />

            <MarketHeader onEnterGame={onEnterGame} />

            <section className="relative min-h-screen flex flex-col items-center justify-center pt-20">
                <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none">
                    <img
                        src="/Background.png"
                        alt=""
                        className="w-full h-full object-cover object-center opacity-40 blur-[2px]"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#141311] via-[#141311]/60 to-transparent" />
                    <div className="absolute inset-0 bg-gradient-to-b from-[#141311]/80 via-transparent to-transparent" />
                    {embers}
                </div>

                <div className="relative z-10 flex flex-col items-center justify-center w-full max-w-4xl px-4">
                    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-[#cba85d]/10 rounded-full blur-[100px] pointer-events-none" />

                    <img
                        src="/Logo_title_orethia.svg"
                        alt="Orethia"
                        className="w-full max-w-2xl mb-8 transform hover:scale-105 transition-transform duration-700 animate-fade-in-up delay-100"
                        style={{ filter: 'drop-shadow(0 0 15px rgba(203,168,93,0.3))' }}
                    />

                    <div className="flex items-center justify-center w-full mb-12 animate-fade-in-up delay-300">
                        <h2 className="text-2xl md:text-3xl font-cinzel text-white tracking-[0.4em] font-semibold text-center">
                            SEASONS OF WAR
                        </h2>
                    </div>

                    <Button
                        onClick={onEnterGame}
                        className="relative group overflow-hidden px-10 py-4 bg-gradient-to-b from-[#dfbe73] to-[#b38e40] text-black font-cinzel font-bold tracking-widest uppercase hover:brightness-110 border border-[#f0d494] animate-fade-in-up delay-500 shadow-none rounded-none [text-shadow:none]"
                    >
                        <span className="relative z-10 flex items-center justify-center">
                            Try Experience
                        </span>
                        <div className="absolute inset-0 bg-white/20 translate-y-full group-hover:translate-y-0 transition-transform duration-300" />
                    </Button>
                </div>

                <div className="relative z-10 mt-24 flex flex-col items-center gap-2 animate-fade-in-up delay-700">
                    <span className="text-[#6a6557] text-xs font-lato tracking-widest uppercase">Scroll to explore</span>
                    <svg className="w-4 h-4 text-[#6a6557] animate-bounce" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                    </svg>
                </div>
            </section>

            <section id="news" className="bg-parchment text-[#2a2620] py-24 relative">
                <div className="max-w-6xl mx-auto px-6">
                    <div className="flex items-center justify-center mb-16">
                        <h2 className="text-3xl md:text-4xl font-cinzel font-bold tracking-widest uppercase text-[#1a1815]">
                            Latest News
                        </h2>
                    </div>

                    <article className="bg-[#1a1814] text-[#dcd7c6] group border border-[#3a352a] hover:border-[#cba85d] transition-all duration-500 shadow-2xl relative overflow-hidden max-w-3xl mx-auto">
                        <div className="relative overflow-hidden border-b border-[#3a352a]">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-0">
                                <img
                                    src="/photos/ARRender.png"
                                    alt="AR Render"
                                    className="w-full h-48 sm:h-64 object-cover group-hover:scale-105 transition-transform duration-700"
                                />
                                <img
                                    src="/photos/ARVR.png"
                                    alt="AR VR"
                                    className="w-full h-48 sm:h-64 object-cover group-hover:scale-105 transition-transform duration-700"
                                />
                            </div>
                            <div className="absolute bottom-0 left-0 bg-[#cba85d] text-black font-cinzel font-bold text-xs uppercase tracking-wider px-3 py-1 m-4">
                                Development
                            </div>
                        </div>
                        <div className="p-6 sm:p-8 flex flex-col">
                            <h3 className="text-xl sm:text-2xl font-cinzel font-semibold text-white mb-3 group-hover:text-[#cba85d] transition-colors">
                                Bringing Orethia to AR & VR
                            </h3>
                            <p className="text-[#8c8577] text-sm mb-4 font-cinzel">
                                In Development
                            </p>
                            <p className="text-sm leading-relaxed text-[#b5af9f]">
                                We are actively developing augmented reality and virtual reality support for Orethia.
                                Step directly into the battlefield, command your troops with your hands, and experience
                                the seasons of war like never before. Our team is building immersive AR and VR
                                experiences that will redefine how you play strategy games.
                            </p>
                        </div>
                    </article>
                </div>
            </section>

            <MarketFooter />
        </div>
    );
}
