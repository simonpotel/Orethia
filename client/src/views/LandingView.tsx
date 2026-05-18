import { useTranslation } from 'react-i18next';
import { MarketHeader } from '@/components/market/MarketHeader';
import { MarketFooter } from '@/components/market/MarketFooter';
import { Button } from '@/components/ui/Button';
import { ParticlesWrapper } from '@/components/ui/UIParticle';
import { SmoothScroll } from '@/components/ui/SmoothScroll';

interface LandingViewProps {
    onEnterGame: () => void;
}

interface ImageTextSectionProps {
    imageSrc: string;
    eyebrow: string;
    title: string;
    body: string;
    lazy?: boolean;
    width?: number;
    height?: number;
}

function ImageTextSection({ imageSrc, eyebrow, title, body, lazy = true, width, height }: ImageTextSectionProps) {
    return (
        <section className="relative w-full h-screen overflow-hidden flex items-center justify-center">
            <div className="absolute inset-0 z-0">
                <img 
                    src={imageSrc} 
                    alt={`${title} background`} 
                    className="w-full h-full object-cover" 
                    loading={lazy ? "lazy" : "eager"}
                    width={width}
                    height={height}
                />
                <div className="absolute inset-0 bg-[#080c0e]/40" />
                <div className="absolute inset-0" style={{ backgroundImage: 'linear-gradient(to bottom, #080c0e 0%, rgba(8,12,14,0.85) 8%, rgba(8,12,14,0.5) 20%, rgba(8,12,14,0.2) 32%, rgba(8,12,14,0) 45%, rgba(8,12,14,0) 55%, rgba(8,12,14,0.2) 68%, rgba(8,12,14,0.5) 80%, rgba(8,12,14,0.85) 92%, #080c0e 100%)' }} />
            </div>

            <div className="relative z-20 max-w-4xl px-6 sm:px-10 text-center py-24 sm:py-32">
                <div className="text-[#F5D76E] text-[10px] sm:text-xs font-bold tracking-[0.5em] uppercase mb-5 [text-shadow:0_2px_12px_rgba(0,0,0,0.8)]">
                    {eyebrow}
                </div>
                <h2 className="text-3xl md:text-4xl font-bold tracking-[0.2em] uppercase text-[#f4eef5] leading-[1.15] mb-6 [text-shadow:0_4px_20px_rgba(0,0,0,0.9)]">
                    {title}
                </h2>
                <p className="text-sm sm:text-base text-[#f4eef5]/90 max-w-2xl mx-auto leading-relaxed [text-shadow:0_2px_10px_rgba(0,0,0,0.8)]">
                    {body}
                </p>
            </div>
        </section>
    );
}

