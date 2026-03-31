import { useState, useEffect } from 'react';

export interface UserProfile {
    pseudo: string;
    level: number;
    gold: number;
    mmr: number;
    rank: string;
    rankBadge: string;
    nextRankMMR: number;
    stats: {
        gamesPlayed: number;
        wins: number;
        losses: number;
        winRate: string;
    };
    recentActivity: {
        type: 'victory' | 'defeat' | 'achievement' | 'level_up';
        text: string;
        date: string;
    }[];
    achievements: { name: string, description: string, icon: string, date?: string }[];
    topPlayers: { pseudo: string, mmr: number, rank: string }[];
    friends: { pseudo: string, status: 'online' | 'offline' | 'ingame', level: number }[];
    party: { pseudo: string, isLeader: boolean }[];
}

const MOCK_USER: UserProfile = {
    pseudo: "Arthur",
    level: 12,
    gold: 1250,
    mmr: 1450,
    rank: "Chevalier d'Argent",
    rankBadge: "🥈",
    nextRankMMR: 1600,
    stats: {
        gamesPlayed: 142,
        wins: 86,
        losses: 56,
        winRate: "60.5%"
    },
    recentActivity: [
        { type: 'victory', text: "Victoire éclatante contre Lancelot", date: "Il y a 2h" },
        { type: 'achievement', text: "Succès débloqué : Maître des tactiques", date: "Aujourd'hui" },
        { type: 'level_up', text: "Passage au niveau 12", date: "Hier" },
        { type: 'defeat', text: "Défaite serrée sur les Plaines d'Emeraude", date: "Hier" },
    ],
    achievements: [
        { name: "Premier Sang", description: "Remporter votre première bataille", icon: "⚔️", date: "2026-03-15" },
        { name: "Maître des tactiques", description: "Utiliser 50 compétences spéciales", icon: "📜", date: "2026-03-30" },
        { name: "Seigneur de Guerre", description: "Atteindre le rang Argent", icon: "👑" },
    ],
    topPlayers: [
        { pseudo: "Lancelot", mmr: 2100, rank: "Légende" },
        { pseudo: "Gauvain", mmr: 1950, rank: "Maître" },
        { pseudo: "Perceval", mmr: 1800, rank: "Diamant" },
        { pseudo: "Arthur", mmr: 1450, rank: "Argent" },
        { pseudo: "Bohort", mmr: 1200, rank: "Bronze" },
    ],
    friends: [
        { pseudo: "Merlin", status: 'online', level: 45 },
        { pseudo: "Morgane", status: 'ingame', level: 38 },
        { pseudo: "Mordred", status: 'offline', level: 15 },
        { pseudo: "Guenièvre", status: 'online', level: 10 },
    ],
    party: [
        { pseudo: "Arthur", isLeader: true },
        { pseudo: "Merlin", isLeader: false },
    ]
};

class UserStore {
    private state: UserProfile = MOCK_USER;
    private listeners: ((state: UserProfile) => void)[] = [];

    getState() {
        return this.state;
    }

    subscribe(listener: (state: UserProfile) => void) {
        this.listeners.push(listener);
        return () => {
            this.listeners = this.listeners.filter(l => l !== listener);
        };
    }

    private notify() {
        this.listeners.forEach(l => l(this.state));
    }

    // Actions mock
    addFriend(pseudo: string) {
        this.state.friends.push({ pseudo, status: 'online', level: 1 });
        this.notify();
    }
}

export const userStore = new UserStore();

export function useUserProfile() {
    const [profile, setProfile] = useState(userStore.getState());

    useEffect(() => {
        return userStore.subscribe(setProfile);
    }, []);

    return profile;
}
