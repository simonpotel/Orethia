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

// class game centrale pour gérer la connexion au serveur et la synchronisation des états
// elle maintient un état local et synchronise avec le serveur via des messages réseau

export class Game {
    public client: Client; // client websocket pour la communication réseau
    public state: GameState; // état local du jeu (mis à jour par le serveur via les messages réseau)
    private listeners: ((state: GameState) => void)[] = []; // liste des fonctions de callback pour les écouteurs d'événements
    private notificationsSuspended = false;


    constructor() {
        this.client = new Client(); // création du client websocket 
        this.state = { ...initialGameState, entities: new Map() }; // état initial du jeu (mis à jour par le serveur via les messages réseau)
        this.setupNetworkHandlers(); // configuration des gestionnaires de messages réseau
    }

    private setupNetworkHandlers() {
        this.client.onConnect = () => { // callback lors de la connexion au serveur
            this.updateState(s => { s.status = AppStatus.CONNECTED; }); //
        }; // mise à jour GameState pour indiquer que le jeu est connecté au serveur

        this.client.onDisconnect = () => { // callback lors de la déconnexion au serveur
            this.updateState(s => {
                s.status = AppStatus.DISCONNECTED;
                s.multiplayer.lobbyId = null;
                s.multiplayer.lobbies = [];
                s.entities.clear();
            });
        }; // mise à jour GameState pour indiquer que le jeu est déconnecté du serveur

        // chaque handler va gérer un type de message spécifique reçu du serveur
        // et appeler une fonction en fonction du type de message
        this.client.dispatcher.registerHandler(MessageType.S2C_LOBBY_LIST, (data?: ArrayBuffer) => this.handleLobbyList(data));
        this.client.dispatcher.registerHandler(MessageType.S2C_LOBBY_JOINED, (data?: ArrayBuffer) => this.handleLobbyJoined(data));
        this.client.dispatcher.registerHandler(MessageType.S2C_ENTITY_CREATE, (data?: ArrayBuffer) => this.handleEntityCreate(data));
        this.client.dispatcher.registerHandler(MessageType.S2C_ENTITY_UPDATE, (data?: ArrayBuffer) => this.handleEntityUpdate(data));
        this.client.dispatcher.registerHandler(MessageType.S2C_ENTITY_DELETE, (data?: ArrayBuffer) => this.handleEntityDelete(data));
        // handlers pour les packets granulaires
        this.client.dispatcher.registerHandler(MessageType.S2C_ENTITY_POSITION, (data?: ArrayBuffer) => this.handleEntityPosition(data));
        this.client.dispatcher.registerHandler(MessageType.S2C_ENTITY_ROTATION, (data?: ArrayBuffer) => this.handleEntityRotation(data));
        this.client.dispatcher.registerHandler(MessageType.S2C_ENTITY_SCALE, (data?: ArrayBuffer) => this.handleEntityScale(data));
        this.client.dispatcher.registerHandler(MessageType.S2C_ENTITY_ANIM, (data?: ArrayBuffer) => this.handleEntityAnim(data));
        this.client.dispatcher.registerHandler(MessageType.S2C_ENTITY_MOVE, (data?: ArrayBuffer) => this.handleEntityMove(data));
    }

    // quand on reçoit la liste des lobbies
    private handleLobbyList(data?: ArrayBuffer) {
        if (!data) return;
        const lobbies = parseLobbyList(data); // décodage du message 
        this.updateState(s => { s.multiplayer.lobbies = lobbies; }); // mise à jour GameState pour mettre à jour la liste des lobbies
    }

    // quand on reçoit le message de join d'un lobby (on a join en succès ou en échec)
    private handleLobbyJoined(data?: ArrayBuffer) {
        if (!data) return;
        const packet = parseLobbyJoinedAligned(data); // décodage du message 
        if (packet.success) {
            this.updateState(s => {
                s.status = AppStatus.IN_LOBBY; // mise à jour GameState pour indiquer que le jeu est dans un lobby
                s.multiplayer.lobbyId = packet.lobbyId; // mise à jour GameState pour mettre à jour l'id du lobby
            });
        } else {
            alert('Failed to join lobby');
        }
    }

    // quand on reçoit le message de création d'une entité
    private handleEntityCreate(data?: ArrayBuffer) {
        if (!data) return;
        const entity = parseEntityCreate(data); // décodage du message 
        this.updateState(s => {
            const newEntities = new Map(s.entities); // création d'un nouvel objet Map pour les entités
            newEntities.set(entity.id, entity); // ajout de l'entité à la Map
            s.entities = newEntities; // mise à jour GameState pour mettre à jour la Map des entités
        }); // mise à jour GameState pour mettre à jour la Map des entités
    }

