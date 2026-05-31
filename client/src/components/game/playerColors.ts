import type { LobbyPlayerInfo } from '@/network/client/messageTypes';

export const NEUTRAL_PLAYER_COLOR = '#94a3b8';

const PLAYER_COLORS = [
    '#ff1744',
    '#00e5ff',
    '#ffea00',
    '#ff00e5',
    '#76ff03',
    '#ff9100',
    '#7c4dff',
    '#ffffff',
    '#ff2d95',
    '#00ff9d',
];

const assignedPlayerColors = new Map<number, string>();
let shuffledColors: string[] = [];

function refillShuffledColors() {
    shuffledColors = [...PLAYER_COLORS];
    for (let i = shuffledColors.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [shuffledColors[i], shuffledColors[j]] = [shuffledColors[j], shuffledColors[i]];
    }
}

export function getPlayerColor(playerId: number, players?: LobbyPlayerInfo[]) {
    if (playerId <= 0) return NEUTRAL_PLAYER_COLOR;

    if (players?.length) {
        const activeIds = new Set(players.map((player) => player.id));
        for (const id of assignedPlayerColors.keys()) {
            if (!activeIds.has(id)) assignedPlayerColors.delete(id);
        }
    }

    const assigned = assignedPlayerColors.get(playerId);
    if (assigned) return assigned;

    if (shuffledColors.length === 0) refillShuffledColors();
    const nextColor = shuffledColors.shift() ?? PLAYER_COLORS[assignedPlayerColors.size % PLAYER_COLORS.length];
    assignedPlayerColors.set(playerId, nextColor);
    return nextColor;
}
