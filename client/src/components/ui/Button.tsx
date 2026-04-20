import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { ui } from './theme';

type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'success';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
    children: ReactNode;
    variant?: ButtonVariant;
    isModern?: boolean;
}

export function Button({ children, className = '', variant = 'primary', isModern = false, ...props }: ButtonProps) {
    const variants = {
        primary: isModern ? 'bg-gradient-to-r from-[#e89a42] to-[#f4ba63] shadow-[0_12px_32px_-8px_rgba(232,154,66,0.4)] hover:shadow-[0_16px_40px_-8px_rgba(232,154,66,0.55)]' : ui.buttonPrimary,
        secondary: isModern ? 'bg-white/10 hover:bg-white/20 shadow-lg' : ui.buttonSecondary,
        danger: isModern ? 'bg-red-500/80 shadow-lg' : ui.buttonDanger,
        success: isModern ? 'bg-emerald-500/80 shadow-lg' : ui.buttonSuccess
    };

    const base = isModern ? ui.buttonAction : ui.buttonBase;

    return (
        <button
            {...props}
            className={`${base} ${variants[variant]} ${props.disabled ? 'opacity-50 cursor-not-allowed' : ''} ${className}`}
        >
            {children}
        </button>
    );
}
