import { useState, useEffect } from 'react';

// composant d'input numérique avec gestion d'état local
export function NumInput({ value, onChange, step = 0.5 }: { value: number, onChange: (v: number) => void, step?: number }) {
    // on garde une version locale pour que la saisie soit fluide
    const [local, setLocal] = useState(value.toFixed(1));
    useEffect(() => setLocal(value.toFixed(1)), [value]);

    // soumission de la valeur finale
    const submit = () => {
        const v = parseFloat(local);
        if (!isNaN(v)) onChange(v);
        else setLocal(value.toFixed(1));
    };

    return (
        <input
            type="number" step={step} value={local}
            onChange={e => setLocal(e.target.value)}
            onBlur={submit}
            // valide sur entrée en simulant une perte de focus
            onKeyDown={e => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
            className="w-full bg-black/40 border border-white/10 px-2 py-1 rounded text-center text-[10px] focus:border-blue-500 outline-none"
        />
    );
}