export function LandingView({ onEnterGame }: LandingViewProps) {
    const { t } = useTranslation();
    return (
        <SmoothScroll>
            <div className="min-h-screen bg-[#080c0e] text-[#f4eef5] font-sans selection:bg-[#F5D76E] selection:text-black overflow-x-hidden">
            <style dangerouslySetInnerHTML={{
                __html: `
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
            `}} />

            <MarketHeader onEnterGame={onEnterGame} />
            <main id="main-content">
                <section className="relative min-h-screen flex flex-col items-center justify-center pt-20">
                    <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none">
                        <img
                            src="/photos/Lake.webp"
                            alt="Mist-covered lake in the realm of Orethia"
                            className="w-full h-full object-cover object-center"
                            loading="eager"
                            width={2912}
                            height={1632}
                        />
                        <div className="absolute inset-0 bg-[#080c0e]/20" />
                        <div className="absolute inset-0 bg-gradient-to-t from-[#080c0e] via-[#080c0e]/20 to-transparent" />
                    </div>

                    <div className="relative z-10 flex flex-col items-center justify-center w-full max-w-4xl px-4">
                        <img
                            src="/Logo_title_orethia.svg"
                            alt="Orethia"
                            width={1124}
                            height={425}
                            className="w-full max-w-2xl mb-8 transform hover:scale-105 transition-transform duration-700 animate-fade-in-up delay-100"
                            style={{ filter: 'drop-shadow(0 0 15px rgba(245,215,110,0.3))' }}
                        />

                        <div className="flex items-center justify-center w-full mb-12 animate-fade-in-up delay-300">
                            <h2 className="text-2xl md:text-3xl text-[#f4eef5] tracking-[0.4em] font-semibold text-center uppercase">
                                {t('landing.subtitle', 'Coming First June')}
                            </h2>
                        </div>

                        <div className="animate-fade-in-up delay-500">
                            <ParticlesWrapper theme="white" density={30} alwaysOn>
                                <Button variant="cyber" size="lg" onClick={onEnterGame}>
                                    {t('landing.try_experience', 'Free to Play')}
                                </Button>
                            </ParticlesWrapper>
                        </div>
                    </div>

                    <div className="relative z-10 mt-24 flex flex-col items-center gap-2 animate-fade-in-up delay-700">
                        <span className="text-[#8b9ba0] text-xs tracking-widest uppercase">{t('landing.scroll_to_explore', 'Scroll to explore')}</span>
                        <svg className="w-4 h-4 text-[#8b9ba0] animate-bounce" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                        </svg>
                    </div>
                </section>

                <ImageTextSection
                    imageSrc="/photos/Mysterious.webp"
                    eyebrow={t('landing.section1_eyebrow', 'The Realm Awaits')}
                    title={t('landing.section1_title', 'Unveil the Mysteries of Orethia')}
                    body={t('landing.section1_body', 'Beyond the veil of forgotten ages, a world steeped in secrets whispers your name. Every shadow conceals a forgotten truth, every stone hides the echo of an ancient war. Prepare to uncover what lies beneath.')}
                    width={1490}
                    height={980}
                />

                <ImageTextSection
                    imageSrc="/photos/Stone.webp"
                    eyebrow={t('landing.section2_eyebrow', 'Forge Your Legend')}
                    title={t('landing.section2_title', 'A Universe Like No Other')}
                    body={t('landing.section2_body', 'From the sunlit shores to the frostbound peaks, Orethia is a living world carved by strategy, seasons, and stories that change with every battle. Command armies, shape kingdoms, and leave a mark that time itself cannot erase.')}
                    width={1456}
                    height={816}
                />

                <section id="news" className="relative text-[#f4eef5] py-24 overflow-hidden">
                    <div className="absolute inset-0 z-0">
                        <img 
                            src="/photos/Lake2.webp" 
                            alt="Moonlit landscape of Orethia" 
                            className="w-full h-full object-cover opacity-60" 
                            loading="lazy"
                            width={2912}
                            height={1632}
                        />
                        <div className="absolute inset-0 bg-[#080c0e]/35" />
                        <div className="absolute inset-0 bg-gradient-to-b from-[#080c0e] via-transparent to-[#080c0e]" />
                    </div>

                    <div className="relative z-10 max-w-6xl mx-auto px-6">
                        <div className="flex items-center justify-center mb-16">
                            <h2 className="text-3xl md:text-4xl font-bold tracking-[0.3em] uppercase text-[#f4eef5]">
                                {t('landing.latest_news', 'Latest News')}
                            </h2>
                        </div>

                        <article className="group relative max-w-3xl mx-auto rounded-sm p-[1px] bg-gradient-to-b from-white/50 to-white/10 hover:from-white/90 hover:to-white/30 transition-all duration-500 shadow-2xl">
                            <div className="bg-[#263335]/90 backdrop-blur-sm text-[#f4eef5] rounded-sm overflow-hidden relative">
                                <div className="relative overflow-hidden border-b border-white/10">
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-0">
                                        <img
                                            src="/photos/ARRender.webp"
                                            alt="AR Render showing battlefield"
                                            className="w-full h-auto object-contain group-hover:scale-[1.02] transition-transform duration-700"
                                            loading="lazy"
                                            width={2048}
                                            height={1152}
                                        />
                                        <img
                                            src="/photos/ARVR.webp"
                                            alt="VR experience of Orethia"
                                            className="w-full h-auto object-contain group-hover:scale-[1.02] transition-transform duration-700"
                                            loading="lazy"
                                            width={2048}
                                            height={1536}
                                        />
                                    </div>
                                    <div className="absolute bottom-0 left-0 bg-[#F5D76E] text-[#1a1500] font-bold text-xs uppercase tracking-wider px-3 py-1 m-4">
                                        {t('landing.development', 'Development')}
                                    </div>
                                </div>
                                <div className="p-6 sm:p-8 flex flex-col">
                                    <h3 className="text-xl sm:text-2xl font-semibold text-[#f4eef5] mb-3 group-hover:text-[#F5D76E] transition-colors uppercase tracking-[0.15em]">
                                        {t('landing.ar_vr_title', 'Bringing Orethia to AR & VR')}
                                    </h3>
                                    <p className="text-[#8b9ba0] text-sm mb-4 uppercase tracking-widest">
                                        {t('landing.in_development', 'In Development')}
                                    </p>
                                    <p className="text-sm leading-relaxed text-[#b5bfc2]">
                                        {t('landing.ar_vr_description', 'We are actively developing augmented reality and virtual reality support for Orethia. Step directly into the battlefield, command your troops with your hands, and experience the seasons of war like never before. Our team is building immersive AR and VR experiences that will redefine how you play strategy games.')}
                                    </p>
                                </div>
                            </div>
                        </article>
                    </div>
                </section>
            </main>

            <MarketFooter />
            </div>
        </SmoothScroll>
    );
}
