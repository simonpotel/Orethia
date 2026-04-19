import type { InputHTMLAttributes } from 'react';
import { Input } from './Input';

interface SliderProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
    className?: string;
}

export function Slider({ className = '', ...props }: SliderProps) {
    return (
        <Input
            type="range"
            {...props}
            className={`cursor-pointer bg-[#353942] rounded-full appearance-none h-1 focus:outline-none focus:bg-[#4a5d75] ${className}`}
        />
    );
}
