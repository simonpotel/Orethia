import type { ReactNode } from 'react';

type CardColorScheme = 'gold' | 'blue' | 'hud-blue' | 'ranked';

interface GameModeCardProps {
    title: string;
    description?: string;
    subtitle?: string;
    imageSrc: string;
    onClick?: () => void;
    badge?: ReactNode;
    icon?: ReactNode;
    colorScheme?: CardColorScheme;
    imagePosition?: string;
    className?: string;
    disabled?: boolean;
}

const schemeClasses: Record<CardColorScheme, {
    borderGradient: string;
    borderGradientHover: string;
    bg: string;
    accentColor: string;
    accentBg: string;
    titleHover: string;
    glow: string;
}> = {
    gold: {
        borderGradient: 'from-white/30 to-white/5',
        borderGradientHover: 'group-hover:from-white/50 group-hover:to-white/20',
        bg: 'bg-[#263335]/70 backdrop-blur-md',
        accentColor: 'text-[#8b9ba0]',
        accentBg: 'bg-[#8b9ba0]',
        titleHover: 'group-hover:text-[#F5D76E]',
        glow: 'group-hover:shadow-[0_0_30px_rgba(255,255,255,0.08)]',
    },
    ranked: {
        borderGradient: 'from-[#d94848]/60 to-[#6b1a1a]/40',
        borderGradientHover: 'group-hover:from-[#d94848] group-hover:to-[#6b1a1a]',
        bg: 'bg-[#263335]/70 backdrop-blur-md',
        accentColor: 'text-[#fca5a5]',
        accentBg: 'bg-[#d94848]',
        titleHover: 'group-hover:text-[#fca5a5]',
        glow: 'shadow-[0_0_30px_rgba(217,72,72,0.12)] group-hover:shadow-[0_0_40px_rgba(217,72,72,0.25)]',
    },
    blue: {
        borderGradient: 'from-white/40 to-white/10',
        borderGradientHover: 'group-hover:from-[#60a5fa] group-hover:to-[#1e3a5f]',
        bg: 'bg-[#0d1417]',
        accentColor: 'text-[#60a5fa]',
        accentBg: 'bg-[#60a5fa]',
        titleHover: 'group-hover:text-[#90cdf4]',
        glow: 'group-hover:shadow-[0_0_40px_rgba(96,165,250,0.18)]',
    },
    'hud-blue': {
        borderGradient: 'from-white/40 to-white/10',
        borderGradientHover: 'group-hover:from-[#F5D76E] group-hover:to-[#AA7C11]',
        bg: 'bg-[#263335]',
        accentColor: 'text-[#F5D76E]',
        accentBg: 'bg-[#F5D76E]',
        titleHover: 'group-hover:text-[#f4eef5]',
        glow: 'group-hover:shadow-[0_0_40px_rgba(245,215,110,0.15)]',
    },
};


export function GameModeCard({
    title,
    description,
    subtitle,
    imageSrc,
    onClick,
    badge,
    icon,
    colorScheme = 'gold',
    imagePosition = 'object-cover',
    className = '',
    disabled = false,
}: GameModeCardProps) {
    const s = schemeClasses[colorScheme];

    return (
        <div
            onClick={disabled ? undefined : onClick}
            className={`group relative rounded-sm p-[1px] bg-gradient-to-b ${s.borderGradient} ${!disabled && s.borderGradientHover} ${!disabled && s.glow} ${disabled ? 'opacity-50 grayscale-[60%] pointer-events-none cursor-not-allowed' : 'cursor-pointer'} transition-all duration-500 shadow-[0_8px_24px_rgba(0,0,0,0.5)] ${className}`}
        >
            <div className={`relative overflow-hidden rounded-sm ${s.bg} flex flex-col justify-end p-6 lg:p-8 h-full`}>
                <div className="absolute inset-0 z-0 overflow-hidden">
                    <img
                        src={imageSrc}
                        alt={title}
                        className={`w-full h-full ${imagePosition} transform scale-105 ${!disabled && 'group-hover:scale-110'} transition-transform duration-[3s] ease-out opacity-70`}
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#080c0e] via-[#080c0e]/60 to-[#080c0e]/20" />
                    <div className="absolute inset-0 bg-gradient-to-r from-[#080c0e]/80 via-transparent to-transparent opacity-60" />
                </div>

                <div className="absolute top-0 left-0 w-10 h-10 pointer-events-none opacity-60 group-hover:opacity-100 transition-opacity">
                    <div className={`absolute top-0 left-0 w-full h-[1px] ${s.accentBg}`} />
                    <div className={`absolute top-0 left-0 w-[1px] h-full ${s.accentBg}`} />
                </div>
                <div className="absolute bottom-0 right-0 w-10 h-10 pointer-events-none opacity-60 group-hover:opacity-100 transition-opacity">
                    <div className={`absolute bottom-0 right-0 w-full h-[1px] ${s.accentBg}`} />
                    <div className={`absolute bottom-0 right-0 w-[1px] h-full ${s.accentBg}`} />
                </div>

                {badge && (
                    <div className="absolute top-0 right-0 z-10 p-3 lg:p-4">{badge}</div>
                )}

                {icon && (
                    <div className="absolute top-4 left-4 lg:top-6 lg:left-6 z-10">
                        <div className={`w-10 h-10 lg:w-12 lg:h-12 border border-current ${s.accentColor} rounded-sm flex items-center justify-center bg-[#080c0e]/60 backdrop-blur-sm transition-colors`}>
                            {icon}
                        </div>
                    </div>
                )}

                <div className="relative z-20">
                    {subtitle && (
                        <div className={`mb-3 text-[10px] lg:text-xs font-bold tracking-[0.35em] uppercase ${s.accentColor}`}>
                            {subtitle}
                        </div>
                    )}
                    <h4 className={`font-cinzel font-bold text-[#F5D76E] tracking-[0.2em] text-2xl lg:text-3xl uppercase ${s.titleHover} transition-colors mb-2 [text-shadow:0_2px_8px_rgba(0,0,0,0.6),0_0_20px_rgba(245,215,110,0.35)] group-hover:[text-shadow:0_2px_8px_rgba(0,0,0,0.6),0_0_28px_rgba(245,215,110,0.6)]`}>
                        {title}
                    </h4>
                    {description && (
                        <p className="text-xs lg:text-sm text-[#8b9ba0] group-hover:text-[#f4eef5]/80 transition-colors leading-relaxed max-w-md">
                            {description}
                        </p>
                    )}
                </div>

                <div className={`absolute bottom-0 left-0 w-full h-[2px] bg-gradient-to-r from-transparent ${!disabled && `group-hover:via-current`} ${s.accentColor} to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-700`} />
            </div>
        </div>
    );
}
