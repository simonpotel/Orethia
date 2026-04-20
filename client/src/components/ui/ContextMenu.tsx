import { useEffect } from 'react';
import { ui } from './theme';

interface ContextMenuProps {
    x: number;
    y: number;
    items: { label: string; onClick: () => void; danger?: boolean }[];
    onClose: () => void;
}

export function ContextMenu({ x, y, items, onClose }: ContextMenuProps) {
    useEffect(() => {
        const handleClick = () => onClose();
        window.addEventListener('click', handleClick);
        return () => window.removeEventListener('click', handleClick);
    }, [onClose]);

    return (
        <div
            className={`fixed ${ui.window} z-50 py-1 text-xs min-w-[140px]`}
            style={{ left: x, top: y }}
        >
            {items.map((item, i) => (
                <button
                    key={i}
                    onClick={item.onClick}
                    className={`w-full text-left px-3 py-1.5 text-xs uppercase tracking-wider transition-colors cursor-pointer bg-transparent border-none ${
                        item.danger
                            ? 'text-[#ff9b9b] hover:bg-[#3a1a1a] hover:text-[#ff6b6b]'
                            : 'text-[#f4eef5] hover:bg-[#314245] hover:text-[#F5D76E]'
                    }`}
                >
                    {item.label}
                </button>
            ))}
        </div>
    );
}
