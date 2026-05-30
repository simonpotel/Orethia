import {
    decodeMessage,
    encodeCampInteract,
    encodeCampSendTroops,
    encodeLobbyCreate,
    encodeMessage,
    parseCampEntities,
    parseGameConfig,
    parseMapConfig,
    parseMapTile,
    parseMessageData,
    parseRegion,
    parseRegionControl,
    parseS2CLobbyPlayers,
} from '@/network/client/messageParser';
import { MessageType } from '@/network/client/messageTypes';

function writeString(view: DataView, offset: number, maxLength: number, value: string) {
    const bytes = new TextEncoder().encode(value);
    const out = new Uint8Array(view.buffer);
    out.set(bytes.slice(0, maxLength - 1), offset);
}

describe('messageParser', () => {
    it('encodes and decodes a binary message', () => {
        // ceci vérifie le header réseau de base
        const payload = new Uint8Array([4, 5, 6]).buffer;
        const encoded = encodeMessage(MessageType.S2C_MAP_CONFIG, payload);
        const decoded = decodeMessage(encoded);

        expect(decoded.type).toBe(MessageType.S2C_MAP_CONFIG);
        expect(decoded.size).toBe(3);
        expect(Array.from(new Uint8Array(decoded.data!))).toEqual([4, 5, 6]);
    });

    it('parses a map config packet', () => {
        const buffer = new ArrayBuffer(16);
        const view = new DataView(buffer);
        view.setInt32(0, 77, true);
        view.setInt32(4, 18, true);
        view.setInt32(8, 12, true);
        view.setInt32(12, 450, true);

        expect(parseMapConfig(buffer)).toEqual({
            seed: 77,
            radius: 18,
            islandCount: 12,
            tileCount: 450,
        });
    });

    it('parses a map tile packet', () => {
        const buffer = new ArrayBuffer(39);
        const view = new DataView(buffer);
        view.setInt16(0, -3, true);
        view.setInt16(2, 5, true);
        view.setUint8(4, 2);
        view.setUint8(5, 1);
        view.setUint8(6, 4);
        writeString(view, 7, 32, 'hex_coast_A');

        expect(parseMapTile(buffer)).toEqual({
            q: -3,
            r: 5,
            rotation: 2,
            level: 1,
            biome: 4,
            mesh: 'hex_coast_A',
        });
    });

    it('parses a region packet and clamps the camp count', () => {
        // ceci borne la lecture au format attendu par le client
        const buffer = new ArrayBuffer(96);
        const view = new DataView(buffer);
        view.setInt32(0, 9, true);
        view.setInt32(4, 20, true);
        for (let i = 0; i < 16; i++) {
            view.setInt32(8 + i * 4, i + 1, true);
        }
        view.setFloat32(72, 0.1, true);
        view.setFloat32(76, 0.2, true);
        view.setFloat32(80, 0.3, true);
        view.setFloat32(84, 14.5, true);
        view.setFloat32(88, -7.25, true);
        view.setInt32(92, 3, true);

        const parsed = parseRegion(buffer);

        expect(parsed.regionId).toBe(9);
        expect(parsed.campCount).toBe(16);
        expect(parsed.campIds).toEqual(Array.from({ length: 16 }, (_, i) => i + 1));
        expect(parsed.colorR).toBeCloseTo(0.1, 5);
        expect(parsed.colorG).toBeCloseTo(0.2, 5);
        expect(parsed.colorB).toBeCloseTo(0.3, 5);
        expect(parsed.centerX).toBeCloseTo(14.5, 5);
        expect(parsed.centerZ).toBeCloseTo(-7.25, 5);
        expect(parsed.controllingPlayerId).toBe(3);
    });

    it('parses a region control packet', () => {
        const buffer = new ArrayBuffer(8);
        const view = new DataView(buffer);
        view.setInt32(0, 12, true);
        view.setInt32(4, 4, true);

        expect(parseRegionControl(buffer)).toEqual({
            regionId: 12,
            controllingPlayerId: 4,
        });
    });

    it('parses a game config packet', () => {
        const buffer = new ArrayBuffer(36);
        const view = new DataView(buffer);
        for (let i = 0; i < 7; i++) {
            view.setInt32(i * 4, 50 + i, true);
        }
        view.setInt32(28, 25, true);
        view.setFloat32(32, 10.5, true);

        expect(parseGameConfig(buffer)).toEqual({
            troopPrices: [50, 51, 52, 53, 54, 55, 56],
            goldPerCamp: 25,
            incomeInterval: 10.5,
        });
    });

    it('parses a camp entity packet with recruitment pricing', () => {
        const buffer = new ArrayBuffer(452);
        const view = new DataView(buffer);
        view.setInt32(0, 14, true);
        view.setFloat32(4, 12.5, true);
        view.setFloat32(8, 1.25, true);
        view.setFloat32(12, -8.5, true);
        view.setInt32(16, 2, true);
        view.setInt32(20, 1, true);
        view.setInt32(24, 101, true);
        view.setInt32(28, 102, true);
        view.setInt32(224, 301, true);
        view.setInt32(424, 3, true);
        view.setFloat32(428, 0.75, true);
        view.setInt32(432, 2, true);
        view.setInt32(436, 0, true);
        view.setFloat32(440, 6.5, true);
        view.setFloat32(444, 15, true);
        view.setInt32(448, 4, true);

        expect(parseCampEntities(buffer)).toEqual({
            campId: 14,
            x: 12.5,
            y: 1.25,
            z: -8.5,
            troopCount: 2,
            otherCount: 1,
            troopIds: [101, 102],
            otherIds: [301],
            ownerId: 3,
            captureProgress: 0.75,
            capturingPlayerId: 2,
            campType: 0,
            recruitmentCooldownRemaining: 6.5,
            recruitmentCooldownTotal: 15,
            troopPriceMultiplier: 4,
        });
    });

    it('parses lobby players with avatars', () => {
        const entrySize = 165;
        const buffer = new ArrayBuffer(4 + entrySize * 2);
        const view = new DataView(buffer);
        view.setInt32(0, 2, true);

        view.setInt32(4, 1, true);
        writeString(view, 8, 32, 'alpha');
        writeString(view, 40, 128, '/avatars/Viking-blue.webp');
        view.setUint8(168, 0);

        const secondOffset = 4 + entrySize;
        view.setInt32(secondOffset, 2, true);
        writeString(view, secondOffset + 4, 32, 'bot');
        writeString(view, secondOffset + 36, 128, '/avatars/jarl.png');
        view.setUint8(secondOffset + 164, 1);

        expect(parseS2CLobbyPlayers(buffer)).toEqual([
            { id: 1, pseudo: 'alpha', avatar: '/avatars/Viking-blue.webp', isAI: false },
            { id: 2, pseudo: 'bot', avatar: '/avatars/jarl.png', isAI: true },
        ]);
    });

    it('parses legacy lobby players without avatars', () => {
        const entrySize = 37;
        const buffer = new ArrayBuffer(4 + entrySize);
        const view = new DataView(buffer);
        view.setInt32(0, 1, true);
        view.setInt32(4, 3, true);
        writeString(view, 8, 32, 'legacy');
        view.setUint8(40, 0);

        expect(parseS2CLobbyPlayers(buffer)).toEqual([
            { id: 3, pseudo: 'legacy', avatar: undefined, isAI: false },
        ]);
    });

    it('encodes a camp interaction packet', () => {
        const view = new DataView(encodeCampInteract(42, 3, 6));

        expect(view.getInt32(0, true)).toBe(42);
        expect(view.getInt32(4, true)).toBe(3);
        expect(view.getInt32(8, true)).toBe(6);
    });

    it('encodes a troop send packet and clamps the troop list', () => {
        // ceci vérifie la borne dure de cinquante troupes
        const troopIds = Array.from({ length: 60 }, (_, i) => i + 1);
        const view = new DataView(encodeCampSendTroops(5, 8, 2, 1, troopIds));

        expect(view.getInt32(0, true)).toBe(5);
        expect(view.getInt32(4, true)).toBe(8);
        expect(view.getInt32(8, true)).toBe(2);
        expect(view.getInt32(12, true)).toBe(1);
        expect(view.getInt32(16, true)).toBe(50);
        expect(view.getInt32(20, true)).toBe(1);
        expect(view.getInt32(20 + 49 * 4, true)).toBe(50);
    });

    it('encodes custom lobby biome percentages', () => {
        const buffer = encodeLobbyCreate(1, 50, 30, 4, true, 1, 2, [10, 20, 30, 40]);
        const view = new DataView(buffer);

        expect(buffer.byteLength).toBe(100);
        expect(view.getInt32(0, true)).toBe(1);
        expect(view.getInt32(16, true)).toBe(1);
        expect(view.getInt32(28, true)).toBe(4);
        expect(view.getInt32(32, true)).toBe(10);
        expect(view.getInt32(36, true)).toBe(20);
        expect(view.getInt32(40, true)).toBe(30);
        expect(view.getInt32(44, true)).toBe(40);
        expect(view.getInt32(96, true)).toBe(0);
    });

    it('encodes unranked lobby create without biome percentages', () => {
        const buffer = encodeLobbyCreate(1, 50, 30, 4, true, 1, 2);
        const view = new DataView(buffer);

        expect(buffer.byteLength).toBe(32);
        expect(view.getInt32(28, true)).toBe(0);
    });

    it('encodes ranked lobby create without biome percentages', () => {
        const buffer = encodeLobbyCreate(1, 50, 30, 4, true, 0, 1, [], 'ranked');
        const view = new DataView(buffer);

        expect(buffer.byteLength).toBe(32);
        expect(view.getInt32(28, true)).toBe(1);
    });

    it('dispatches parseMessageData to the right parser', () => {
        const buffer = new ArrayBuffer(16);
        const view = new DataView(buffer);
        view.setInt32(0, 11, true);
        view.setInt32(4, 22, true);
        view.setInt32(8, 33, true);
        view.setInt32(12, 44, true);

        expect(parseMessageData(MessageType.S2C_MAP_CONFIG, buffer)).toEqual({
            seed: 11,
            radius: 22,
            islandCount: 33,
            tileCount: 44,
        });
        expect(parseMessageData(MessageType.S2C_START_LOAD, undefined)).toEqual({});
    });
});
