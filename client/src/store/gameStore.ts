import { Client } from '@/network/client/client';
import { MessageType } from '@/network/client/messageTypes';
import {
    parseEntityCreate,
    parseEntityDelete,
    parseEntityUpdate,
    parseEntityPosition,
    parseEntityRotation,
    parseEntityScale,
    parseEntityAnim,
    parseEntityMove,
    parseLobbyJoinedAligned,
    parseLobbyList
} from '@/network/client/messageParser';
import { initialGameState, AppStatus } from '@/store/stateTypes';
import type { GameState } from '@/store/stateTypes';

// classe centrale pour la connexion serveur et synchronisation des états
export class Game {
    public client: Client;
    public state: GameState;
    private listeners: ((state: GameState) => void)[] = [];
    private notificationsSuspended = false;

    constructor() {
        this.client = new Client();
        this.state = { ...initialGameState, entities: new Map() };
        this.setupNetworkHandlers();
    }

    private setupNetworkHandlers() {
        this.client.onConnect = () => {
            this.updateState(s => { s.status = AppStatus.CONNECTED; });
        };

        this.client.onDisconnect = () => {
            this.updateState(s => {
                s.status = AppStatus.DISCONNECTED;
                s.multiplayer.lobbyId = null;
                s.multiplayer.lobbies = [];
                s.entities.clear();
            });
        };

        // enregistrement des handlers réseau
        const d = this.client.dispatcher;
        d.registerHandler(MessageType.S2C_LOBBY_LIST, data => this.handleLobbyList(data));
        d.registerHandler(MessageType.S2C_LOBBY_JOINED, data => this.handleLobbyJoined(data));
        d.registerHandler(MessageType.S2C_ENTITY_CREATE, data => this.handleEntityCreate(data));
        d.registerHandler(MessageType.S2C_ENTITY_UPDATE, data => this.handleEntityUpdate(data));
        d.registerHandler(MessageType.S2C_ENTITY_DELETE, data => this.handleEntityDelete(data));
        d.registerHandler(MessageType.S2C_ENTITY_POSITION, data => this.handleEntityPosition(data));
        d.registerHandler(MessageType.S2C_ENTITY_ROTATION, data => this.handleEntityRotation(data));
        d.registerHandler(MessageType.S2C_ENTITY_SCALE, data => this.handleEntityScale(data));
        d.registerHandler(MessageType.S2C_ENTITY_ANIM, data => this.handleEntityAnim(data));
        d.registerHandler(MessageType.S2C_ENTITY_MOVE, data => this.handleEntityMove(data));
    }

    // handlers réseau
    private handleLobbyList(data?: ArrayBuffer) {
        if (!data) return;
        this.updateState(s => { s.multiplayer.lobbies = parseLobbyList(data); });
    }

    private handleLobbyJoined(data?: ArrayBuffer) {
        if (!data) return;
        const packet = parseLobbyJoinedAligned(data);
        if (packet.success) {
            this.updateState(s => {
                s.status = AppStatus.IN_LOBBY;
                s.multiplayer.lobbyId = packet.lobbyId;
            });
        } else {
            alert('Failed to join lobby');
        }
    }

    private handleEntityCreate(data?: ArrayBuffer) {
        if (!data) return;
        const entity = parseEntityCreate(data);
        this.updateState(s => { s.entities.set(entity.id, entity); });
    }

    private handleEntityUpdate(data?: ArrayBuffer) {
        if (!data) return;
        const entity = parseEntityUpdate(data);
        this.updateState(s => { s.entities.set(entity.id, entity); });
    }

    private handleEntityDelete(data?: ArrayBuffer) {
        if (!data) return;
        this.updateState(s => { s.entities.delete(parseEntityDelete(data)); });
    }

    private handleEntityPosition(data?: ArrayBuffer) {
        if (!data) return;
        const { id, x, y, z } = parseEntityPosition(data);
        this.updateState(s => {
            const e = s.entities.get(id);
            if (e) s.entities.set(id, { ...e, x, y, z });
        });
    }

    private handleEntityRotation(data?: ArrayBuffer) {
        if (!data) return;
        const { id, rotX, rotY, rotZ } = parseEntityRotation(data);
        this.updateState(s => {
            const e = s.entities.get(id);
            if (e) s.entities.set(id, { ...e, rotX, rotY, rotZ });
        });
    }

