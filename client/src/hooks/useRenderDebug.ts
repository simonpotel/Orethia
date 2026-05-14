import { useSyncExternalStore } from 'react';
import { renderDebugStore, type RenderStats } from '@/store/renderDebugStore';

// hook pour accéder aux stats de rendu avec réactivité
export function useRenderStats(): RenderStats {
    return useSyncExternalStore(
        renderDebugStore.subscribe,
        renderDebugStore.getSnapshot
    );
}

export function useHiddenModels(): Set<string> {
    return useSyncExternalStore(
        renderDebugStore.subscribe,
        renderDebugStore.getHiddenModels
    );
}

export function useShowHitboxes(): boolean {
    return useSyncExternalStore(
        renderDebugStore.subscribe,
        renderDebugStore.getShowHitboxes
    );
}

// actions pour modifier la visibilité
export function useRenderActions() {
    return {
        toggleModelVisibility: (path: string) => renderDebugStore.toggleModelVisibility(path),
        toggleAll: (visible: boolean) => renderDebugStore.toggleAll(visible),
        toggleHitboxes: () => renderDebugStore.toggleHitboxes()
    };
}
