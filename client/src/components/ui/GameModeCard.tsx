import type { ReactNode } from 'react';

type CardColorScheme = 'gold' | 'blue' | 'hud-blue';

interface GameModeCardProps {
    title: string;
    description?: string;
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
    iconBorder: string;
    iconColor: string;
    titleHover: string;
    descriptionColor: string;
    descriptionHover: string;
    bottomLineHover: string;
}> = {
    gold: {
        borderGradient: 'from-white/40 to-white/10',
        borderGradientHover: 'group-hover:from-[#F5D76E] group-hover:to-[#AA7C11]',
        bg: 'bg-[#263335]',
        iconBorder: 'border-[#314245] group-hover:border-[#F5D76E]/50 group-hover:bg-[#F5D76E]/10',
        iconColor: 'text-[#8b9ba0] group-hover:text-[#F5D76E]',
        titleHover: 'group-hover:text-[#F5D76E]',
        descriptionColor: 'text-[#8b9ba0]',
        descriptionHover: 'group-hover:text-[#f4eef5]',
        bottomLineHover: 'group-hover:via-[#F5D76E]',
    },
    blue: {
        borderGradient: 'from-white/40 to-white/10',
        borderGradientHover: 'group-hover:from-[#60a5fa] group-hover:to-[#1e3a5f]',
        bg: 'bg-[#0d1417]',
        iconBorder: 'border-[#1e3a5f] group-hover:border-[#60a5fa]/50 group-hover:bg-[#60a5fa]/10',
        iconColor: 'text-[#4a729e] group-hover:text-[#90cdf4]',
        titleHover: 'group-hover:text-[#90cdf4]',
        descriptionColor: 'text-[#4a729e]',
        descriptionHover: 'group-hover:text-[#63b3ed]',
        bottomLineHover: 'group-hover:via-[#60a5fa]',
    },
    'hud-blue': {
        borderGradient: 'from-white/40 to-white/10',
        borderGradientHover: 'group-hover:from-[#F5D76E] group-hover:to-[#AA7C11]',
        bg: 'bg-[#263335]',
        iconBorder: 'border-[#1a2325] group-hover:border-[#F5D76E]/50 group-hover:bg-[#F5D76E]/10',
        iconColor: 'text-[#8b9ba0] group-hover:text-[#F5D76E]',
        titleHover: 'group-hover:text-[#f4eef5]',
        descriptionColor: 'text-[#8b9ba0]',
        descriptionHover: 'group-hover:text-[#f4eef5]',
        bottomLineHover: 'group-hover:via-[#F5D76E]',
    },
};


export function GameModeCard({
    title,
    description,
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
            className={`group relative rounded-sm p-[1px] bg-gradient-to-b ${s.borderGradient} ${!disabled && s.borderGradientHover} ${disabled ? 'opacity-40 grayscale pointer-events-none cursor-not-allowed' : 'cursor-pointer'} transition-all duration-500 shadow-xl ${className}`}
        >
            <div className={`relative overflow-hidden rounded-sm ${s.bg} flex flex-col justify-end p-6 lg:p-8 h-full`}>
                <div className="absolute inset-0 z-0 overflow-hidden">
                    <img
                        src={imageSrc}
                        alt={title}
                        className={`w-full h-full ${imagePosition} transform scale-100 ${!disabled && 'group-hover:scale-110'} transition-transform duration-[3s] ease-out opacity-60`}
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#080c0e] via-[#080c0e]/40 to-transparent" />
                </div>

                {badge && (
                    <div className="absolute top-0 right-0 z-10 p-3 lg:p-4">{badge}</div>
                )}

                <div className="relative z-20">
                    {icon && (
                        <div className="flex justify-between items-center mb-4 lg:mb-6">
                            <div className={`w-8 h-8 lg:w-10 lg:h-10 border ${s.iconBorder} rounded-sm flex items-center justify-center transition-colors`}>
                                <span className={`${s.iconColor} transition-colors`}>{icon}</span>
                            </div>
                        </div>
                    )}
                    <h4 className={`font-bold text-[#f4eef5] tracking-[0.2em] text-xl lg:text-2xl uppercase ${s.titleHover} transition-colors mb-2`}>
                        {title}
                    </h4>
                    {description && (
                        <p className={`text-xs lg:text-sm ${s.descriptionColor} ${s.descriptionHover} transition-colors`}>
                            {description}
                        </p>
                    )}
                </div>

                <div className={`absolute bottom-0 left-0 w-full h-[2px] bg-gradient-to-r from-transparent via-transparent to-transparent ${s.bottomLineHover} transition-all duration-700`} />
            </div>
        </div>
    );
}
