import { useEffect } from 'react';
import type { EntityState } from '@/network/client/messageTypes';

interface ControlsProps {
    selectedEntity: EntityState | null;
    updateEntity: (id: number, changes: Partial<EntityState>) => void;
    deleteEntity: (id: number) => void;
    selectEntity: (id: number | null) => void;
}

// hook pour gérer les raccourcis clavier de l'éditeur
export function useKeyboardControls({ selectedEntity: e, updateEntity: up, selectEntity: sel }: ControlsProps) {
    useEffect(() => {
        const handle = (ev: KeyboardEvent) => {
            // on ignore les touches si on tape dans un champ de texte
            if (['INPUT', 'TEXTAREA'].includes((ev.target as HTMLElement).tagName) || !e) return;

            // calcul des pas de déplacement et rotation (plus rapide avec shift)
            const s = ev.shiftKey ? 2 : 0.5, r = ev.shiftKey ? 0.5 : 0.2, id = e.id;
            const k = (key: string, v: Partial<EntityState>) => ev.key.toLowerCase() === key && up(id, v);

            // zqsd pour le déplacement horizontal
            k('z', { z: e.z - s }); k('s', { z: e.z + s });
            k('q', { x: e.x - s }); k('d', { x: e.x + s });

            // a/e pour rotation y, w/x pour rotation x
            k('a', { rotY: e.rotY - r }); k('e', { rotY: e.rotY + r });
            k('w', { rotX: (e.rotX || 0) - r }); k('x', { rotX: (e.rotX || 0) + r });

            // +/- pour l'échelle, escape pour annuler la sélection
            if (ev.key === '+' || ev.key === '=') up(id, { scale: e.scale + 0.1 });
            if (ev.key === '-') up(id, { scale: Math.max(0.1, e.scale - 0.1) });
            if (ev.key === 'Escape') sel(null);
        };
        window.addEventListener('keydown', handle);
        return () => window.removeEventListener('keydown', handle);
    }, [e, up, sel]);
}
