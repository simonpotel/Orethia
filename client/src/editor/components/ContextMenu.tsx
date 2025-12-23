import { useEffect } from 'react';

interface ContextMenuProps {
    x: number;
    y: number;
    onRename: () => void;
    onDelete: () => void;
    onClose: () => void;
}

// petit menu flottant quand on fait un clic droit sur un objet
export function ContextMenu({ x, y, onRename, onDelete, onClose }: ContextMenuProps) {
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
            <button onClick={onRename} className="w-full px-4 py-1.5 text-left hover:bg-white/10 text-gray-400 hover:text-white">Rename</button>
            <button onClick={onDelete} className="w-full px-4 py-1.5 text-left hover:bg-red-500/20 text-red-400 hover:text-red-300">Delete</button>
        </div>
    );
}
