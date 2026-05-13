import { useEffect } from 'react';
import { useSyncExternalStore } from 'react';
import { game } from '@/store/gameStore';
import { networkDebugStore, type LoggedMessage } from '@/store/networkDebugStore';

// hook pour activer la capture des messages réseau
// doit être appelé dans un composant toujours monté (ex: Debug)
export function useNetworkCapture(enabled: boolean) {
    useEffect(() => {
        if (!enabled) return;

        // active le mode debug sur le worker
        game.worker.postMessage({ type: 'ENABLE_DEBUG', enabled: true });

        // configure le callback de debug sur le client
        game.onDebugMessage = (buffer: ArrayBuffer, isSent: boolean) => {
            // on capture tous les messages (in et out)
            networkDebugStore.addFromBuffer(buffer, isSent);
        };

        // cleanup: désactive la capture et le debug mode
        return () => {
            game.worker.postMessage({ type: 'ENABLE_DEBUG', enabled: false });
            game.onDebugMessage = null;
        };
    }, [enabled]);
}

// hook pour accéder aux messages capturés avec réactivité
export function useNetworkMessages(): LoggedMessage[] {
    return useSyncExternalStore(
        networkDebugStore.subscribe,
        networkDebugStore.getSnapshot
    );
}
