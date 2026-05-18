import { MessageType } from '@/network/client/messageTypes';
import { collectPendingMapTiles } from '@/store/mapBatching';

describe('collectPendingMapTiles', () => {
    it('keeps all map tiles when no config is present', () => {
        // ceci vérifie le chemin simple sans reset
        const updates = [
            { type: MessageType.S2C_MAP_TILE, payload: { q: 0, r: 0, rotation: 0, level: 0, mesh: 'hex_grass' } },
            { type: MessageType.S2C_MAP_TILE, payload: { q: 1, r: 0, rotation: 0, level: 0, mesh: 'hex_grass' } }
        ];

        expect(collectPendingMapTiles(updates)).toEqual({
            resetQueue: false,
            tiles: [
                { q: 0, r: 0, rotation: 0, level: 0, mesh: 'hex_grass' },
                { q: 1, r: 0, rotation: 0, level: 0, mesh: 'hex_grass' }
            ]
        });
    });

    it('drops tiles from the previous map and keeps only tiles after the latest config', () => {
        // ceci vérifie que l’ancienne map est bien oubliée
        const updates = [
            { type: MessageType.S2C_MAP_TILE, payload: { q: -2, r: 0, rotation: 0, level: 0, mesh: 'hex_grass' } },
            { type: MessageType.S2C_MAP_CONFIG, payload: { seed: 1, radius: 20, waterPercent: 10 } },
            { type: MessageType.S2C_MAP_TILE, payload: { q: 0, r: 0, rotation: 0, level: 0, mesh: 'hex_grass' } },
            { type: MessageType.S2C_MAP_TILE, payload: { q: 1, r: -1, rotation: 1, level: 0, mesh: 'hex_coast_A' } }
        ];

        expect(collectPendingMapTiles(updates)).toEqual({
            resetQueue: true,
            tiles: [
                { q: 0, r: 0, rotation: 0, level: 0, mesh: 'hex_grass' },
                { q: 1, r: -1, rotation: 1, level: 0, mesh: 'hex_coast_A' }
            ]
        });
    });
});
