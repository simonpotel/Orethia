import { useEffect } from 'react';
import { Button } from '@/components/ui/Button';
import { ui } from './theme';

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
            className={`fixed ${ui.window} z-50 py-1 text-xs`}
            style={{ left: x, top: y }}
        >
            {items.map((item, i) => (
                <Button
                    key={i}
                    onClick={item.onClick}
                    variant={item.danger ? 'danger' : 'secondary'}
                    className="w-full justify-start border-0 border-b-0 px-3 py-1.5 h-auto text-xs normal-case font-normal"
                >
                    {item.label}
                </Button>
            ))}
        </div>
    );
}
