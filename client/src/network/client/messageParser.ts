import { MessageType, EntityType } from '@/network/client/messageTypes';
import type { Message, PacketLobbyJoined, EntityState, LobbyInfo, BatchPacket } from '@/network/client/messageTypes';

// on utilise frame socket websocket pour envoyer et recevoir les messages
// il faut encoder le message en un buffer binaire et le décoder en un objet
// pour que ce buffer binaire soit utilisable par le serveur (qui sera encodé en frame websocket)

// encode un message en un buffer binaire
// pour envoyer un message au serveur (qui sera encodé en frame websocket)
export function encodeMessage(type: MessageType, data?: ArrayBuffer): ArrayBuffer {
    const dataSize = data ? data.byteLength : 0;
    const buffer = new ArrayBuffer(8 + dataSize);
    const view = new DataView(buffer);

    view.setInt32(0, type, true);
    view.setInt32(4, dataSize, true);

    if (data && dataSize > 0) {
        new Uint8Array(buffer, 8).set(new Uint8Array(data));
    }

    return buffer;
}

// décode un message en un objet
// pour recevoir un message du serveur (qui sera décodé en frame websocket)
export function decodeMessage(buffer: ArrayBuffer): Message {
    const view = new DataView(buffer);
    const size = view.getInt32(4, true);

    return {
        type: view.getInt32(0, true) as MessageType,
        size,
        data: size > 0 ? buffer.slice(8, 8 + size) : undefined
    };
}

// décode un batch packet en extrayant le header et les packets individuels
// format: [BatchHeader: 12 bytes] + [packet1] + [packet2] + ...
export function parseBatchPacket(buffer: ArrayBuffer): BatchPacket {
    const view = new DataView(buffer);

    // lit le batch header (12 bytes: packetType, count, packetSize)
    const packetType = view.getInt32(0, true) as MessageType;
    const count = view.getInt32(4, true);
    const packetSize = view.getInt32(8, true);

    // extrait chaque packet individuel
    const packets: ArrayBuffer[] = [];
    let offset = 12; // après le BatchHeader

    for (let i = 0; i < count; i++) {
        const packet = buffer.slice(offset, offset + packetSize);
        packets.push(packet);
        offset += packetSize;
    }

    return { packetType, count, packetSize, packets };
}

export function parseLobbyJoinedAligned(buffer: ArrayBuffer): PacketLobbyJoined {
    const view = new DataView(buffer);
    return {
        lobbyId: view.getInt32(0, true),
        success: view.getUint8(4) !== 0,
        playerId: view.getInt32(5, true)
    };
}

export function parseLobbyList(buffer: ArrayBuffer): LobbyInfo[] {
    const view = new DataView(buffer);
    const count = view.getInt32(0, true);
    const lobbies: LobbyInfo[] = [];

    let offset = 4;
    for (let i = 0; i < count; i++) {
        lobbies.push({
            id: view.getInt32(offset, true),
            playerCount: view.getInt32(offset + 4, true),
            maxPlayers: view.getInt32(offset + 8, true)
        });
        offset += 12;
    }
    return lobbies;
}

export function parseEntityState(view: DataView, offset: number): EntityState {
    return {
        id: view.getInt32(offset, true),
        type: view.getInt32(offset + 4, true) as EntityType,
        x: view.getFloat32(offset + 8, true),
        y: view.getFloat32(offset + 12, true),
        z: view.getFloat32(offset + 16, true),
        rotX: view.getFloat32(offset + 20, true),
        rotY: view.getFloat32(offset + 24, true),
        rotZ: view.getFloat32(offset + 28, true),
        scale: view.getFloat32(offset + 32, true),
        animId: view.getInt32(offset + 36, true),
        destX: view.getFloat32(offset + 40, true),
        destY: view.getFloat32(offset + 44, true),
        destZ: view.getFloat32(offset + 48, true),
        velX: view.getFloat32(offset + 52, true),
        velY: view.getFloat32(offset + 56, true),
        velZ: view.getFloat32(offset + 60, true),
        finalAnimId: view.getInt32(offset + 64, true),
        modelPath: new TextDecoder().decode(new Uint8Array(view.buffer, offset + 68, 64)).replace(/\0/g, '')
    };
}