    private handleEntityScale(data?: ArrayBuffer) {
        if (!data) return;
        const { id, scale } = parseEntityScale(data);
        this.updateState(s => {
            const e = s.entities.get(id);
            if (e) s.entities.set(id, { ...e, scale });
        });
    }

    private handleEntityAnim(data?: ArrayBuffer) {
        if (!data) return;
        const { id, animId } = parseEntityAnim(data);
        this.updateState(s => {
            const e = s.entities.get(id);
            if (e) s.entities.set(id, { ...e, animId });
        });
    }

    private handleEntityMove(data?: ArrayBuffer) {
        if (!data) return;
        const { id, x, y, z, destX, destY, destZ, velX, velY, velZ, moveAnimId, finalAnimId } = parseEntityMove(data);
        this.updateState(s => {
            const e = s.entities.get(id);
            if (e) {
                s.entities.set(id, {
                    ...e, x, y, z, destX, destY, destZ, velX, velY, velZ,
                    animId: moveAnimId, finalAnimId
                });
            }
        });
    }

    // rejoint un lobby
    public joinLobby(lobbyId: number) {
        this.updateState(s => { s.status = AppStatus.WAITING_JOINT; });
        const buffer = new ArrayBuffer(4);
        new DataView(buffer).setInt32(0, lobbyId, true);
        this.client.send(MessageType.JOIN_LOBBY, buffer);
    }

    // met à jour l'état immutable et notifie les listeners
    private updateState(updater: (state: GameState) => void) {
        const newState: GameState = {
            ...this.state,
            multiplayer: { ...this.state.multiplayer, lobbies: [...this.state.multiplayer.lobbies] },
            entities: new Map(this.state.entities)
        };
        updater(newState);
        this.state = newState;
        this.notifyListeners();
    }

    public subscribe(listener: (state: GameState) => void) {
        this.listeners.push(listener);
        listener(this.state);
        return () => { this.listeners = this.listeners.filter(l => l !== listener); };
    }

    private notifyListeners() {
        if (this.notificationsSuspended) return;
        this.listeners.forEach(l => l(this.state));
    }

    public suspendNotifications() { this.notificationsSuspended = true; }
    public resumeNotifications() { this.notificationsSuspended = false; this.notifyListeners(); }

    public resetState(keepLobby = false) {
        if (keepLobby) {
            this.state = { ...this.state, entities: new Map() };
        } else {
            this.state = {
                ...initialGameState,
                multiplayer: { ...initialGameState.multiplayer, lobbies: [] },
                entities: new Map()
            };
        }
        this.notifyListeners();
    }

    public enterEditor() {
        this.updateState(s => { s.status = AppStatus.EDITOR; s.entities = new Map(); });
    }

    // --- méthodes éditeur ---

    public selectEntity(id: number | null) {
        this.updateState(s => { s.editor.selectedEntityId = id; });
    }

    public addEntity(modelPath: string): number {
        const id = Math.max(0, ...Array.from(this.state.entities.keys())) + 1;
        this.updateState(s => {
            s.entities.set(id, {
                id, type: 1, x: 0, y: 0, z: 0,
                rotX: 0, rotY: 0, rotZ: 0, scale: 1, animId: 0, modelPath,
                destX: 0, destY: 0, destZ: 0, velX: 0, velY: 0, velZ: 0, finalAnimId: -1
            });
            s.editor.selectedEntityId = id;
        });
        return id;
    }

    public updateEntity(id: number, changes: Partial<import('@/network/client/messageTypes').EntityState>) {
        this.updateState(s => {
            const e = s.entities.get(id);
            if (e) s.entities.set(id, { ...e, ...changes });
        });
    }

    public deleteEntity(id: number) {
        this.updateState(s => {
            s.entities.delete(id);
            if (s.editor.selectedEntityId === id) s.editor.selectedEntityId = null;
        });
    }

    public renameEntity(id: number, newName: string) {
        this.updateState(s => {
            const e = s.entities.get(id);
            if (e) {
                const finalName = newName.endsWith('.glb') ? newName : `${newName}.glb`;
                s.entities.set(id, { ...e, modelPath: finalName });
            }
        });
    }
}

export const game = new Game();
