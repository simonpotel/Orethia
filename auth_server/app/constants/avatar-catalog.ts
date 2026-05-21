export const DEFAULT_AVATAR = '/avatars/Viking-blue.webp';
export const DEFAULT_STARTING_COINS = 0;
export type AvatarColor = 'blue' | 'green' | 'orange' | 'purple';

export const AVATAR_PRICE_BY_COLOR: Record<AvatarColor, number> = {
    blue: 150,
    green: 250,
    orange: 400,
    purple: 600,
};

interface AvatarCatalogEntry {
    path: string;
    price: number;
}

function avatar(path: string, color: AvatarColor, price = AVATAR_PRICE_BY_COLOR[color]): AvatarCatalogEntry {
    return { path, price: path === DEFAULT_AVATAR ? 0 : price };
}

export const AVATAR_CATALOG: AvatarCatalogEntry[] = [
    avatar('/avatars/Viking-blue.webp', 'blue'),
    avatar('/avatars/Viking-green.webp', 'green'),
    avatar('/avatars/Viking-orange.webp', 'orange'),
    avatar('/avatars/Viking-purple.webp', 'purple'),
    avatar('/avatars/AntiArmor-blue.webp', 'blue'),
    avatar('/avatars/AntiArmor-green.webp', 'green'),
    avatar('/avatars/AntiArmor-orange.webp', 'orange'),
    avatar('/avatars/AntiArmor-purple.webp', 'purple'),
    avatar('/avatars/Archer-blue.webp', 'blue'),
    avatar('/avatars/Archer-green.webp', 'green'),
    avatar('/avatars/Archer-orange.webp', 'orange'),
    avatar('/avatars/Archer-purple.webp', 'purple'),
    avatar('/avatars/destroyer-blue.webp', 'blue'),
    avatar('/avatars/destroyer-green.webp', 'green'),
    avatar('/avatars/destroyer-orange.webp', 'orange'),
    avatar('/avatars/destroyer-purple.webp', 'purple'),
    avatar('/avatars/frigates-blue.webp', 'blue'),
    avatar('/avatars/frigates-green.webp', 'green'),
    avatar('/avatars/frigates-orange.webp', 'orange'),
    avatar('/avatars/frigates-purple.webp', 'purple'),
    avatar('/avatars/Healer-blue.webp', 'blue'),
    avatar('/avatars/Healer-green.webp', 'green'),
    avatar('/avatars/Healer-orange.webp', 'orange'),
    avatar('/avatars/Healer-purple.webp', 'purple'),
    avatar('/avatars/Morter-blue.webp', 'blue'),
    avatar('/avatars/Morter-green.webp', 'green'),
    avatar('/avatars/Morter-orange.webp', 'orange'),
    avatar('/avatars/Morter-purple.webp', 'purple'),
    avatar('/avatars/Support-blue.webp', 'blue'),
    avatar('/avatars/Support-green.webp', 'green'),
    avatar('/avatars/Support-orange.webp', 'orange'),
    avatar('/avatars/Support-purple.webp', 'purple'),
    avatar('/avatars/Tank-blue.webp', 'blue'),
    avatar('/avatars/Tank-green.webp', 'green'),
    avatar('/avatars/Tank-orange.webp', 'orange'),
    avatar('/avatars/Tank-purple.webp', 'purple'),
    avatar('/avatars/Transport-blue.webp', 'blue'),
    avatar('/avatars/Transport-vert.webp', 'green'),
    avatar('/avatars/Transport-orange.webp', 'orange'),
    avatar('/avatars/Transport-purple.webp', 'purple'),
];

const AVATAR_PRICES = new Map<string, number>(AVATAR_CATALOG.map((entry) => [entry.path, entry.price]));

export function isKnownAvatar(avatar: string): boolean {
    return AVATAR_PRICES.has(avatar);
}

export function getAvatarPrice(avatar: string): number {
    return AVATAR_PRICES.get(avatar) ?? 0;
}
