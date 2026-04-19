import { useState, useRef } from 'react';
import type { ReactNode, MouseEvent } from 'react';
import { ui } from './theme';
import { Button } from './Button';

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
            className={`fixed flex flex-col ${ui.panel} z-50 overflow-hidden ${width} ${height}`}
            style={{ top: position.top, left: position.left }}
        >
            <div
                className={`flex items-center justify-between ${ui.panelHeader} px-3 py-2.5 cursor-move select-none`}
                onMouseDown={handleMouseDown}
            >
                <span className={ui.title}>{title}</span>
                {onClose && (
                    <Button
                        onClick={onClose}
                        className="text-[#2a4a7a] hover:text-[#f4eef5] px-2 transition-colors font-extrabold text-xl leading-none bg-transparent border-none shadow-none min-w-0 h-auto"
                    >
                        ✕
                    </Button>
                )}
            </div>

            <div className="flex-1 overflow-auto p-4 text-[#f4eef5]">
                {children}
            </div>
        </div>
    );
}

