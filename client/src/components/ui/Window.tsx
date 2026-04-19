import type { ReactNode } from 'react';
import { ui } from './theme';
import { Button } from './Button';

interface WindowProps {
    title: string;
    children: ReactNode;
    onClose?: () => void;
    width?: string;
}
export function Window({ title, children, onClose, width = "w-full max-w-md" }: WindowProps) {
    return (
        <div className={`relative ${width} ${ui.panel} flex flex-col shadow-2xl overflow-hidden animate-in zoom-in-95 duration-300`}>
            <div className="flex items-center justify-between px-6 py-4 bg-[#0a0a0c] border-b border-[#1a1a1f]">
                <h2 className={ui.title}>
                    {title}
                </h2>

                {onClose && (
                    <Button 
                        onClick={onClose} 
                        className="text-[#4a4a5a] hover:text-[#e89a42] transition-all hover:rotate-90 duration-300 font-bold text-xl bg-transparent border-none shadow-none min-w-0 h-auto"
                    >
                        ✕
                    </Button>
                )}
            </div>

            <div className="p-8">
                {children}
            </div>
        </div>
    );
}
