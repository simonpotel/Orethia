import { CUSTOM_BIOME_MAX_COUNT, MessageType } from '@/network/client/messageTypes';
import type { Message, PacketLobbyJoined, EntityState, BatchPacket, PacketChatList, PacketChatNew, ChatMessageData, PacketCampEntities, PacketEntityMove, PacketWeatherChange, PacketTimeUpdate, PacketVRPlayerUpdate, TroopState, PacketEffectCreate, PacketMapConfig, PacketMapTile, PacketGameConfig, PacketLobbyStatus, PacketRegion, PacketRegionControl, PacketTroopModels, LobbyPlayerInfo, PacketSkillCooldownUpdate, PacketSkillEntry, PacketSkillList } from '@/network/client/messageTypes';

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

function decodeString(view: DataView, offset: number, maxLength: number): string {
    const bytes = new Uint8Array(view.buffer, offset, maxLength);
    // Find first null terminator
    let len = 0;
    while (len < maxLength && bytes[len] !== 0) {
        len++;
    }
    // Decode only valid bytes
    return new TextDecoder().decode(bytes.subarray(0, len));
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
        playerId: view.getInt32(5, true),
        maxPlayers: view.getInt32(9, true),
        reason: view.getInt32(13, true)
    };
}

export function parseEntityState(view: DataView, offset: number): EntityState {
    return {
        id: view.getInt32(offset, true),
        x: view.getFloat32(offset + 4, true),
        y: view.getFloat32(offset + 8, true),
        z: view.getFloat32(offset + 12, true),
        rotX: view.getFloat32(offset + 16, true),
        rotY: view.getFloat32(offset + 20, true),
        rotZ: view.getFloat32(offset + 24, true),
        scale: view.getFloat32(offset + 28, true),
        animId: view.getInt32(offset + 32, true),
        destX: view.getFloat32(offset + 36, true),
        destY: view.getFloat32(offset + 40, true),
        destZ: view.getFloat32(offset + 44, true),
        velX: view.getFloat32(offset + 48, true),
        velY: view.getFloat32(offset + 52, true),
        velZ: view.getFloat32(offset + 56, true),
        finalAnimId: view.getInt32(offset + 60, true),
        modelPath: new TextDecoder().decode(new Uint8Array(view.buffer, offset + 64, 256)).replace(/\0/g, ''),
        collision: view.getUint8(offset + 320) !== 0,
        bbHalfX: view.getFloat32(offset + 321, true),
        bbHalfY: view.getFloat32(offset + 325, true),
        bbHalfZ: view.getFloat32(offset + 329, true)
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


export function parseEntityMove(buffer: ArrayBuffer): PacketEntityMove {
    const view = new DataView(buffer);
    return {
        id: view.getInt32(0, true),
        x: view.getFloat32(4, true),
        y: view.getFloat32(8, true),
        z: view.getFloat32(12, true),
        rotX: view.getFloat32(16, true),
        rotY: view.getFloat32(20, true),
        rotZ: view.getFloat32(24, true),
        destX: view.getFloat32(28, true),
        destY: view.getFloat32(32, true),
        destZ: view.getFloat32(36, true),
        velX: view.getFloat32(40, true),
        velY: view.getFloat32(44, true),
        velZ: view.getFloat32(48, true),
        moveAnimId: view.getInt32(52, true),
        finalAnimId: view.getInt32(56, true)
    };
}

export function parseChatList(buffer: ArrayBuffer): PacketChatList {
    const view = new DataView(buffer);
    const count = view.getInt32(0, true);
    const messages: ChatMessageData[] = [];
    const sizeOfMessage = 64 + 256;

    for (let i = 0; i < count; i++) {
        const offset = 4 + (i * sizeOfMessage);

        const sender = decodeString(view, offset, 64);
        const message = decodeString(view, offset + 64, 256);

        messages.push({ sender, message });
    }
    return { count, messages };
}

export function parseChatNew(buffer: ArrayBuffer): PacketChatNew {
    const view = new DataView(buffer);
    const sender = decodeString(view, 0, 64);
    const message = decodeString(view, 64, 256);

    return { message: { sender, message } };
}

export function encodeChatSend(message: string): ArrayBuffer {
    const buffer = new ArrayBuffer(256);
    const encoder = new TextEncoder();
    const messageBytes = encoder.encode(message);
    const target = new Uint8Array(buffer);
    target.set(messageBytes.slice(0, 255));
    return buffer;
}

export function parseWeatherChange(buffer: ArrayBuffer): PacketWeatherChange {
    const view = new DataView(buffer);
    return { weatherId: view.getInt32(0, true) };
}

export function parseTimeUpdate(buffer: ArrayBuffer): PacketTimeUpdate {
    const view = new DataView(buffer);
    return { timeOfDay: view.getFloat32(0, true) };
}

export function parseMapConfig(buffer: ArrayBuffer): PacketMapConfig {
    const view = new DataView(buffer);
    return {
        seed: view.getInt32(0, true),
        radius: view.getInt32(4, true),
        islandCount: view.getInt32(8, true),
        tileCount: view.getInt32(12, true),
    };
}

// PacketTroopModels: int count + 16 * { int troopType + char[256] modelPath }
export function parseTroopModels(buffer: ArrayBuffer): PacketTroopModels {
    const view = new DataView(buffer);
    const count = view.getInt32(0, true);
    const entries = [];
    const ENTRY_SIZE = 4 + 256;
    for (let i = 0; i < count && i < 16; i++) {
        const off = 4 + i * ENTRY_SIZE;
        const troopType = view.getInt32(off, true);
        const modelPath = decodeString(view, off + 4, 256);
        entries.push({ troopType, modelPath });
    }
    return { entries };
}

export function parseMapTile(buffer: ArrayBuffer): PacketMapTile {
    const view = new DataView(buffer);
    const q = view.getInt16(0, true);
    const r = view.getInt16(2, true);
    const rotation = view.getUint8(4);
    const level = view.getUint8(5);
    const biome = view.getUint8(6);
    const mesh = decodeString(view, 7, 32);
    return { q, r, rotation, level, biome, mesh };
}

export function parsePlayerGoldUpdate(buffer: ArrayBuffer): { playerId: number; gold: number } {
    const view = new DataView(buffer);
    return {
        playerId: view.getInt32(0, true),
        gold: view.getInt32(4, true)
    };
}

export function parsePlayerEliminated(buffer: ArrayBuffer): { playerId: number } {
    const view = new DataView(buffer);
    return {
        playerId: view.getInt32(0, true)
    };
}

export function parseCampEntities(buffer: ArrayBuffer): PacketCampEntities {
    const view = new DataView(buffer);
    const campId = view.getInt32(0, true);
    const x = view.getFloat32(4, true);
    const y = view.getFloat32(8, true);
    const z = view.getFloat32(12, true);
    const troopCount = view.getInt32(16, true);
    const otherCount = view.getInt32(20, true);

    const troopIds: number[] = [];
    const otherIds: number[] = [];

    for (let i = 0; i < troopCount; i++) {
        troopIds.push(view.getInt32(24 + (i * 4), true));
    }

    for (let i = 0; i < otherCount; i++) {
        otherIds.push(view.getInt32(24 + (50 * 4) + (i * 4), true));
    }

    const ownerId = view.getInt32(24 + (50 * 4) + (50 * 4), true);
    const captureProgress = view.getFloat32(24 + (50 * 4) + (50 * 4) + 4, true);
    const capturingPlayerId = view.getInt32(24 + (50 * 4) + (50 * 4) + 8, true);
    const campTypeOffset = 24 + (50 * 4) + (50 * 4) + 12;
    const campType = buffer.byteLength >= campTypeOffset + 4 ? view.getInt32(campTypeOffset, true) : 0;
    const recruitmentCooldownRemainingOffset = campTypeOffset + 4;
    const recruitmentCooldownTotalOffset = recruitmentCooldownRemainingOffset + 4;
    const recruitmentCooldownRemaining = buffer.byteLength >= recruitmentCooldownRemainingOffset + 4
        ? view.getFloat32(recruitmentCooldownRemainingOffset, true)
        : 0;
    const recruitmentCooldownTotal = buffer.byteLength >= recruitmentCooldownTotalOffset + 4
        ? view.getFloat32(recruitmentCooldownTotalOffset, true)
        : 0;
    const troopPriceMultiplierOffset = recruitmentCooldownTotalOffset + 4;
    const troopPriceMultiplier = buffer.byteLength >= troopPriceMultiplierOffset + 4
        ? view.getInt32(troopPriceMultiplierOffset, true)
        : 1;

    return { campId, x, y, z, troopCount, otherCount, troopIds, otherIds, ownerId, captureProgress, capturingPlayerId, campType, recruitmentCooldownRemaining, recruitmentCooldownTotal, troopPriceMultiplier };
}

export function encodeVRPosition(x: number, y: number, z: number, rotX: number, rotY: number, rotZ: number, isActive: boolean): ArrayBuffer {
    const buffer = new ArrayBuffer(25);
    const view = new DataView(buffer);
    view.setFloat32(0, x, true);
    view.setFloat32(4, y, true);
    view.setFloat32(8, z, true);
    view.setFloat32(12, rotX, true);
    view.setFloat32(16, rotY, true);
    view.setFloat32(20, rotZ, true);
    view.setUint8(24, isActive ? 1 : 0);
    return buffer;
}

export function encodeCampInteract(campId: number, actionType: number, troopType: number = 0): ArrayBuffer {
    const buffer = new ArrayBuffer(12);
    const view = new DataView(buffer);
    view.setInt32(0, campId, true);
    view.setInt32(4, actionType, true);
    view.setInt32(8, troopType, true);
    return buffer;
}

export function encodeCampSendTroops(fromCampId: number, toCampId: number, mode: number = 0, count: number = 0, troopIds: number[] = []): ArrayBuffer {
    const buffer = new ArrayBuffer(220);
    const view = new DataView(buffer);
    const troopCount = Math.min(troopIds.length, 50);
    view.setInt32(0, fromCampId, true);
    view.setInt32(4, toCampId, true);
    view.setInt32(8, mode, true);
    view.setInt32(12, count, true);
    view.setInt32(16, troopCount, true);
    for (let i = 0; i < troopCount; i++) {
        view.setInt32(20 + i * 4, troopIds[i], true);
    }
    return buffer;
}

export function encodeAuthenticate(token: string): ArrayBuffer {
    const buffer = new ArrayBuffer(1024);
    const encoder = new TextEncoder();
    const tokenBytes = encoder.encode(token);
    const target = new Uint8Array(buffer);
    target.set(tokenBytes.slice(0, 1023));
    return buffer;
}

export function encodeLobbyCreate(seed: number, radius: number, islandCount: number, maxPlayers: number, isCustom: boolean, aiCount: number = 0, aiDifficulty: number = 1, biomePercentages: number[] = [], matchType: 'ranked' | 'unranked' = 'unranked'): ArrayBuffer {
    const legacyIntCount = 7;
    const fixedIntCount = legacyIntCount + 1;
    const fullBiomePacketIntCount = fixedIntCount + CUSTOM_BIOME_MAX_COUNT;
    const biomeCount = Math.min(Math.max(0, biomePercentages.length), CUSTOM_BIOME_MAX_COUNT);
    const matchTypeValue = matchType === 'ranked' ? 1 : 0;
    // Sans biomes, l'ancienne case biomeCount transporte le matchType.
    // Avec biomes, on garde biomeCount intact et on append le matchType apres le bloc fixe.
    const bufferIntCount = biomeCount > 0 ? fullBiomePacketIntCount + 1 : fixedIntCount;
    const buffer = new ArrayBuffer(bufferIntCount * Int32Array.BYTES_PER_ELEMENT);
    const view = new DataView(buffer);

    view.setInt32(0, seed, true);
    view.setInt32(4, radius, true);
    view.setInt32(8, islandCount, true);
    view.setInt32(12, maxPlayers, true);
    view.setInt32(16, isCustom ? 1 : 0, true);
    view.setInt32(20, aiCount, true);
    view.setInt32(24, aiDifficulty, true);

    if (biomeCount === 0) {
        view.setInt32(28, matchTypeValue, true);
        return buffer;
    }

    view.setInt32(28, biomeCount, true);

    for (let i = 0; i < biomeCount; i++) {
        const percentage = Math.max(0, Math.min(100, Math.trunc(biomePercentages[i] ?? 0)));
        view.setInt32(32 + i * Int32Array.BYTES_PER_ELEMENT, percentage, true);
    }

    view.setInt32(fullBiomePacketIntCount * Int32Array.BYTES_PER_ELEMENT, matchTypeValue, true);

    return buffer;
}

export function parseAuthResult(buffer: ArrayBuffer): { success: boolean; userId: number } {
    const view = new DataView(buffer);
    return {
        success: view.getUint8(0) !== 0,
        userId: view.getInt32(1, true)
    };
}

// parse un troop state (48 bytes: 8 ints + 4 floats)
export function parseTroopState(view: DataView, offset: number): TroopState {
    return {
        id: view.getInt32(offset, true),
        troopType: view.getInt32(offset + 4, true),
        campId: view.getInt32(offset + 8, true),
        price: view.getInt32(offset + 12, true),
        hp: view.getInt32(offset + 16, true),
        maxHp: view.getInt32(offset + 20, true),
        damage: view.getInt32(offset + 24, true),
        hitSpeed: view.getFloat32(offset + 28, true),
        buildTime: view.getFloat32(offset + 32, true),
        walkSpeed: view.getFloat32(offset + 36, true),
        range: view.getFloat32(offset + 40, true),
        ownerId: view.getInt32(offset + 44, true),
    };
}

// parse un troop create (entitystate 333 bytes + troopstate 48 bytes)
export function parseTroopCreate(buffer: ArrayBuffer): { entityState: EntityState; troopState: TroopState } {
    const view = new DataView(buffer);
    return {
        entityState: parseEntityState(view, 0),
        troopState: parseTroopState(view, 333),
    };
}

// parse un troop update (troopstate seulement)
export function parseTroopUpdate(buffer: ArrayBuffer): TroopState {
    const view = new DataView(buffer);
    return parseTroopState(view, 0);
}

// parse un troop delete (id seulement)
export function parseTroopDelete(buffer: ArrayBuffer): number {
    const view = new DataView(buffer);
    return view.getInt32(0, true);
}

// parse une mise à jour de stat individuelle
export function parseTroopStatUpdate(buffer: ArrayBuffer): { id: number; statType: number; value: number } {
    const view = new DataView(buffer);
    return {
        id: view.getInt32(0, true),
        statType: view.getInt32(4, true),
        value: view.getFloat32(8, true),
    };
}

export function parseVRPlayerUpdate(buffer: ArrayBuffer): PacketVRPlayerUpdate {
    const view = new DataView(buffer);
    return {
        playerId: view.getInt32(0, true),
        x: view.getFloat32(4, true),
        y: view.getFloat32(8, true),
        z: view.getFloat32(12, true),
        rotX: view.getFloat32(16, true),
        rotY: view.getFloat32(20, true),
        rotZ: view.getFloat32(24, true),
        isActive: view.getUint8(28) !== 0
    };
}

export function parseEffectCreate(buffer: ArrayBuffer): PacketEffectCreate {
    const view = new DataView(buffer);
    return {
        effectId: view.getInt32(0, true),
        entityId: view.getInt32(4, true),
        x: view.getFloat32(8, true),
        y: view.getFloat32(12, true),
        z: view.getFloat32(16, true),
        duration: view.getFloat32(20, true)
    };
}

// parse une description de region (taille fixe, voir struct PacketRegion serveur)
// layout: regionId(4) campCount(4) campIds[16](64) colorRGB(12) centerXZ(8) controllingPlayerId(4) = 96 bytes
export function parseRegion(buffer: ArrayBuffer): PacketRegion {
    const view = new DataView(buffer);
    const regionId = view.getInt32(0, true);
    const campCount = view.getInt32(4, true);
    const campIds: number[] = [];
    // campCount est borné côté serveur à 16 ; on borne aussi côté client par sécurité
    const safeCount = Math.max(0, Math.min(campCount, 16));
    for (let i = 0; i < safeCount; i++) {
        campIds.push(view.getInt32(8 + i * 4, true));
    }
    const offColor = 8 + 16 * 4;
    const colorR = view.getFloat32(offColor, true);
    const colorG = view.getFloat32(offColor + 4, true);
    const colorB = view.getFloat32(offColor + 8, true);
    const offCenter = offColor + 12;
    const centerX = view.getFloat32(offCenter, true);
    const centerZ = view.getFloat32(offCenter + 4, true);
    const controllingPlayerId = view.getInt32(offCenter + 8, true);
    return { regionId, campCount: safeCount, campIds, colorR, colorG, colorB, centerX, centerZ, controllingPlayerId };
}

export function parseRegionControl(buffer: ArrayBuffer): PacketRegionControl {
    const view = new DataView(buffer);
    return {
        regionId: view.getInt32(0, true),
        controllingPlayerId: view.getInt32(4, true)
    };
}

export function parseIncomeTimer(buffer: ArrayBuffer) {
    return { timeUntilNextIncome: new DataView(buffer).getFloat32(0, true) };
}

export function parseGameConfig(buffer: ArrayBuffer): PacketGameConfig {
    const view = new DataView(buffer);
    const troopPrices: number[] = [];
    for (let i = 0; i < 7; i++) {
        troopPrices.push(view.getInt32(i * 4, true));
    }
    return {
        troopPrices,
        goldPerCamp: view.getInt32(28, true),
        incomeInterval: view.getFloat32(32, true)
    };
}

export function parseMessageData(type: MessageType, data: ArrayBuffer | undefined): any {
    if (!data) {
        if (type === MessageType.S2C_START_LOAD || type === MessageType.S2C_START_END) return {};
        if (type === MessageType.S2C_GAME_START) return {};
        if (type === MessageType.S2C_GAME_PREPARE) return { expectedPlayers: 0 };
        return null;
    }
    try {
        switch (type) {
            case MessageType.S2C_START_LOAD:
            case MessageType.S2C_START_END:
                return {};
            case MessageType.S2C_LOBBY_JOINED:
                return parseLobbyJoinedAligned(data);
            case MessageType.S2C_ENTITY_CREATE:
                return parseEntityCreate(data);
            case MessageType.S2C_ENTITY_UPDATE:
                return parseEntityUpdate(data);
            case MessageType.S2C_ENTITY_DELETE:
                return { id: parseEntityDelete(data) };
            case MessageType.S2C_ENTITY_MOVE:
                return parseEntityMove(data);
            case MessageType.S2C_CHAT_LIST:
                return parseChatList(data);
            case MessageType.S2C_CHAT_NEW:
                return parseChatNew(data);
            case MessageType.S2C_CAMP_ENTITIES:
                return parseCampEntities(data);
            case MessageType.S2C_GAME_START:
                return {};
            case MessageType.S2C_GAME_PREPARE: {
                const pv = new DataView(data);
                return { expectedPlayers: pv.byteLength >= 4 ? pv.getInt32(0, true) : 0 };
            }
            case MessageType.S2C_GAME_END: {
                const gv = new DataView(data);
                return { winnerId: gv.getInt32(0, true), reason: gv.getInt32(4, true) };
            }
            case MessageType.S2C_WEATHER_CHANGE:
                return parseWeatherChange(data);
            case MessageType.S2C_TIME_UPDATE:
                return parseTimeUpdate(data);
            case MessageType.S2C_MAP_CONFIG:
                return parseMapConfig(data);
            case MessageType.S2C_MAP_TILE:
                return parseMapTile(data);
            case MessageType.S2C_PLAYER_GOLD_UPDATE:
                return parsePlayerGoldUpdate(data);
            case MessageType.S2C_PLAYER_ELIMINATED:
                return parsePlayerEliminated(data);
            case MessageType.S2C_TROOP_MODELS:
                return parseTroopModels(data);
            case MessageType.S2C_VR_PLAYER_UPDATE:
                return parseVRPlayerUpdate(data);
            case MessageType.S2C_TROOP_CREATE:
                return parseTroopCreate(data);
            case MessageType.S2C_TROOP_UPDATE:
                return parseTroopUpdate(data);
            case MessageType.S2C_TROOP_DELETE:
                return { id: parseTroopDelete(data) };
            case MessageType.S2C_TROOP_STAT_UPDATE:
                return parseTroopStatUpdate(data);
            case MessageType.S2C_EFFECT_CREATE:
                return parseEffectCreate(data);
            case MessageType.S2C_LOBBY_COUNTDOWN:
                return { secondsLeft: new DataView(data).getInt32(0, true) };
            case MessageType.S2C_AUTH_RESULT:
                return parseAuthResult(data);
            case MessageType.S2C_GAME_CONFIG:
                return parseGameConfig(data);
            case MessageType.S2C_INCOME_TIMER:
                return parseIncomeTimer(data);
            case MessageType.S2C_REGION_LIST:
                return parseRegion(data);
            case MessageType.S2C_REGION_CONTROL:
                return parseRegionControl(data);
            case MessageType.S2C_LOBBY_CODE:
                return { code: parseS2CLobbyCode(data) };
            case MessageType.S2C_LOBBY_PLAYERS:
                return { players: parseS2CLobbyPlayers(data) };
            case MessageType.S2C_LOBBY_STATUS:
                return parseS2CLobbyStatus(data);
            case MessageType.S2C_SKILL_COOLDOWN_UPDATE:
                return parseSkillCooldownUpdate(data);
            case MessageType.S2C_SKILL_LIST:
                return parseSkillList(data);
            default:
                const array = new Uint8Array(data);
                return Array.from(array).map(b => b.toString(16).padStart(2, '0')).join(' ');
        }
    } catch {
        return "Error decoding packet";
    }
}

export function encodeLobbyJoinCode(code: string): ArrayBuffer {
    const buffer = new ArrayBuffer(8); // 6 chars + null terminator
    const view = new Uint8Array(buffer);
    const encoder = new TextEncoder();
    const bytes = encoder.encode(code.toUpperCase());
    view.set(bytes.slice(0, 7));
    return buffer;
}

export function parseS2CLobbyCode(buffer: ArrayBuffer): string {
    const view = new Uint8Array(buffer);
    let len = 0;
    while (len < view.length && view[len] !== 0) len++;
    return new TextDecoder().decode(view.subarray(0, len));
}
export function parseS2CLobbyPlayers(buffer: ArrayBuffer): LobbyPlayerInfo[] {
    const view = new DataView(buffer);
    const count = view.getInt32(0, true);
    const players: LobbyPlayerInfo[] = [];
    const decoder = new TextDecoder();
    // sizeof(PacketLobbyPlayers::PlayerEntry) côté serveur = 40 (37 octets de données
    // paddés à un multiple de 4 à cause de l'alignement sur `int id`), pas 37.
    const legacyAlignedEntrySize = 40;
    const legacyPackedEntrySize = 37;
    const avatarAlignedEntrySize = 168;
    const avatarPackedEntrySize = 165;
    const entrySize =
        count > 0 && buffer.byteLength >= 4 + count * avatarAlignedEntrySize ? avatarAlignedEntrySize
            : count > 0 && buffer.byteLength >= 4 + count * avatarPackedEntrySize ? avatarPackedEntrySize
                : count > 0 && buffer.byteLength >= 4 + count * legacyAlignedEntrySize ? legacyAlignedEntrySize
                    : legacyPackedEntrySize;
    const availableEntries = Math.max(0, Math.floor((buffer.byteLength - 4) / entrySize));
    const safeCount = Math.max(0, Math.min(count, availableEntries));
    const hasAvatar = entrySize === avatarAlignedEntrySize || entrySize === avatarPackedEntrySize;

    for (let i = 0; i < safeCount; i++) {
        const offset = 4 + (i * entrySize);
        const id = view.getInt32(offset, true);
        const pseudoArray = new Uint8Array(buffer, offset + 4, 32);
        let plen = 0;
        while (plen < 32 && pseudoArray[plen] !== 0) plen++;
        const pseudo = decoder.decode(pseudoArray.subarray(0, plen));
        let avatar: string | undefined;
        if (hasAvatar) {
            const avatarArray = new Uint8Array(buffer, offset + 36, 128);
            let alen = 0;
            while (alen < 128 && avatarArray[alen] !== 0) alen++;
            avatar = decoder.decode(avatarArray.subarray(0, alen)) || undefined;
        }
        const isAI = view.getUint8(offset + (hasAvatar ? 164 : 36)) !== 0;
        players.push({ id, pseudo, avatar, isAI });
    }
    return players;
}

export function encodeLobbyCheck(lobbyId: number): ArrayBuffer {
    const buffer = new ArrayBuffer(4);
    new DataView(buffer).setInt32(0, lobbyId, true);
    return buffer;
}

export function encodeShipOrder(shipId: number, targetCampId: number, targetX: number = 0, targetZ: number = 0): ArrayBuffer {
    const buffer = new ArrayBuffer(16);
    const view = new DataView(buffer);
    view.setInt32(0, shipId, true);
    view.setInt32(4, targetCampId, true);
    view.setFloat32(8, targetX, true);
    view.setFloat32(12, targetZ, true);
    return buffer;
}

export function parseS2CLobbyStatus(buffer: ArrayBuffer): PacketLobbyStatus {
    const view = new DataView(buffer);
    return {
        lobbyId: view.getInt32(0, true),
        exists: view.getUint8(4) !== 0,
        started: view.getUint8(5) !== 0,
    };
}

export function encodeTroopMoveTo(troopIds: number[], targetX: number, targetZ: number, mode: number = 0): ArrayBuffer {
    const buffer = new ArrayBuffer(216);
    const view = new DataView(buffer);
    const count = Math.min(troopIds.length, 50);
    view.setInt32(0, count, true);
    for (let i = 0; i < count; i++) {
        view.setInt32(4 + i * 4, troopIds[i], true);
    }
    view.setFloat32(204, targetX, true);
    view.setFloat32(208, targetZ, true);
    view.setInt32(212, mode, true);
    return buffer;
}

export function encodeUseSkill(skillId: number, troopIds: number[] = []): ArrayBuffer {
    const buffer = new ArrayBuffer(208);
    const view = new DataView(buffer);
    const count = Math.min(troopIds.length, 50);
    view.setInt32(0, skillId, true);
    view.setInt32(4, count, true);
    for (let i = 0; i < count; i++) {
        view.setInt32(8 + i * 4, troopIds[i], true);
    }
    return buffer;
}

export function parseSkillCooldownUpdate(buffer: ArrayBuffer): PacketSkillCooldownUpdate {
    const view = new DataView(buffer);
    return {
        skillId: view.getInt32(0, true),
        remaining: view.getFloat32(4, true),
        total: view.getFloat32(8, true)
    };
}

export function parseSkillList(buffer: ArrayBuffer): PacketSkillList {
    const view = new DataView(buffer);
    const count = Math.min(view.getInt32(0, true), 32);
    const ENTRY_SIZE = 4 + 4 + 4 + 32 + 8 + 16 + 128;
    const skills: PacketSkillEntry[] = [];
    for (let i = 0; i < count; i++) {
        const off = 4 + i * ENTRY_SIZE;
        skills.push({
            id:          view.getInt32(off, true),
            troopType:   view.getInt32(off + 4, true),
            cooldown:    view.getFloat32(off + 8, true),
            name:        decodeString(view, off + 12, 32),
            icon:        decodeString(view, off + 44, 8),
            color:       decodeString(view, off + 52, 16),
            description: decodeString(view, off + 68, 128),
        });
    }
    return { count, skills };
}

