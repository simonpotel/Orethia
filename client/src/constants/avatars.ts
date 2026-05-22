export type ProfileAvatarColor = 'blue' | 'green' | 'orange' | 'purple';
export type ProfileAvatarName =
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

export interface ProfileAvatarOption {
    path: string;
    name: string;
    color: ProfileAvatarColor;
    price: number;
}

export const AVATAR_PRICE_BY_COLOR: Record<ProfileAvatarColor, number> = {
    blue: 150,
    green: 250,
    orange: 400,
    purple: 600,
};

const AVATAR_NAMES: ProfileAvatarName[] = [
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
const AVATAR_COLORS: ProfileAvatarColor[] = ['blue', 'green', 'orange', 'purple'];
const AVATAR_FILE_PREFIX: Record<ProfileAvatarName, string> = {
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

export function getProfileAvatarPath(name: ProfileAvatarName, color: ProfileAvatarColor): string {
    const suffix = name === 'Transport' && color === 'green' ? 'vert' : color;
    return `/avatars/${AVATAR_FILE_PREFIX[name]}-${suffix}.webp`;
}

export const DEFAULT_PROFILE_AVATAR = getProfileAvatarPath('Viking', 'blue');

function profileAvatar(name: ProfileAvatarName, color: ProfileAvatarColor): ProfileAvatarOption {
    const path = getProfileAvatarPath(name, color);
    return {
        path,
        name,
        color,
        price: path === DEFAULT_PROFILE_AVATAR ? 0 : AVATAR_PRICE_BY_COLOR[color],
    };
}

export const LOCAL_PROFILE_AVATAR_CATALOG: ProfileAvatarOption[] = AVATAR_NAMES.flatMap((name) =>
    AVATAR_COLORS.map((color) => profileAvatar(name, color))
);

export function getProfileAvatarPrice(path: string): number {
    if (path === DEFAULT_PROFILE_AVATAR) return 0;
    const match = path.match(/-(blue|green|orange|purple|vert)\.webp$/);
    if (!match) return 0;
    const color = match[1] === 'vert' ? 'green' : match[1];
    return AVATAR_PRICE_BY_COLOR[color as ProfileAvatarColor] ?? 0;
}
