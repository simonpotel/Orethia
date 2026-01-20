import type { ReactNode } from 'react';
import { ui } from './theme';

interface WindowProps {
    title: string;
    children: ReactNode;
    onClose?: () => void;
    width?: string;
}

export function Window({ title, children, onClose, width = "w-full max-w-md" }: WindowProps) {
    return (
        <div className={`relative ${width} ${ui.window}`}>
            {/* Title bar */}
            <div className={`flex items-center justify-between px-3 py-2 ${ui.panelHeader}`}>
                <h2 className={`${ui.title} text-sm`}>
                    {title}
                </h2>

                {onClose && (
                    <button onClick={onClose} className="text-[#64748b] hover:text-white transition-colors font-bold text-lg leading-none">
                        &times;
                    </button>
                )}
            </div>

            {/* Content */}
            <div className="p-3 text-slate-400">
                {children}
            </div>
        </div>
    );
}
