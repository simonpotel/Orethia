import type { ClientOptions } from '@/store/stateTypes';
import { initialGameState } from '@/store/stateTypes';

const STORAGE_KEY = 'orethia_user_preferences';

export class PreferencesService {
    public static save(options: ClientOptions): void {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(options));
        } catch (e) {
            console.error('Failed to save preferences to localStorage', e);
        }
    }

    public static load(): ClientOptions {
        try {
            const saved = localStorage.getItem(STORAGE_KEY);
            if (saved) {
                const parsed = JSON.parse(saved);
                // Merge with initial state to ensure new options are present
                return {
                    ...initialGameState.options,
                    ...parsed
                };
            }
        } catch (e) {
            console.error('Failed to load preferences from localStorage', e);
        }
        return initialGameState.options;
    }
}