export function parseEntityCreate(buffer: ArrayBuffer): EntityState {
    const view = new DataView(buffer);
    return parseEntityState(view, 0);
}

export function parseEntityUpdate(buffer: ArrayBuffer): EntityState {
    const view = new DataView(buffer);
    return parseEntityState(view, 0);
}

export function parseEntityDelete(buffer: ArrayBuffer): number {
    const view = new DataView(buffer);
    return view.getInt32(0, true);
}

// parsers pour les packets granulaires
export function parseEntityPosition(buffer: ArrayBuffer): { id: number; x: number; y: number; z: number } {
    const view = new DataView(buffer);
    return {
        id: view.getInt32(0, true),
        x: view.getFloat32(4, true),
        y: view.getFloat32(8, true),
        z: view.getFloat32(12, true)
    };
}

export function parseEntityRotation(buffer: ArrayBuffer): { id: number; rotX: number; rotY: number; rotZ: number } {
    const view = new DataView(buffer);
    return {
        id: view.getInt32(0, true),
        rotX: view.getFloat32(4, true),
        rotY: view.getFloat32(8, true),
        rotZ: view.getFloat32(12, true)
    };
}

export function parseEntityScale(buffer: ArrayBuffer): { id: number; scale: number } {
    const view = new DataView(buffer);
    return {
        id: view.getInt32(0, true),
        scale: view.getFloat32(4, true)
    };
}

export function parseEntityAnim(buffer: ArrayBuffer): { id: number; animId: number } {
    const view = new DataView(buffer);
    return {
        id: view.getInt32(0, true),
        animId: view.getInt32(4, true)
    };
}

export function parseEntityMove(buffer: ArrayBuffer): { id: number; x: number; y: number; z: number; destX: number; destY: number; destZ: number; velX: number; velY: number; velZ: number; moveAnimId: number; finalAnimId: number } {
    const view = new DataView(buffer);
    return {
        id: view.getInt32(0, true),
        x: view.getFloat32(4, true),
        y: view.getFloat32(8, true),
        z: view.getFloat32(12, true),
        destX: view.getFloat32(16, true),
        destY: view.getFloat32(20, true),
        destZ: view.getFloat32(24, true),
        velX: view.getFloat32(28, true),
        velY: view.getFloat32(32, true),
        velZ: view.getFloat32(36, true),
        moveAnimId: view.getInt32(40, true),
        finalAnimId: view.getInt32(44, true)
    };
}

export function parseMessageData(type: MessageType, data: ArrayBuffer | undefined): any {
    if (!data) return null;
    try {
        switch (type) {
            case MessageType.S2C_LOBBY_LIST:
                return parseLobbyList(data);
            case MessageType.S2C_LOBBY_JOINED:
                return parseLobbyJoinedAligned(data);
            case MessageType.S2C_ENTITY_CREATE:
                return parseEntityCreate(data);
            case MessageType.S2C_ENTITY_UPDATE:
                return parseEntityUpdate(data);
            case MessageType.S2C_ENTITY_DELETE:
                return { id: parseEntityDelete(data) };
            case MessageType.S2C_ENTITY_POSITION:
                return parseEntityPosition(data);
            case MessageType.S2C_ENTITY_ROTATION:
                return parseEntityRotation(data);
            case MessageType.S2C_ENTITY_SCALE:
                return parseEntityScale(data);
            case MessageType.S2C_ENTITY_ANIM:
                return parseEntityAnim(data);
            case MessageType.S2C_ENTITY_MOVE:
                return parseEntityMove(data);
            default:
                const array = new Uint8Array(data);
                return Array.from(array).map(b => b.toString(16).padStart(2, '0')).join(' ');
        }
    } catch {
        return "Error decoding packet";
    }
}
