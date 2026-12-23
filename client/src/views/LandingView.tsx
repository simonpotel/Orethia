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
        <section className="relative w-full overflow-hidden">
            <img
                src={imageSrc}
                alt={`${title} background`}
                className="w-full h-auto block"
                loading={lazy ? 'lazy' : 'eager'}
                width={width}
                height={height}
            />
            <div className="absolute inset-0 bg-[#080c0e]/50" />
            <div className="absolute inset-0 flex items-center justify-center">
                <div className="max-w-4xl px-6 sm:px-10 text-center">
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
            </div>
        </section>
    );
}

export function LandingView({ onEnterGame }: LandingViewProps) {
    const { t } = useTranslation();
    return (
        <SmoothScroll>
            <div className="min-h-screen bg-[#080c0e] text-[#f4eef5] selection:bg-[#F5D76E] selection:text-black overflow-x-hidden">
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
                {/* Hero */}
                <section className="relative min-h-screen flex flex-col items-center justify-center pt-20">
                    <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none">
                        <img
                            src="/photos/island.webp"
                            alt="Aerial view of an Orethia island during a match"
                            className="w-full h-full object-cover object-center"
                            loading="eager"
                            width={864}
                            height={486}
                        />
                        <div className="absolute inset-0 bg-[#080c0e]/20" />
                        <div className="absolute inset-0 bg-gradient-to-t from-[#080c0e] via-transparent to-transparent" />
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
                                {t('landing.subtitle', 'Seasons of War')}
                            </h2>
                        </div>

                        <div className="animate-fade-in-up delay-500">
                            <ParticlesWrapper theme="white" density={30} alwaysOn>
                            <Button variant="simple" size="lg" onClick={onEnterGame}>
                                    {t('landing.try_experience', 'Jouer gratuitement')}
                                </Button>
                            </ParticlesWrapper>
                        </div>
                    </div>

                    <div className="relative z-10 mt-24 flex flex-col items-center gap-2 animate-fade-in-up delay-700">
                        <span className="text-[#8b9ba0] text-xs tracking-widest uppercase">{t('landing.scroll_to_explore', 'Défiler pour explorer')}</span>
                        <svg className="w-4 h-4 text-[#8b9ba0] animate-bounce" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                        </svg>
                    </div>
                </section>

                <ImageTextSection
                    imageSrc="/photos/night-island.webp"
                    eyebrow={t('landing.section1_eyebrow', 'Le Royaume Vous Attend')}
                    title={t('landing.section1_title', "Dévoilez les Mystères d'Orethia")}
                    body={t('landing.section1_body', "Au-delà du voile des âges oubliés, un monde chargé de secrets murmure votre nom.")}
                    width={864}
                    height={486}
                />

                <ImageTextSection
                    imageSrc="/photos/battle.webp"
                    eyebrow={t('landing.fight_eyebrow', 'Blood and Steel')}
                    title={t('landing.fight_title', 'Fight for Orethia')}
                    body={t('landing.fight_body', 'Every conquest is written in blood. Lead your armies to glory or fall beneath the sword of your enemies.')}
                />

                <ImageTextSection
                    imageSrc="/photos/biomes.webp"
                    eyebrow={t('landing.section2_eyebrow', 'Forgez Votre Légende')}
                    title={t('landing.section2_title', 'Un Univers Unique')}
                    body={t('landing.section2_body', "Des rivages ensoleillés aux sommets gelés, Orethia est un monde vivant façonné par la stratégie.")}
                    width={864}
                    height={486}
                />

                <ImageTextSection
                    imageSrc="/photos/snow-biome.webp"
                    eyebrow={t('landing.snow_eyebrow', 'The Frozen North')}
                    title={t('landing.snow_title', 'Where Winter Never Dies')}
                    body={t('landing.snow_body', 'In the frozen reaches of Orethia, only the strongest endure. Master the cold or be consumed by it.')}
                />

                <ImageTextSection
                    imageSrc="/photos/port.webp"
                    eyebrow={t('landing.boats_eyebrow', 'Rule the Seas')}
                    title={t('landing.boats_title', 'Command the Waters')}
                    body={t('landing.boats_body', 'Fleets carry your banners across the seas of Orethia. Control the waters, control the world.')}
                />


                {/* News */}
                <section id="news" className="relative text-[#f4eef5] py-24 overflow-hidden">
                    <div className="absolute inset-0 z-0">
                        <img
                            src="/photos/night.webp"
                            alt="Orethia battlefield at night"
                            className="w-full h-full object-cover opacity-60"
                            loading="lazy"
                            width={864}
                            height={486}
                        />
                        <div className="absolute inset-0 bg-[#080c0e]/35" />
                    </div>

                    <div className="relative z-10 max-w-6xl mx-auto px-6">
                        <div className="flex items-center justify-center mb-16">
                            <h2 className="text-3xl md:text-4xl font-bold tracking-[0.3em] uppercase text-[#f4eef5]">
                                {t('landing.latest_news', 'Dernières Nouvelles')}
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
                                        {t('landing.development', 'Développement')}
                                    </div>
                                </div>
                                <div className="p-6 sm:p-8 flex flex-col">
                                    <h3 className="text-xl sm:text-2xl font-semibold text-[#f4eef5] mb-3 group-hover:text-[#F5D76E] transition-colors uppercase tracking-[0.15em]">
                                        {t('landing.ar_vr_title', 'Orethia en AR & VR')}
                                    </h3>
                                    <p className="text-[#8b9ba0] text-sm mb-4 uppercase tracking-widest">
                                        {t('landing.in_development', 'En Développement')}
                                    </p>
                                    <p className="text-sm leading-relaxed text-[#b5bfc2]">
                                        {t('landing.ar_vr_description', 'Nous développons activement la réalité augmentée et virtuelle pour Orethia.')}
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
