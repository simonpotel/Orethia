import type { InputHTMLAttributes } from 'react';
import { ui } from './theme';

interface InputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'className'> {
    className?: string;
}

export function Input({ className = '', ...props }: InputProps) {
    return (
        <input
            {...props}
            className={`${ui.input} ${className}`}
        />
    );
}
