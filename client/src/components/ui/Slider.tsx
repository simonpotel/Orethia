import type { InputHTMLAttributes } from 'react';

interface SliderProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
    className?: string;
}

export function Slider({ className = '', ...props }: SliderProps) {
    return (
        <input
            type="range"
            {...props}
            className={`cursor-pointer bg-[#353942] rounded-full appearance-none h-1 focus:outline-none focus:bg-[#4a5d75] ${className}`}
        />
    );
}
