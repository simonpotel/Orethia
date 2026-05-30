import { useEffect, useState } from 'react';

interface NumberStepperProps {
    value: number;
    onChange: (value: number) => void;
    min: number;
    max: number;
    label: string;
    className?: string;
    inputClassName?: string;
}

export function NumberStepper({
    value,
    onChange,
    min,
    max,
    label,
    className = '',
    inputClassName = '',
}: NumberStepperProps) {
    const [localValue, setLocalValue] = useState(value.toString());

    useEffect(() => {
        setLocalValue(value.toString());
    }, [value]);

    const clamp = (rawValue: number) => Math.max(min, Math.min(max, Math.trunc(rawValue) || min));

    const commit = () => {
        const parsed = Number(localValue);
        if (Number.isNaN(parsed)) {
            setLocalValue(value.toString());
            return;
        }
        onChange(clamp(parsed));
    };

    const buttonClass = "h-12 w-11 shrink-0 border border-[#3a352a] bg-[#0a0908] text-[#cba85d] font-cinzel text-xl leading-none transition-colors hover:border-[#cba85d]/50 hover:bg-[#cba85d]/10 disabled:cursor-not-allowed disabled:opacity-35";

    return (
        <div className={`flex w-full ${className}`}>
            <button
                type="button"
                className={`${buttonClass} rounded-l-sm`}
                onClick={() => onChange(clamp(value - 1))}
                disabled={value <= min}
                aria-label={`- ${label}`}
            >
                -
            </button>
            <input
                type="text"
                inputMode="numeric"
                value={localValue}
                onChange={event => setLocalValue(event.target.value)}
                onBlur={commit}
                onKeyDown={event => {
                    if (event.key === 'Enter') {
                        (event.target as HTMLInputElement).blur();
                    }
                }}
                aria-label={label}
                className={`h-12 min-w-0 flex-1 rounded-none border border-x-0 border-[#3a352a] bg-[#0a0908] px-3 py-2 text-center font-lato text-sm text-[#e0dcd0] transition-colors focus:border-[#cba85d]/50 focus:outline-none ${inputClassName}`}
            />
            <button
                type="button"
                className={`${buttonClass} rounded-r-sm`}
                onClick={() => onChange(clamp(value + 1))}
                disabled={value >= max}
                aria-label={`+ ${label}`}
            >
                +
            </button>
        </div>
    );
}