    // quand on reçoit le message de mise à jour d'une entité
    private handleEntityUpdate(data?: ArrayBuffer) {
        if (!data) return; // si le message est vide, on ne fait rien
        const entity = parseEntityUpdate(data); // décodage du message 
        this.updateState(s => {
            const newEntities = new Map(s.entities); // création d'un nouvel objet Map pour les entités
            newEntities.set(entity.id, entity); // ajout de l'entité à la Map
            s.entities = newEntities; // mise à jour GameState pour mettre à jour la Map des entités
        });
    }

    // quand on reçoit le message de suppression d'une entité
    private handleEntityDelete(data?: ArrayBuffer) {
        if (!data) return;
        const id = parseEntityDelete(data); // décodage du message 
        this.updateState(s => {
            const newEntities = new Map(s.entities); // création d'un nouvel objet Map pour les entités
            newEntities.delete(id); // suppression de l'entité de la Map
            s.entities = newEntities; // mise à jour GameState pour mettre à jour la Map des entités
        });
    }

    // handlers pour les packets granulaires (mise à jour partielle d'entité)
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
        const { id, destX, destY, destZ, velX, velY, velZ, moveAnimId, finalAnimId } = parseEntityMove(data);
        this.updateState(s => {
            const e = s.entities.get(id);
            if (e) s.entities.set(id, { ...e, destX, destY, destZ, velX, velY, velZ, animId: moveAnimId, finalAnimId });
        });
    }

    // quand on veut rejoindre un lobby
    public joinLobby(lobbyId: number) {
        this.updateState(s => { s.status = AppStatus.WAITING_JOINT; });

        const buffer = new ArrayBuffer(4); // création d'un buffer de 4 octets
        new DataView(buffer).setInt32(0, lobbyId, true); // ajout de l'id du lobby au buffer
        this.client.send(MessageType.JOIN_LOBBY, buffer); // envoi du message de join au serveur
    }

    // quand on veut mettre à jour l'état du jeu
    private updateState(updater: (state: GameState) => void) {
        const newState: GameState = { ...this.state, multiplayer: { ...this.state.multiplayer, lobbies: [...this.state.multiplayer.lobbies] }, entities: new Map(this.state.entities) }; // création d'un nouvel état du jeu
        updater(newState); // mise à jour de l'état du jeu
        this.state = newState; // mise à jour de l'état du jeu
        this.notifyListeners(); // notification des écouteurs d'événements
    }

    // quand on veut souscrire à un événement
    public subscribe(listener: (state: GameState) => void) {
        this.listeners.push(listener); // ajout de l'écouteur à la liste des écouteurs
        listener(this.state); // notification de l'écouteur avec l'état du jeu
        return () => { // fonction de désabonnement
            this.listeners = this.listeners.filter(l => l !== listener); // suppression de l'écouteur de la liste des écouteurs
        };
    }

    // quand on veut notifier les écouteurs d'événements
    private notifyListeners() {
        if (this.notificationsSuspended) return;
        this.listeners.forEach(l => l(this.state)); // notification de chaque écouteur avec l'état du jeu
    }

    public suspendNotifications() {
        this.notificationsSuspended = true;
    }

    public resumeNotifications() {
        this.notificationsSuspended = false;
        this.notifyListeners();
    }

    public resetState(keepLobby = false) {
        if (keepLobby) {
            this.state = {
                ...this.state,
                entities: new Map()
            };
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
        this.updateState(s => {
            s.status = AppStatus.EDITOR;
            s.entities = new Map();
        });
    }

    // --- méthodes de l'éditeur ---

    // sélectionne une entité par son id (ou null pour déselectionner)
    public selectEntity(id: number | null) {
        this.updateState(s => {
            s.editor.selectedEntityId = id;
        });
    }

    // ajoute une nouvelle entité à la scène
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

    // met à jour les propriétés d'une entité
    public updateEntity(id: number, changes: Partial<import('@/network/client/messageTypes').EntityState>) {
        this.updateState(s => {
            const e = s.entities.get(id);
            if (e) s.entities.set(id, { ...e, ...changes });
        });
    }

    // supprime une entité
    public deleteEntity(id: number) {
        this.updateState(s => {
            s.entities.delete(id);
            if (s.editor.selectedEntityId === id) {
                s.editor.selectedEntityId = null;
            }
        });
    }

    // renomme une entité (change le modèle)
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

export const game = new Game(); // création de l'instance du jeu
