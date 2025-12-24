import { useSyncExternalStore } from 'react';
import { renderDebugStore, type RenderStats } from '@/store/renderDebugStore';

// hook pour accéder aux stats de rendu avec réactivité
export function useRenderStats(): RenderStats {
    return useSyncExternalStore(
        renderDebugStore.subscribe,
        renderDebugStore.getSnapshot
    );
}
