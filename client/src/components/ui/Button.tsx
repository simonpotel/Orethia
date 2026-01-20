import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { ui } from './theme';

type ButtonVariant = 'primary' | 'secondary' | 'danger';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
    children: ReactNode;
    variant?: ButtonVariant;
}

export function Button({ children, className = '', variant = 'primary', ...props }: ButtonProps) {
    const variants = {
        primary: ui.buttonPrimary,
        secondary: ui.buttonSecondary,
        danger: ui.buttonDanger
    };

    return (
        <button
            {...props}
            className={`${ui.buttonBase} ${variants[variant]} ${props.disabled ? 'opacity-50 cursor-not-allowed' : ''} ${className}`}
        >
            {children}
        </button>
    );
}
