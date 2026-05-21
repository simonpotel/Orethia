import { useTranslation } from 'react-i18next';
import { Button } from './Button';
import { ParticlesWrapper } from './UIParticle';

interface FeaturedCardProps {
    title: string;
    description?: string;
    imageSrc: string;
    label?: string;
    onEnterQueue?: () => void;
    onLearnMore?: () => void;
    className?: string;
    disabled?: boolean;
}

export function FeaturedCard({
    title,
    description,
    imageSrc,
    label = 'FEATURED EVENT',
    onEnterQueue,
    onLearnMore,
    className = '',
    disabled = false,
}: FeaturedCardProps) {
    const { t } = useTranslation();
    return (
        <div className={`relative group rounded-sm p-[1px] bg-gradient-to-b from-white/40 to-white/10 ${!disabled && 'hover:from-[#F5D76E] hover:to-[#AA7C11]'} ${disabled ? 'opacity-50 grayscale-[60%] pointer-events-none cursor-not-allowed' : 'cursor-pointer'} shadow-[0_0_30px_rgba(245,215,110,0.05)] hover:shadow-[0_0_60px_rgba(245,215,110,0.18)] transition-all duration-500 h-64 sm:h-80 lg:h-auto lg:flex-1 lg:min-h-0 ${className}`}>
            <div className="relative overflow-hidden rounded-sm flex flex-col bg-[#080c0e]/70 backdrop-blur-md w-full h-full">

                <div className="absolute inset-0 z-0 overflow-hidden">
                    <img
                        src={imageSrc}
                        alt={title}
                        className="w-full h-full object-cover transform scale-105 group-hover:scale-110 group-hover:-translate-y-2 transition-transform duration-[4s] ease-out opacity-90"
                    />
                    <div className="absolute inset-0 bg-gradient-to-r from-[#080c0e] via-[#080c0e]/70 lg:via-[#080c0e]/55 to-transparent" />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#080c0e] via-transparent to-[#080c0e]/30" />
                    <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_right,_rgba(96,165,250,0.12),_transparent_55%)]" />
                </div>

                <div className="absolute top-0 left-0 w-16 h-16 pointer-events-none">
                    <div className="absolute top-0 left-0 w-full h-[1px] bg-gradient-to-r from-[#F5D76E]/60 to-transparent" />
                    <div className="absolute top-0 left-0 w-[1px] h-full bg-gradient-to-b from-[#F5D76E]/60 to-transparent" />
                </div>
                <div className="absolute top-0 right-0 w-16 h-16 pointer-events-none">
                    <div className="absolute top-0 right-0 w-full h-[1px] bg-gradient-to-l from-[#F5D76E]/60 to-transparent" />
                    <div className="absolute top-0 right-0 w-[1px] h-full bg-gradient-to-b from-[#F5D76E]/60 to-transparent" />
                </div>
                <div className="absolute bottom-0 left-0 w-16 h-16 pointer-events-none">
                    <div className="absolute bottom-0 left-0 w-full h-[1px] bg-gradient-to-r from-[#F5D76E]/60 to-transparent" />
                    <div className="absolute bottom-0 left-0 w-[1px] h-full bg-gradient-to-t from-[#F5D76E]/60 to-transparent" />
                </div>
                <div className="absolute bottom-0 right-0 w-16 h-16 pointer-events-none">
                    <div className="absolute bottom-0 right-0 w-full h-[1px] bg-gradient-to-l from-[#F5D76E]/60 to-transparent" />
                    <div className="absolute bottom-0 right-0 w-[1px] h-full bg-gradient-to-t from-[#F5D76E]/60 to-transparent" />
                </div>

                <div className="relative z-10 p-6 lg:p-12 lg:pr-24 [@media(min-aspect-ratio:2/1)]:p-8 flex flex-col justify-end h-full">
                    <div className="text-[#8b9ba0] font-bold text-[10px] lg:text-xs tracking-[0.4em] mb-2 lg:mb-4 shrink-0">
                        {label}
                    </div>
                    <h2 className="font-cinzel text-4xl sm:text-5xl md:text-6xl xl:text-7xl font-black text-[#F5D76E] tracking-wider sm:tracking-widest leading-none mb-4 lg:mb-6 transition-colors [text-shadow:0_4px_16px_rgba(0,0,0,0.7),0_0_30px_rgba(245,215,110,0.4)] group-hover:[text-shadow:0_4px_16px_rgba(0,0,0,0.7),0_0_45px_rgba(245,215,110,0.7)]">
                        {title}
                    </h2>
                    {description && (
                        <p className="text-sm lg:text-base xl:text-lg text-[#f4eef5]/80 max-w-3xl mb-6 lg:mb-10 [@media(min-aspect-ratio:2/1)]:mb-6 leading-relaxed border-l-4 border-[#F5D76E]/50 pl-3 lg:pl-4 py-1">
                            {description}
                        </p>
                    )}

                    <div className="flex flex-wrap gap-4 lg:gap-6 mt-auto items-center">
                        <ParticlesWrapper theme="gold" density={28} alwaysOn>
                            <Button variant="gold" onClick={onEnterQueue} disabled={disabled}>{t('lobby.enter_queue')}</Button>
                        </ParticlesWrapper>

                        <Button variant="simple" onClick={onLearnMore}>{t('lobby.learn_more')}</Button>
                    </div>

                </div>
            </div>
        </div>
    );
}
