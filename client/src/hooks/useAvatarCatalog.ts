import { useEffect, useState } from 'react';
import { LOCAL_PROFILE_AVATAR_CATALOG, type ProfileAvatarOption } from '@/constants/avatars';
import { authService } from '@/services/authService';

let cachedCatalog: ProfileAvatarOption[] | null = null;
let pendingCatalog: Promise<ProfileAvatarOption[]> | null = null;

async function loadAvatarCatalog(): Promise<ProfileAvatarOption[]> {
    if (cachedCatalog) return cachedCatalog;
    if (!pendingCatalog) {
        pendingCatalog = authService.avatarCatalog().then((catalog) => {
            cachedCatalog = catalog.length ? catalog : LOCAL_PROFILE_AVATAR_CATALOG;
            pendingCatalog = null;
            return cachedCatalog;
        }).catch((err) => {
            pendingCatalog = null;
            throw err;
        });
    }
    return pendingCatalog;
}

export function useAvatarCatalog() {
    const [avatars, setAvatars] = useState<ProfileAvatarOption[]>(cachedCatalog ?? LOCAL_PROFILE_AVATAR_CATALOG);
    const [isLoading, setIsLoading] = useState(!cachedCatalog);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        let alive = true;
        setIsLoading(!cachedCatalog);
        loadAvatarCatalog()
            .then((catalog) => {
                if (!alive) return;
                setAvatars(catalog);
                setError(null);
            })
            .catch((err) => {
                if (!alive) return;
                setAvatars(LOCAL_PROFILE_AVATAR_CATALOG);
                setError((err as Error).message);
            })
            .finally(() => {
                if (alive) setIsLoading(false);
            });

        return () => {
            alive = false;
        };
    }, []);

    return { avatars, isLoading, error };
}
