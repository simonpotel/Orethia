import { useSyncExternalStore } from 'react';
import { campBoundsStore, type CampBounds } from '@/store/campBoundsStore';

export function useCampBounds(): CampBounds[] {
    return useSyncExternalStore(
        campBoundsStore.subscribe,
        campBoundsStore.getSnapshot
    );
}
