import type { ReactNode } from 'react';

type BadgeVariant = 'gold' | 'blue' | 'neutral';

interface BadgeProps {
    children: ReactNode;
    variant?: BadgeVariant;
    pulse?: boolean;
    className?: string;
}

const variantClasses: Record<BadgeVariant, string> = {
    gold: 'bg-[#cba85d]/20 text-[#cba85d] border border-[#cba85d]/30',
    blue: 'bg-blue-900/40 text-[#90cdf4] border border-blue-500/30',
    neutral: 'bg-[#2a2620] text-[#8c8577] border border-[#3a352a]',
};

export function Badge({ children, variant = 'neutral', pulse = false, className = '' }: BadgeProps) {
    return (
        <span
            className={`text-[9px] lg:text-[10px] font-bold px-2 py-1 rounded-sm font-cinzel tracking-wider ${variantClasses[variant]}${pulse ? ' animate-pulse' : ''} ${className}`}
        >
            {children}
        </span>
    );
}
