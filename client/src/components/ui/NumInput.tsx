import { useState, useEffect } from 'react';
import { Input } from './Input';

interface NumInputProps {
    value: number;
    onChange: (v: number) => void;
    step?: number | string;
    min?: number;
    max?: number;
    className?: string;
}

// composant d'input numérique avec gestion d'état local
export function NumInput({ value, onChange, step = 'any', min, max, className = '' }: NumInputProps) {
    // on garde une version locale pour que la saisie soit fluide
    const [local, setLocal] = useState(value.toString());
    useEffect(() => setLocal(value.toString()), [value]);

    // soumission de la valeur finale
    const submit = () => {
        const v = parseFloat(local);
        if (!isNaN(v)) onChange(v);
        else setLocal(value.toString());
    };

    return (
        <Input
            type="number"
            step={step}
            min={min}
            max={max}
            value={local}
            onChange={e => setLocal(e.target.value)}
            onBlur={submit}
            onKeyDown={e => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
            className={`w-full text-center [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none ${className}`}
        />
    );
}
