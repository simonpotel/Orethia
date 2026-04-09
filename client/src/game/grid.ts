import type { PacketMapTile } from '@/network/client/messageTypes';

export type Axial = { q: number; r: number };

export const DEFAULT_HEX_SIZE = 1.12;

export const CAMP_ZONE_SCALE = 2;

export const HEX_OVERLAY_Y_ALIGN = Math.PI / 6;

export function generateAxialCoords(radius: number): Axial[] {
    const out: Axial[] = [];
    for (let q = -radius; q <= radius; q++) {
        const rMin = Math.max(-radius, -q - radius);
        const rMax = Math.min(radius, -q + radius);
        for (let r = rMin; r <= rMax; r++) {
            out.push({ q, r });
        }
    }
    return out;
}

export function axialToWorld({ q, r }: Axial, size: number): { x: number; z: number } {
    const x = size * Math.sqrt(3) * (q + r / 2);
    const z = size * 1.5 * r;
    return { x, z };
}

function axialRound(q: number, r: number): Axial {
    const s = -q - r;
    let rq = Math.round(q);
    let rr = Math.round(r);
    let rs = Math.round(s);
    const qDiff = Math.abs(rq - q);
    const rDiff = Math.abs(rr - r);
    const sDiff = Math.abs(rs - s);
    if (qDiff > rDiff && qDiff > sDiff) {
        rq = -rr - rs;
    } else if (rDiff > sDiff) {
        rr = -rq - rs;
    } else {
        rs = -rq - rr;
    }
    return { q: rq, r: rr };
}

export function worldToAxial(x: number, z: number, size = DEFAULT_HEX_SIZE): Axial {
    const q = (Math.sqrt(3) / 3 * x - (1 / 3) * z) / size;
    const r = ((2 / 3) * z) / size;
    return axialRound(q, r);
}

export function snapWorldToHexCenter(
    x: number,
    z: number,
    size = DEFAULT_HEX_SIZE
): { x: number; z: number; axial: Axial } {
    const axial = worldToAxial(x, z, size);
    const { x: cx, z: cz } = axialToWorld(axial, size);
    return { x: cx, z: cz, axial };
}

function buildLevelMap(mapTiles: PacketMapTile[] | undefined): Map<string, number> {
    const m = new Map<string, number>();
    if (!mapTiles) return m;
    for (const t of mapTiles) {
        m.set(`${t.q},${t.r}`, t.level);
    }
    return m;
}

export function getGroundYAtAxial(
    axial: Axial,
    mapTiles: PacketMapTile[] | undefined,
    terrainBaseY = -1,
    campYOffset = 0.06
): number {
    const levelByCoord = buildLevelMap(mapTiles);
    const level = levelByCoord.get(`${axial.q},${axial.r}`) ?? 0;
    return terrainBaseY + level * 0.5 + campYOffset;
}

export function getCampGroundY(
    campX: number,
    campZ: number,
    mapTiles: PacketMapTile[] | undefined,
    terrainBaseY = -1,
    campYOffset = 0.06
): number {
    const axial = worldToAxial(campX, campZ, DEFAULT_HEX_SIZE);
    return getGroundYAtAxial(axial, mapTiles, terrainBaseY, campYOffset);
}
