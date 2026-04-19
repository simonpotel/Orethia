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

    border: string;
    hoverBorder: string;
    bg: string;
    iconBorder: string;
    iconColor: string;
    titleHover: string;
    descriptionColor: string;
    descriptionHover: string;
    bottomLineHover: string;
}> = {
    gold: {
        border: 'border-[#3a352a]',
        hoverBorder: 'hover:border-[#cba85d]/80',
        bg: 'bg-[#1a1814]',
        iconBorder: 'border-[#3a352a] group-hover:border-[#cba85d]/50 group-hover:bg-[#cba85d]/10',
        iconColor: 'text-[#8c8577] group-hover:text-[#cba85d]',
        titleHover: 'group-hover:text-[#cba85d]',
        descriptionColor: 'text-[#8c8577]',
        descriptionHover: 'group-hover:text-[#b5af9f]',
        bottomLineHover: 'group-hover:via-[#cba85d]',
    },
    blue: {
        border: 'border-[#1e3a5f]',
        hoverBorder: 'hover:border-[#4299e1]',
        bg: 'bg-[#0a121a]',
        iconBorder: 'border-[#1e3a5f] group-hover:border-[#4299e1]/50 group-hover:bg-[#4299e1]/10',
        iconColor: 'text-[#4a729e] group-hover:text-[#90cdf4]',
        titleHover: 'group-hover:text-[#90cdf4]',
        descriptionColor: 'text-[#4a729e]',
        descriptionHover: 'group-hover:text-[#63b3ed]',
        bottomLineHover: 'group-hover:via-[#4299e1]',
    },
    'hud-blue': {
        border: 'border-[#0d1726]',
        hoverBorder: 'hover:border-[#e89a42]',
        bg: 'bg-[#1a2b4a]',
        iconBorder: 'border-[#0d1726] group-hover:border-[#e89a42]/50 group-hover:bg-[#e89a42]/10',
        iconColor: 'text-[#2a4a7a] group-hover:text-[#e5c158]',
        titleHover: 'group-hover:text-[#f4eef5]',
        descriptionColor: 'text-[#2a4a7a]',
        descriptionHover: 'group-hover:text-[#f4eef5]',
        bottomLineHover: 'group-hover:via-[#e89a42]',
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
            className={`group relative overflow-hidden rounded-sm border ${s.border} ${s.hoverBorder} ${disabled ? 'opacity-40 grayscale pointer-events-none cursor-not-allowed' : 'cursor-pointer'} transition-all duration-500 ${s.bg} flex flex-col justify-end p-6 lg:p-8 shadow-xl ${className}`}
        >
            <div className="absolute inset-0 z-0 overflow-hidden">
                <img
                    src={imageSrc}
                    alt={title}
                    className={`w-full h-full ${imagePosition} transform scale-100 ${!disabled && 'group-hover:scale-110'} transition-transform duration-[3s] ease-out opacity-60`}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#050a14] via-[#050a14]/40 to-transparent" />

                <div className="absolute inset-0 bg-gradient-to-br from-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
            </div>

            {badge && (
                <div className="absolute top-0 right-0 z-10 p-3 lg:p-4">{badge}</div>
            )}

            {colorScheme === 'blue' && (
                <div className="absolute inset-0 z-10 bg-[url('data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI4IiBoZWlnaHQ9IjgiPgo8cGF0aCBkPSJNMCAwbDhfOFpNOCAwbC04IDgiIHN0cm9rZT0icmdiYSg2NiwgMTUzLCAyMjUsIDAuMDUpIiBzdHJva2Utd2lkdGg9IjEiLz4KPC9zdmc+')] opacity-20 group-hover:opacity-40 transition-opacity pointer-events-none" />
            )}

            <div className="relative z-20">
                {icon && (
                    <div className="flex justify-between items-center mb-4 lg:mb-6">
                        <div className={`w-8 h-8 lg:w-10 lg:h-10 border ${s.iconBorder} rounded-sm flex items-center justify-center transition-colors`}>
                            <span className={`${s.iconColor} transition-colors`}>{icon}</span>
                        </div>
                    </div>
                )}
                <h4 className={`font-cinzel font-bold text-[#e0dcd0] tracking-[0.2em] text-xl lg:text-2xl ${s.titleHover} transition-colors mb-2`}>
                    {title}
                </h4>
                {description && (
                    <p className={`font-lato text-xs lg:text-sm ${s.descriptionColor} ${s.descriptionHover} transition-colors`}>
                        {description}
                    </p>
                )}
            </div>

            <div className={`absolute bottom-0 left-0 w-full h-[3px] bg-gradient-to-r from-transparent via-transparent to-transparent ${s.bottomLineHover} transition-all duration-700`} />
        </div>
    );
}
