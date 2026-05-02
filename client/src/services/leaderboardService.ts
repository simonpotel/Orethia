import { authStore, getDevLeaderboard } from '@/store/authStore';

export interface LeaderboardEntry {
    rank: number;
    id: number;
    pseudo: string;
    avatar: string | null;
    elo: number;
    wins: number;
    losses: number;
    playtime: number;
}

const AUTH_URL = import.meta.env.VITE_AUTH_SERVER_HOST || 'http://localhost:3043';
const IS_DEV = import.meta.env.ENV === 'dev';

export async function fetchLeaderboard(mode: 'ranked' | 'unranked'): Promise<LeaderboardEntry[]> {
    if (IS_DEV) {
        return getDevLeaderboard(mode, authStore.getState().user);
    }

    const token = typeof authStore.getState === 'function' ? authStore.getState().accessToken : null;
    if (!token) throw new Error('No access token available');

    const response = await fetch(`${AUTH_URL}/leaderboard?mode=${mode}`, {
        headers: {
            'Authorization': `Bearer ${token}`
        }
    });

    if (!response.ok) {
        throw new Error('Failed to fetch leaderboard');
    }

    return response.json();
}
