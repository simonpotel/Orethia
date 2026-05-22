// hook d'authentification - expose l'état du authStore en React
import { useEffect, useSyncExternalStore } from 'react';
import { authStore } from '@/store/authStore';

let initCalled = false;

export function useAuth() {
    const state = useSyncExternalStore(authStore.subscribe, authStore.getState);

    useEffect(() => {
        if (!initCalled) {
            initCalled = true;
            authStore.init();
        }
    }, []);

    return {
        user: state.user,
        accessToken: state.accessToken,
        gameServer: state.gameServer,
        isAuthenticated: state.isAuthenticated,
        isLoading: state.isLoading,
        error: state.error,
        login: authStore.login,
        register: authStore.register,
        logout: authStore.logout,
        clearError: authStore.clearError,
        getValidAccessToken: authStore.getValidAccessToken,
        refreshUser: authStore.refreshUser,
        updateAvatar: authStore.updateAvatar,
        purchaseAvatar: authStore.purchaseAvatar,
    };
}
