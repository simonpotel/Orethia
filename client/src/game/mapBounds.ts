import type { PacketMapTile } from '@/network/client/messageTypes';
import { axialToWorld, DEFAULT_HEX_SIZE } from '@/game/grid';

export interface WorldMapBounds {
    minX: number;
    maxX: number;
    minZ: number;
    maxZ: number;
    centerX: number;
    centerZ: number;
    width: number;
    depth: number;
}

export const FALLBACK_MAP_BOUNDS: WorldMapBounds = {
    minX: -120,
    maxX: 120,
    minZ: -120,
    maxZ: 120,
    centerX: 0,
    centerZ: 0,
    width: 240,
    depth: 240,
};

export function getMapBoundsFromTiles(
    tiles: PacketMapTile[] | undefined,
    padding = 40,
    includeWater = true,
): WorldMapBounds {
    if (!tiles || tiles.length === 0) return FALLBACK_MAP_BOUNDS;

    let minX = Infinity;
    let maxX = -Infinity;
    let minZ = Infinity;
    let maxZ = -Infinity;
    const tilePad = DEFAULT_HEX_SIZE * 2 + padding;
    let counted = 0;

    for (const tile of tiles) {
        if (!includeWater && tile.mesh === 'hex_water') continue;

        const { x, z } = axialToWorld({ q: tile.q, r: tile.r }, DEFAULT_HEX_SIZE);
        minX = Math.min(minX, x);
        maxX = Math.max(maxX, x);
        minZ = Math.min(minZ, z);
        maxZ = Math.max(maxZ, z);
        counted++;
    }

    if (counted === 0 && !includeWater) return getMapBoundsFromTiles(tiles, padding, true);

    if (!Number.isFinite(minX) || !Number.isFinite(maxX) || !Number.isFinite(minZ) || !Number.isFinite(maxZ)) {
        return FALLBACK_MAP_BOUNDS;
    }

    minX -= tilePad;
    maxX += tilePad;
    minZ -= tilePad;
    maxZ += tilePad;

    return {
        minX,
        maxX,
        minZ,
        maxZ,
        centerX: (minX + maxX) / 2,
        centerZ: (minZ + maxZ) / 2,
        width: maxX - minX,
        depth: maxZ - minZ,
    };
}
