import { useState, useRef } from 'react';
import type { ReactNode, MouseEvent } from 'react';

interface DebugWindowProps {
    title: string;
    children: ReactNode;
    initialPosition?: { top: number; left: number };
    onClose?: () => void;
    width?: string;
    height?: string;
}

// fenêtre draggable pour les panneaux de debug
export function DebugWindow({
    title,
    children,
    initialPosition = { top: 50, left: 20 },
    onClose,
    width = 'w-80',
    height = 'h-auto'
}: DebugWindowProps) {
    const [position, setPosition] = useState(initialPosition);
    const [isDragging, setIsDragging] = useState(false);
    const dragOffset = useRef({ x: 0, y: 0 });

    const handleMouseDown = (e: MouseEvent) => {
        setIsDragging(true);
        dragOffset.current = {
            x: e.clientX - position.left,
            y: e.clientY - position.top
        };

        const handleMouseMove = (e: globalThis.MouseEvent) => {
            setPosition({
                left: e.clientX - dragOffset.current.x,
                top: e.clientY - dragOffset.current.y
            });
        };

        const handleMouseUp = () => {
            setIsDragging(false);
            window.removeEventListener('mousemove', handleMouseMove);
            window.removeEventListener('mouseup', handleMouseUp);
        };

        window.addEventListener('mousemove', handleMouseMove);
        window.addEventListener('mouseup', handleMouseUp);
    };

    return (
        <div
            className={`fixed flex flex-col bg-zinc-900 border border-zinc-700 z-50 text-xs font-mono text-white overflow-hidden shadow-xl ${width} ${height}`}
            style={{ top: position.top, left: position.left }}
        >
            {/* barre de titre draggable */}
            <div
                className="flex items-center justify-between bg-zinc-800 text-white px-3 py-2 cursor-move select-none border-b border-zinc-700"
                onMouseDown={handleMouseDown}
            >
                <span className="font-bold uppercase tracking-wider text-[10px] text-zinc-300">{title}</span>
                {onClose && (
                    <button
                        onClick={onClose}
                        className="text-zinc-500 hover:text-white px-2 transition-colors"
                    >
                        ✕
                    </button>
                )}
            </div>

            {/* contenu scrollable */}
            <div className="flex-1 overflow-auto p-2">
                {children}
            </div>
        </div>
    );
}
