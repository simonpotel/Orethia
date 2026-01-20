import type { ReactNode } from 'react';
import { ui } from './theme';

interface ListProps {
    children: ReactNode;
    maxHeight?: string;
    emptyMessage?: string;
    isEmpty?: boolean;
}

export function List({ children, maxHeight = 'max-h-[200px]', emptyMessage = 'No items', isEmpty }: ListProps) {
    if (isEmpty) {
        return <div className="text-center italic text-slate-500 py-4 font-bold">{emptyMessage}</div>;
    }

    return (
        <div className={`space-y-1 ${maxHeight} overflow-y-auto`}>
            {children}
        </div>
    );
}

interface ListItemProps {
    children: ReactNode;
    onClick?: () => void;
    isSelected?: boolean;
    className?: string;
}

export function ListItem({ children, onClick, isSelected, className = '' }: ListItemProps) {
    return (
        <div
            onClick={onClick}
            className={`${ui.listItem} ${isSelected ? ui.listItemSelected : ui.listItemDefault} ${className}`}
        >
            {children}
        </div>
    );
}
