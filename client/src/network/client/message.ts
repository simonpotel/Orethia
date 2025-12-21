// types de messages (doit correspondre au serveur)
export const MessageType = {
    PING: 0x1,
    PONG: 0x2,
    JOIN_LOBBY: 0x3,
    S2C_LOBBY_JOINED: 0x4,
    S2C_LOBBY_LIST: 0x5
} as const;

export type MessageType = typeof MessageType[keyof typeof MessageType];

export interface MessageHeader {
    type: MessageType;
    size: number;
}

export interface LobbyInfo {
    id: number;
    playerCount: number;
    maxPlayers: number;
}

export interface PacketLobbyList {
    count: number;
    lobbies: LobbyInfo[];
}

export interface PacketLobbyJoined {
    lobbyId: number;
    success: boolean;
}

// encode : [type (4)] + [size (4)] + [data]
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

// decode : extrait header et data
export function decodeMessage(buffer: ArrayBuffer) {
    const view = new DataView(buffer);
    const size = view.getInt32(4, true);

    return {
        header: {
            type: view.getInt32(0, true) as MessageType,
            size
        },
        data: size > 0 ? buffer.slice(8, 8 + size) : undefined
    };
}
