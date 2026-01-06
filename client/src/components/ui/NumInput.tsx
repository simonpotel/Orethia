import { useState, useEffect } from 'react';

interface NumInputProps {
    value: number;
    onChange: (v: number) => void;
    step?: number;
    className?: string;
}

// composant d'input numérique avec gestion d'état local
export function NumInput({ value, onChange, className = '' }: NumInputProps) {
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
        <input
            type="number"
            step="any" // allows any decimal precision typing
            value={local}
            onChange={e => setLocal(e.target.value)}
            onBlur={submit}
            onKeyDown={e => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
            className={`w-full bg-black/40 border border-white/10 px-2 py-1 rounded text-center text-[10px] focus:border-blue-500 outline-none ${className}`}
        />
    );
}
