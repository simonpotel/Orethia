// hook d'authentification - expose l'état du authStore en React
import { useState, useEffect } from 'react';
import { authStore, type AuthState } from '@/store/authStore';

export function useAuth() {
    const [state, setState] = useState<AuthState>(() => authStore.getState());

    useEffect(() => {
        // s'abonner aux changements du store
        const unsub = authStore.subscribe(setState);
        // valider le token existant au montage
        authStore.init();
        return unsub;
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
    };
}
