import { Client } from '../network/client/client';
import { MessageType } from '../network/client/message';
import type { LobbyInfo } from '../network/client/message';
import { initialGameState, AppStatus } from './state';
import type { GameState } from './state';

export class Game {
    public client: Client;
    public state: GameState;
    private listeners: ((state: GameState) => void)[] = [];

    constructor() {
        this.client = new Client(); // client instance (network)
        this.state = JSON.parse(JSON.stringify(initialGameState)); // game state (react)
        this.setupNetworkHandlers(); // setup network handlers
    }

    private setupNetworkHandlers() {
        this.client.onConnect = () => {
            this.updateState(s => { s.status = AppStatus.CONNECTED; }); // update game state
        };

        this.client.onDisconnect = () => {
            this.updateState(s => {
                s.status = AppStatus.DISCONNECTED; // update game state
                s.multiplayer.lobbyId = null;
                s.multiplayer.lobbies = [];
            });
        };

        this.client.dispatcher.registerHandler(MessageType.S2C_LOBBY_LIST, (data) => {
            if (!data) return;
            const view = new DataView(data);
            const count = view.getInt32(0, true);
            const newLobbies: LobbyInfo[] = [];

            let offset = 4;
            for (let i = 0; i < count; i++) {
                newLobbies.push({
                    id: view.getInt32(offset, true),
                    playerCount: view.getInt32(offset + 4, true),
                    maxPlayers: view.getInt32(offset + 8, true)
                });
                offset += 12;
            }

            this.updateState(s => { s.multiplayer.lobbies = newLobbies; }); // on update le state
        });

        this.client.dispatcher.registerHandler(MessageType.S2C_LOBBY_JOINED, (data) => {
            if (!data) return;
            const view = new DataView(data);
            const lobbyId = view.getInt32(0, true);
            const success = view.getUint8(4) !== 0;

            if (success) {
                this.updateState(s => {
                    s.status = AppStatus.IN_LOBBY;
                    s.multiplayer.lobbyId = lobbyId;
                });
            } else {
                this.updateState(s => { s.status = AppStatus.CONNECTED; });
                alert('Failed to join lobby');
            }
        });
    }

    public connect(host: string, port: number) {
        this.client.connect(host, port);
    }

    public disconnect() {
        this.client.disconnect();
    }

    public joinLobby(lobbyId: number) {
        this.updateState(s => { s.status = AppStatus.WAITING_JOINT; });

        const buffer = new ArrayBuffer(4);
        new DataView(buffer).setInt32(0, lobbyId, true);
        this.client.send(MessageType.JOIN_LOBBY, buffer);
    }

    private updateState(updater: (state: GameState) => void) {
        const newState = JSON.parse(JSON.stringify(this.state));
        updater(newState);
        this.state = newState;
        this.notifyListeners();
    }

    public subscribe(listener: (state: GameState) => void) {
        this.listeners.push(listener);
        listener(this.state);
        return () => {
            this.listeners = this.listeners.filter(l => l !== listener);
        };
    }

    private notifyListeners() {
        this.listeners.forEach(l => l(this.state));
    }
}

export const game = new Game();
