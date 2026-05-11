import { useEffect, useRef } from 'react';
import { game } from '@/store/gameStore';

// hook RTS : groupes ctrl+1..9, sélection 1..9, double-tap = centrer caméra (event DOM), S=stop, Ctrl+A=tout sélectionner
export function useRTSControls() {
    const lastGroupTap = useRef<Record<number, number>>({});

    useEffect(() => {
        const handle = (ev: KeyboardEvent) => {
            if (['INPUT', 'TEXTAREA'].includes((ev.target as HTMLElement)?.tagName)) return;

            if (ev.key === 'Escape') {
                game.clearTroopSelection();
                return;
            }

            // S sans modificateur → stop troupes sélectionnées
            if (ev.key.toLowerCase() === 's' && !ev.ctrlKey && !ev.metaKey && !ev.altKey) {
                if (game.state.selectedTroopIds.size > 0) {
                    ev.preventDefault();
                    game.stopSelectedTroops();
                }
                return;
            }

            // Ctrl+A → sélectionner toutes les troupes du joueur courant
            if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 'a') {
                ev.preventDefault();
                const selfId = game.state.multiplayer.selfPlayerId;
                if (selfId === null) return;
                const myCampIds = new Set<number>();
                game.state.camps.forEach((camp, campId) => {
                    if (camp.ownerId === selfId) myCampIds.add(campId);
                });
                const myTroops = Array.from(game.state.troops.values())
                    .filter(t => myCampIds.has(t.campId) || t.campId === -1)
                    .map(t => t.id);
                if (myTroops.length > 0) game.selectTroops(myTroops);
                return;
            }

            const digit = parseInt(ev.key);
            if (digit >= 1 && digit <= 9) {
                // Ctrl+chiffre → assigner groupe
                if (ev.ctrlKey || ev.metaKey) {
                    ev.preventDefault();
                    game.setTroopGroup(digit);
                    return;
                }

                // double-tap → centrer caméra + sélectionner
                const now = Date.now();
                const last = lastGroupTap.current[digit] ?? 0;
                const isDoubleTap = now - last < 400;
                lastGroupTap.current[digit] = now;

                game.selectTroopGroup(digit);

                if (isDoubleTap) {
                    const ids = game.state.troopGroups[digit];
                    if (ids && ids.length > 0) {
                        let sumX = 0, sumZ = 0, count = 0;
                        for (const id of ids) {
                            const e = game.state.entities.get(id);
                            if (e) { sumX += e.x; sumZ += e.z; count++; }
                        }
                        if (count > 0) {
                            // émet un event DOM intercepté par DesktopScene pour centrer la caméra
                            window.dispatchEvent(new CustomEvent('rts-camera-center', {
                                detail: { x: sumX / count, z: sumZ / count }
                            }));
                        }
                    }
                }
                return;
            }
        };

        window.addEventListener('keydown', handle);
        return () => window.removeEventListener('keydown', handle);
    }, []);
}
