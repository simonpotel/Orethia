import type { ReactNode, InputHTMLAttributes } from 'react';

// input de texte stylisé pour le debug
interface DebugInputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'className'> {
    className?: string;
}

export function DebugInput({ className = '', ...props }: DebugInputProps) {
    return (
        <input
            {...props}
            className={`bg-zinc-800 border border-zinc-600 text-white text-[10px] px-2 py-1.5 rounded placeholder-zinc-500 focus:outline-none focus:border-zinc-500 ${className}`}
        />
    );
}

// bouton de debug avec variantes de couleur
interface DebugButtonProps {
    children: ReactNode;
    onClick: () => void;
    variant?: 'primary' | 'danger' | 'secondary';
    className?: string;
    active?: boolean;
}

export function DebugButton({ children, onClick, variant = 'primary', className = '', active }: DebugButtonProps) {
    const variants = {
        primary: 'bg-emerald-600 hover:bg-emerald-700 text-white',
        danger: 'bg-red-600 hover:bg-red-700 text-white',
        secondary: 'bg-zinc-700 hover:bg-zinc-600 text-white'
    };

    return (
        <button
            onClick={onClick}
            className={`py-1.5 text-[10px] font-bold tracking-wider rounded transition-colors ${variants[variant]} ${active ? 'ring-2 ring-white/50 z-10 scale-[1.02]' : ''} ${className}`}
        >
            {children}
        </button>
    );
}

// carte de statistique avec label et valeur
interface DebugStatCardProps {
    label: string;
    value: string | number;
    color?: 'white' | 'emerald' | 'cyan' | 'red' | 'amber';
    size?: 'normal' | 'large';
}

export function DebugStatCard({ label, value, color = 'white', size = 'large' }: DebugStatCardProps) {
    const colors = {
        white: 'text-white',
        emerald: 'text-emerald-400',
        cyan: 'text-cyan-400',
        red: 'text-red-400',
        amber: 'text-amber-400'
    };

    const sizes = {
        normal: 'text-xl',
        large: 'text-2xl'
    };

    return (
        <div className="bg-zinc-800 p-3 rounded">
            <div className="text-zinc-500 uppercase text-[9px]">{label}</div>
            <div className={`font-bold ${sizes[size]} ${colors[color]}`}>{value}</div>
        </div>
    );
}

// ligne de détail avec label et valeur
interface DebugInfoRowProps {
    label: string;
    value: string | number;
    valueColor?: 'white' | 'emerald' | 'cyan' | 'amber';
}

export function DebugInfoRow({ label, value, valueColor = 'white' }: DebugInfoRowProps) {
    const colors = {
        white: 'text-white',
        emerald: 'text-emerald-400',
        cyan: 'text-cyan-400',
        amber: 'text-amber-400'
    };

    return (
        <div className="flex justify-between text-[10px]">
            <span className="text-zinc-500">{label}</span>
            <span className={colors[valueColor]}>{value}</span>
        </div>
    );
}

// section avec titre
interface DebugSectionProps {
    title: string;
    children: ReactNode;
}

export function DebugSection({ title, children }: DebugSectionProps) {
    return (
        <div>
            <div className="text-zinc-500 uppercase text-[9px] mb-2">{title}</div>
            {children}
        </div>
    );
}

// conteneur de carte info (background semi-transparent)
interface DebugInfoBoxProps {
    children: ReactNode;
    className?: string;
}

export function DebugInfoBox({ children, className = '' }: DebugInfoBoxProps) {
    return (
        <div className={`bg-zinc-800/50 p-2 rounded space-y-1 ${className}`}>
            {children}
        </div>
    );
}

// liste scrollable
interface DebugListProps {
    children: ReactNode;
    maxHeight?: string;
    emptyMessage?: string;
    isEmpty?: boolean;
}

export function DebugList({ children, maxHeight = 'max-h-[200px]', emptyMessage = 'No items', isEmpty }: DebugListProps) {
    if (isEmpty) {
        return <div className="text-center italic text-zinc-500 py-4">{emptyMessage}</div>;
    }

    return (
        <div className={`space-y-0.5 ${maxHeight} overflow-y-auto`}>
            {children}
        </div>
    );
}

// élément de liste cliquable
interface DebugListItemProps {
    children: ReactNode;
    onClick?: () => void;
    isSelected?: boolean;
    className?: string;
}

export function DebugListItem({ children, onClick, isSelected, className = '' }: DebugListItemProps) {
    return (
        <div
            onClick={onClick}
            className={`px-2 py-1.5 text-[10px] rounded transition-colors cursor-pointer ${isSelected
                ? 'bg-emerald-600/30 text-white border border-emerald-500'
                : 'text-zinc-400 hover:bg-zinc-800 border border-transparent'
                } ${className}`}
        >
            {children}
        </div>
    );
}
