export interface BiomeInfo {
    id: number;
    name: string;
    nameKey: string;
    color: string;
    texturePath: string;
}

const TERRAIN_TEXTURE_ROOT = '/models/KayKit_Medieval_Hexagon_Pack_1.0_EXTRA/Textures';

// Order must stay aligned with game::world::BiomeId on the server.
export const BIOMES: BiomeInfo[] = [
    {
        id: 0,
        name: 'Plains',
        nameKey: 'biomes.plains',
        color: '#72b84a',
        texturePath: `${TERRAIN_TEXTURE_ROOT}/hexagons_medieval.webp`,
    },
    {
        id: 1,
        name: 'Lush',
        nameKey: 'biomes.lush',
        color: '#13964a',
        texturePath: `${TERRAIN_TEXTURE_ROOT}/hexagons_medieval_Summer.webp`,
    },
    {
        id: 2,
        name: 'Autumn',
        nameKey: 'biomes.autumn',
        color: '#ffb02e',
        texturePath: `${TERRAIN_TEXTURE_ROOT}/hexagons_medieval_Fall.webp`,
    },
    {
        id: 3,
        name: 'Snow',
        nameKey: 'biomes.snow',
        color: '#f3fbff',
        texturePath: `${TERRAIN_TEXTURE_ROOT}/hexagons_medieval_Winter.webp`,
    },
];

export function makeEvenBiomePercentages(count: number): number[] {
    if (count <= 0) return [];

    const base = Math.floor(100 / count);
    const remainder = 100 - base * count;

    return Array.from({ length: count }, (_, index) => base + (index < remainder ? 1 : 0));
}
