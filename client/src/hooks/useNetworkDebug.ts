import { useEffect } from 'react';
import { useSyncExternalStore } from 'react';
import { game } from '@/store/gameStore';
import { networkDebugStore, type LoggedMessage } from '@/store/networkDebugStore';

// hook pour activer la capture des messages réseau
// doit être appelé dans un composant toujours monté (ex: Debug)
export function useNetworkCapture() {
    useEffect(() => {
        // configure le callback de debug sur le client
        game.client.onMessageDebug = (buffer: ArrayBuffer) => {
            networkDebugStore.addFromBuffer(buffer);
        };

        // cleanup: désactive la capture
        return () => {
            game.client.onMessageDebug = undefined;
        };
    }, []);
}

// hook pour accéder aux messages capturés avec réactivité
export function useNetworkMessages(): LoggedMessage[] {
    return useSyncExternalStore(
        networkDebugStore.subscribe,
        networkDebugStore.getSnapshot
    );
}
