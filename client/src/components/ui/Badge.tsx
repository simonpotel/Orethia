import type { ReactNode } from 'react';

type BadgeVariant = 'gold' | 'blue' | 'neutral' | 'emerald' | 'danger';

interface BadgeProps {
    children: ReactNode;
    variant?: BadgeVariant;
    pulse?: boolean;
    className?: string;
}

const variantClasses: Record<BadgeVariant, string> = {
    gold: 'bg-[#F5D76E]/10 text-[#F5D76E] border-[#F5D76E]/40 shadow-[inset_0_0_8px_rgba(245,215,110,0.15)]',
    blue: 'bg-[#60a5fa]/10 text-[#60a5fa] border-[#60a5fa]/40 shadow-[inset_0_0_8px_rgba(96,165,250,0.1)]',
    emerald: 'bg-[#4ade80]/10 text-[#4ade80] border-[#4ade80]/40 shadow-[inset_0_0_8px_rgba(74,222,128,0.1)]',
    danger: 'bg-[#d94848]/10 text-[#fca5a5] border-[#d94848]/40 shadow-[inset_0_0_8px_rgba(217,72,72,0.1)]',
    neutral: 'bg-[#263335]/60 text-[#8b9ba0] border-[#314245]',
};

export function Badge({ children, variant = 'neutral', pulse = false, className = '' }: BadgeProps) {
    return (
        <span
            className={`text-[9px] font-bold px-2 py-0.5 rounded-sm border tracking-[0.25em] uppercase transition-all ${variantClasses[variant]}${pulse ? ' animate-pulse' : ''} ${className}`}
        >
            {children}
        </span>
    );
}
