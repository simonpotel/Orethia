import { useState, useRef } from 'react';
import type { ReactNode, MouseEvent } from 'react';
import { ui } from './theme';

interface PanelProps {
    title: string;
    children: ReactNode;
    initialPosition?: { top: number; left: number };
    onClose?: () => void;
    width?: string;
    height?: string;
}

export function Panel({
    title,
    children,
    initialPosition = { top: 50, left: 20 },
    onClose,
    width = 'w-80',
    height = 'h-auto'
}: PanelProps) {
    const [position, setPosition] = useState(initialPosition);
    const dragOffset = useRef({ x: 0, y: 0 });

    const handleMouseDown = (e: MouseEvent) => {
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
            window.removeEventListener('mousemove', handleMouseMove);
            window.removeEventListener('mouseup', handleMouseUp);
        };

        window.addEventListener('mousemove', handleMouseMove);
        window.addEventListener('mouseup', handleMouseUp);
    };

    return (
        <div
            className={`fixed flex flex-col ${ui.panel} z-50 text-xs font-mono text-white overflow-hidden shadow-lg ${width} ${height}`}
            style={{ top: position.top, left: position.left }}
        >
            {/* Title bar - draggable */}
            <div
                className={`flex items-center justify-between ${ui.panelHeader} text-white px-3 py-2 cursor-move select-none`}
                onMouseDown={handleMouseDown}
            >
                <span className={ui.title}>{title}</span>
                {onClose && (
                    <button
                        onClick={onClose}
                        className="text-[#64748b] hover:text-white px-2 transition-colors font-bold text-lg"
                    >
                        ✕
                    </button>
                )}
            </div>

            {/* Scrollable content */}
            <div className="flex-1 overflow-auto p-3">
                {children}
            </div>
        </div>
    );
}
