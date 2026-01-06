import { useEffect } from 'react';
import type { EntityState } from '@/network/client/messageTypes';
import { game } from '@/store/gameStore';

// hook pour gérer les raccourcis clavier de l'éditeur
export function useEditorKeyboard(selectedEntity: EntityState | null) {
    useEffect(() => {
        const handle = (ev: KeyboardEvent) => {
            // on ignore les touches si on tape dans un champ de texte
            if (['INPUT', 'TEXTAREA'].includes((ev.target as HTMLElement).tagName)) return;

            if (!selectedEntity) {
                // seul escape est actif sans sélection
                if (ev.key === 'Escape') game.updateState(s => { s.editor.selectedEntityId = null; });
                return;
            }

            const e = selectedEntity;
            const id = e.id;

            // suppression
            if (ev.key === 'Delete' || ev.key === 'Backspace') {
                game.deleteEntity(id);
                return;
            }

            // duplication (ctrl+c ou cmd+c)
            if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 'c') {
                ev.preventDefault();
                game.duplicateEntity(id);
                return;
            }

            // calcul des pas de déplacement et rotation (plus rapide avec shift)
            const moveStep = ev.shiftKey ? 2 : 0.5;
            const rotStep = ev.shiftKey ? 0.5 : 0.2;

            // mouvement vertical
            // ctrl+s pour descendre
            if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 's') {
                ev.preventDefault();
                game.updateEntity(id, { y: e.y - moveStep, destY: e.y - moveStep, velX: 0, velY: 0, velZ: 0 });
                return;
            }
            // space ou ctrl+z pour monter
            if (ev.key === ' ' || ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 'z')) {
                ev.preventDefault();
                game.updateEntity(id, { y: e.y + moveStep, destY: e.y + moveStep, velX: 0, velY: 0, velZ: 0 });
                return;
            }

            switch (ev.key.toLowerCase()) {
                // zqsd pour le déplacement horizontal
                case 'z': game.updateEntity(id, { z: e.z - moveStep, destZ: e.z - moveStep, velX: 0, velY: 0, velZ: 0 }); break;
                case 's': game.updateEntity(id, { z: e.z + moveStep, destZ: e.z + moveStep, velX: 0, velY: 0, velZ: 0 }); break;
                case 'q': game.updateEntity(id, { x: e.x - moveStep, destX: e.x - moveStep, velX: 0, velY: 0, velZ: 0 }); break;
                case 'd': game.updateEntity(id, { x: e.x + moveStep, destX: e.x + moveStep, velX: 0, velY: 0, velZ: 0 }); break;
                // a/e pour rotation y
                case 'a': game.updateEntity(id, { rotY: e.rotY - rotStep }); break;
                case 'e': game.updateEntity(id, { rotY: e.rotY + rotStep }); break;
                // w/x pour rotation x
                case 'w': game.updateEntity(id, { rotX: (e.rotX || 0) - rotStep }); break;
                case 'x': game.updateEntity(id, { rotX: (e.rotX || 0) + rotStep }); break;
                // escape pour annuler la sélection
                case 'escape': game.updateState(s => { s.editor.selectedEntityId = null; }); break;
            }

            // +/- pour l'échelle
            if (ev.key === '+' || ev.key === '=') {
                game.updateEntity(id, { scale: e.scale + 0.1 });
            }
            if (ev.key === '-') {
                game.updateEntity(id, { scale: e.scale - 0.1 });
            }
        };

        window.addEventListener('keydown', handle);
        return () => window.removeEventListener('keydown', handle);
    }, [selectedEntity]);
}
