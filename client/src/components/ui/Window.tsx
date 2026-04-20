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
        <div className={`relative ${width} ${ui.window} flex flex-col overflow-hidden animate-in zoom-in-95 duration-300`}>
            <div className="flex items-center justify-between px-6 py-4 bg-[#1a2325] border-b border-[#314245]">
                <h2 className={ui.title}>
                    {title}
                </h2>

                {onClose && (
                    <button
                        onClick={onClose}
                        className="text-[#8b9ba0] hover:text-[#F5D76E] transition-all hover:rotate-90 duration-300 font-bold text-xl bg-transparent border-none cursor-pointer p-1"
                    >
                        ✕
                    </button>
                )}
            </div>

            <div className="p-8">
                {children}
            </div>
        </div>
    );
}
