import type { LobbyInfo } from '../network/client/message';

export const AppStatus = {
    DISCONNECTED: 0x0,
    CONNECTED: 0x1,
    WAITING_JOINT: 0x2,
    IN_LOBBY: 0x3
} as const;

export type AppStatus = typeof AppStatus[keyof typeof AppStatus];

export interface MultiplayerState {
    lobbyId: number | null;
    lobbies: LobbyInfo[];
}

export interface GameState {
    status: AppStatus;
    multiplayer: MultiplayerState;
}

export const initialGameState: GameState = {
    status: AppStatus.DISCONNECTED,
    multiplayer: {
        lobbyId: null,
        lobbies: []
    }
};
