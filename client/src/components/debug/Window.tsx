import { useState, useEffect, useRef } from 'react';
import type { ReactNode } from 'react';

interface WindowProps {
    title: string;
    children: ReactNode;
    initialPosition?: { top: number; left: number };
    onClose?: () => void;
    width?: string;
    height?: string;
    variant?: 'pink' | 'green';
}

export function Window({ title, children, initialPosition = { top: 20, left: 20 }, onClose, width = 'w-64', height = 'h-auto', variant = 'pink' }: WindowProps) {
    const [position, setPosition] = useState(initialPosition);
    const [isDragging, setIsDragging] = useState(false);
    const dragOffset = useRef({ x: 0, y: 0 });

    // Determine colors based on variant
    const mainColor = variant === 'green' ? '#70c283' : '#c74174';
    // Darker/Lighter shades for interaction could be derived or hardcoded. 
    // For simplicity and matching the request, we'll use the main color.
    // We can use inline styles for dynamic colors to ensure "clean" implementation without massive class lists.

    const handleMouseDown = (e: React.MouseEvent) => {
        setIsDragging(true);
        dragOffset.current = {
            x: e.clientX - position.left,
            y: e.clientY - position.top
        };
    };

    useEffect(() => {
        const handleMouseMove = (e: MouseEvent) => {
            if (isDragging) {
                setPosition({
                    left: e.clientX - dragOffset.current.x,
                    top: e.clientY - dragOffset.current.y
                });
            }
        };

        const handleMouseUp = () => {
            setIsDragging(false);
        };

        if (isDragging) {
            window.addEventListener('mousemove', handleMouseMove);
            window.addEventListener('mouseup', handleMouseUp);
        }

        return () => {
            window.removeEventListener('mousemove', handleMouseMove);
            window.removeEventListener('mouseup', handleMouseUp);
        };
    }, [isDragging]);

    return (
        <div
            className={`fixed flex flex-col border bg-zinc-950 z-50 text-xs font-mono text-white overflow-hidden shadow-[0_0_15px_rgba(0,0,0,0.5)] ${width} ${height}`}
            style={{
                top: position.top,
                left: position.left,
                borderColor: mainColor,
                boxShadow: `0 0 15px ${mainColor}1a`
            }}
        >
            <div
                className="flex items-center justify-between text-white px-2 py-1 cursor-move select-none border-b"
                style={{
                    backgroundColor: mainColor,
                    borderColor: mainColor
                }}
                onMouseDown={handleMouseDown}
            >
                <div className="flex items-center gap-2">
                    <span className="font-bold uppercase tracking-wider text-[10px]">{title}</span>
                </div>
                {onClose && (
                    <button
                        onClick={onClose}
                        className="text-white/70 hover:text-white px-1.5 transition-colors rounded-sm"
                        style={{ backgroundColor: 'transparent' }}
                        onMouseEnter={(e) => e.currentTarget.style.backgroundColor = `${mainColor}40`}
                        onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                    >
                        ✕
                    </button>
                )}
            </div>

            <div
                className="flex-1 overflow-auto p-2 scrollbar-thin scrollbar-track-transparent"
                style={{
                    scrollbarColor: `${mainColor} transparent`
                } as React.CSSProperties}
            >
                {children}
            </div>
        </div>
    );
}
