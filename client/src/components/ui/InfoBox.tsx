import type { ReactNode } from 'react';
import { ui } from './theme';

interface InfoBoxProps {
    children: ReactNode;
    className?: string;
}

export function InfoBox({ children, className = '' }: InfoBoxProps) {
    return (
        <div className={`${ui.card} p-2 space-y-1 ${className}`}>
            {children}
        </div>
    );
}
