import type { InputHTMLAttributes } from 'react';
import { ui } from './theme';

interface InputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'className'> {
    className?: string;
    isModern?: boolean;
}

export function Input({ className = '', isModern = false, ...props }: InputProps) {
    return (
        <input
            {...props}
            className={`${isModern ? ui.inputModern : ui.input} ${className}`}
        />
    );
}
