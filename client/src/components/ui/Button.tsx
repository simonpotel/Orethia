import type { ButtonHTMLAttributes, CSSProperties, ReactNode } from 'react';
import { SoundManager } from '@/components/audio/SoundManager';

type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'success' | 'cyber' | 'gold' | 'simple';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
    children: ReactNode;
    variant?: ButtonVariant;
    isModern?: boolean;
    size?: 'sm' | 'md' | 'lg';
}

const SIZE_VARS: Record<NonNullable<ButtonProps['size']>, CSSProperties & Record<string, string>> = {
    sm: { '--angle-width': '16px', '--btn-height': '38px', WebkitTapHighlightColor: 'transparent' },
    md: { '--angle-width': '22px', '--btn-height': '52px', WebkitTapHighlightColor: 'transparent' },
    lg: { '--angle-width': '26px', '--btn-height': '60px', WebkitTapHighlightColor: 'transparent' },
};

const SIZE_PADDING: Record<NonNullable<ButtonProps['size']>, string> = {
    sm: 'px-5 text-xs',
    md: 'px-8 text-base',
    lg: 'px-10 text-lg',
};

type Tone = 'white' | 'gold' | 'danger' | 'success';

const TONE_MAP: Record<ButtonVariant, Tone> = {
    primary: 'gold',
    gold: 'gold',
    secondary: 'white',
    cyber: 'white',
    danger: 'danger',
    success: 'success',
    simple: 'white',
};

const toneStyles: Record<Tone, { border: string; dot: string; inner: string }> = {
    white: {
        border: 'bg-gradient-to-b from-[rgba(255,255,255,0.95)] to-[rgba(255,255,255,0.3)]',
        dot: 'bg-[rgba(255,255,255,0.4)]',
        inner: 'bg-[#263335] text-white group-hover:bg-[#314245]',
    },
    gold: {
        border: 'bg-gradient-to-b from-[#F5D76E] to-[#AA7C11]',
        dot: 'bg-[rgba(245,215,110,0.6)]',
        inner: 'bg-[#1a1500] text-[#F5D76E] group-hover:bg-[#2b2300] group-hover:[text-shadow:0_0_10px_rgba(245,215,110,0.4)]',
    },
    danger: {
        border: 'bg-gradient-to-b from-[#ff8a8a] to-[#6b1a1a]',
        dot: 'bg-[rgba(255,138,138,0.6)]',
        inner: 'bg-[#2a0d0d] text-[#ff9b9b] group-hover:bg-[#3a1515]',
    },
    success: {
        border: 'bg-gradient-to-b from-[#86efac] to-[#15803d]',
        dot: 'bg-[rgba(134,239,172,0.6)]',
        inner: 'bg-[#0f2e1f] text-[#4ade80] group-hover:bg-[#173d2a]',
    },
};

export function Button({
    children,
    className = '',
    variant = 'primary',
    size = 'md',
    isModern: _isModern,
    onClick,
    onMouseEnter,
    ...props
}: ButtonProps) {
    const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
        if (!props.disabled) {
            SoundManager.playSound('click');
        }
        if (onClick) onClick(e);
    };

    const handleMouseEnter = (e: React.MouseEvent<HTMLButtonElement>) => {
        if (!props.disabled) {
            SoundManager.playSound('hover', 0.5);
        }
        if (onMouseEnter) onMouseEnter(e);
    };
    if (variant === 'simple') {
        const simpleSize = {
            sm: 'min-h-7 px-3 py-1 text-[10px]',
            md: 'min-h-9 px-4 py-2 text-xs',
            lg: 'min-h-10 px-5 py-2.5 text-sm',
        }[size];

        return (
            <button
                {...props}
                onClick={handleClick}
                onMouseEnter={handleMouseEnter}
                className={`inline-flex items-center justify-center gap-2 rounded-sm border border-[#3a352a] bg-[#14120f]/80 font-cinzel font-semibold uppercase tracking-[0.12em] text-[#d8d2c4] shadow-sm transition-colors duration-150 hover:border-[#cba85d]/60 hover:bg-[#211c12] hover:text-[#f5d76e] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 ${simpleSize} ${className}`}
            >
                {children}
            </button>
        );
    }

    const tone = toneStyles[TONE_MAP[variant]];

    return (
        <button
            {...props}
            onClick={handleClick}
            onMouseEnter={handleMouseEnter}
            style={{ ...SIZE_VARS[size], ...(props.style ?? {}) }}
            className={`group relative inline-flex items-center justify-center bg-transparent border-none p-0 drop-shadow-[0_8px_16px_rgba(0,0,0,0.4)] select-none transition-transform duration-100 ease-[cubic-bezier(0.4,0,0.2,1)] active:scale-[0.96] ${props.disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'} ${className}`}
        >
            <div className={`absolute inset-0 clip-border-hex ${tone.border}`} />

            <div className={`clip-dot-hex absolute w-[5px] h-[3px] z-[2] pointer-events-none ${tone.dot} -top-[1px] left-[calc(var(--angle-width)-2px)]`} />
            <div className={`clip-dot-hex absolute w-[5px] h-[3px] z-[2] pointer-events-none ${tone.dot} -top-[1px] right-[calc(var(--angle-width)-2px)] scale-x-[-1]`} />
            <div className={`clip-dot-hex absolute w-[5px] h-[3px] z-[2] pointer-events-none ${tone.dot} -bottom-[1px] left-[calc(var(--angle-width)-2px)] scale-y-[-1]`} />
            <div className={`clip-dot-hex absolute w-[5px] h-[3px] z-[2] pointer-events-none ${tone.dot} -bottom-[1px] right-[calc(var(--angle-width)-2px)] scale-x-[-1] scale-y-[-1]`} />

            <div className={`relative flex items-center justify-center gap-3 w-full h-[calc(var(--btn-height)-2px)] m-[1px] ${SIZE_PADDING[size]} font-medium tracking-[0.15em] uppercase clip-inner-hex transition-all duration-150 ${tone.inner}`}>
                {children}
            </div>
        </button>
    );
}
