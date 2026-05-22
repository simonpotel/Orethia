export const DEFAULT_AVATAR = '/avatars/Viking-blue.webp';
export const DEFAULT_STARTING_COINS = 0;
export type AvatarColor = 'blue' | 'green' | 'orange' | 'purple';
type AvatarName =
    | 'Viking'
    | 'AntiArmor'
    | 'Archer'
    | 'Destroyer'
    | 'Frigates'
    | 'Healer'
    | 'Morter'
    | 'Support'
    | 'Tank'
    | 'Transport';

export const AVATAR_PRICE_BY_COLOR: Record<AvatarColor, number> = {
    blue: 150,
    green: 250,
    orange: 400,
    purple: 600,
};

export interface AvatarCatalogEntry {
    path: string;
    name: string;
    color: AvatarColor;
    price: number;
}

const AVATAR_NAMES: AvatarName[] = [
    'Viking',
    'AntiArmor',
    'Archer',
    'Destroyer',
    'Frigates',
    'Healer',
    'Morter',
    'Support',
    'Tank',
    'Transport',
];
const AVATAR_COLORS: AvatarColor[] = ['blue', 'green', 'orange', 'purple'];
const AVATAR_FILE_PREFIX: Record<AvatarName, string> = {
    Viking: 'Viking',
    AntiArmor: 'AntiArmor',
    Archer: 'Archer',
    Destroyer: 'destroyer',
    Frigates: 'frigates',
    Healer: 'Healer',
    Morter: 'Morter',
    Support: 'Support',
    Tank: 'Tank',
    Transport: 'Transport',
};

function avatarPath(name: AvatarName, color: AvatarColor): string {
    const suffix = name === 'Transport' && color === 'green' ? 'vert' : color;
    return `/avatars/${AVATAR_FILE_PREFIX[name]}-${suffix}.webp`;
}

function avatar(name: AvatarName, color: AvatarColor): AvatarCatalogEntry {
    const path = avatarPath(name, color);
    return {
        path,
        name,
        color,
        price: path === DEFAULT_AVATAR ? 0 : AVATAR_PRICE_BY_COLOR[color],
    };
}

export const AVATAR_CATALOG: AvatarCatalogEntry[] = AVATAR_NAMES.flatMap((name) =>
    AVATAR_COLORS.map((color) => avatar(name, color))
);

const AVATAR_PRICES = new Map<string, number>(AVATAR_CATALOG.map((entry) => [entry.path, entry.price]));

export function isKnownAvatar(avatar: string): boolean {
    return AVATAR_PRICES.has(avatar);
}

export function getAvatarPrice(avatar: string): number {
    return AVATAR_PRICES.get(avatar) ?? 0;
}
