import { AIDifficulty } from '@/network/client/messageTypes';

export const AI_DIFFICULTY_OPTIONS = [
    {
        value: AIDifficulty.DRENGR,
        name: 'Drengr',
        title: 'Young Raider',
        description: 'Aggressive, direct, and easy to read.',
    },
    {
        value: AIDifficulty.HERSIR,
        name: 'Hersir',
        title: 'War Leader',
        description: 'Balanced pressure with a solid army mix.',
    },
    {
        value: AIDifficulty.JARL,
        name: 'Jarl',
        title: 'Fjord Lord',
        description: 'Adapts its army and punishes weak openings.',
    },
] as const;
