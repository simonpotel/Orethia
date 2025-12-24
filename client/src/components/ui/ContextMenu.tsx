import { useEffect } from 'react';

interface ContextMenuProps {
    x: number;
    y: number;
    items: { label: string; onClick: () => void; danger?: boolean }[];
    onClose: () => void;
}

// menu contextuel générique (clic droit)
export function ContextMenu({ x, y, items, onClose }: ContextMenuProps) {
    useEffect(() => {
        // on ferme le menu si on clique n'importe où ailleurs
        const handleClick = () => onClose();
        window.addEventListener('click', handleClick);
        return () => window.removeEventListener('click', handleClick);
    }, [onClose]);

    return (
        <div
            className="fixed bg-[#1a1a1a] border border-white/10 rounded shadow-xl z-50 py-1 text-[10px]"
            style={{ left: x, top: y }}
        >
            {items.map((item, i) => (
                <button
                    key={i}
                    onClick={item.onClick}
                    className={`w-full px-4 py-1.5 text-left hover:bg-white/10 ${item.danger
                            ? 'text-red-400 hover:text-red-300 hover:bg-red-500/20'
                            : 'text-gray-400 hover:text-white'
                        }`}
                >
                    {item.label}
                </button>
            ))}
        </div>
    );
}
