import type { ReactNode } from 'react';
import { ui } from './theme';

interface SectionProps {
    title: string;
    children: ReactNode;
}

export function Section({ title, children }: SectionProps) {
    return (
        <div>
            <div className={`${ui.label} mb-2 border-b border-[#314245] pb-1`}>{title}</div>
            {children}
        </div>
    );
}
