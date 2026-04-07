import { MessageType } from '@/network/client/messageTypes';
import type { PacketMapTile } from '@/network/client/messageTypes';

type WorkerUpdate = {
    type: number;
    payload?: unknown;
};

export function collectPendingMapTiles(updates: WorkerUpdate[]): {
    resetQueue: boolean;
    tiles: PacketMapTile[];
} {
    let lastMapConfigIndex = -1;

    for (let i = 0; i < updates.length; i++) {
        if (updates[i].type === MessageType.S2C_MAP_CONFIG) {
            lastMapConfigIndex = i;
        }
    }

    const tiles: PacketMapTile[] = [];
    for (let i = lastMapConfigIndex + 1; i < updates.length; i++) {
        const update = updates[i];
        if (update.type === MessageType.S2C_MAP_TILE) {
            tiles.push(update.payload as PacketMapTile);
        }
    }

    return {
        resetQueue: lastMapConfigIndex >= 0,
        tiles
    };
}
