export type ProfileAvatarColor = 'blue' | 'green' | 'orange' | 'purple';

export interface ProfileAvatarOption {
    path: string;
    name: string;
    color: ProfileAvatarColor;
    price: number;
}

export const DEFAULT_PROFILE_AVATAR = '/avatars/Viking-blue.webp';
export const AVATAR_PRICE_BY_COLOR: Record<ProfileAvatarColor, number> = {
    blue: 150,
    green: 250,
    orange: 400,
    purple: 600,
};

function avatar(path: string, name: string, color: ProfileAvatarColor, price = AVATAR_PRICE_BY_COLOR[color]): ProfileAvatarOption {
    return {
        path,
        name,
        color,
        price: path === DEFAULT_PROFILE_AVATAR ? 0 : price,
    };
}

export const PROFILE_AVATARS: ProfileAvatarOption[] = [
    avatar('/avatars/Viking-blue.webp', 'Viking', 'blue'),
    avatar('/avatars/Viking-green.webp', 'Viking', 'green'),
    avatar('/avatars/Viking-orange.webp', 'Viking', 'orange'),
    avatar('/avatars/Viking-purple.webp', 'Viking', 'purple'),
    avatar('/avatars/AntiArmor-blue.webp', 'AntiArmor', 'blue'),
    avatar('/avatars/AntiArmor-green.webp', 'AntiArmor', 'green'),
    avatar('/avatars/AntiArmor-orange.webp', 'AntiArmor', 'orange'),
    avatar('/avatars/AntiArmor-purple.webp', 'AntiArmor', 'purple'),
    avatar('/avatars/Archer-blue.webp', 'Archer', 'blue'),
    avatar('/avatars/Archer-green.webp', 'Archer', 'green'),
    avatar('/avatars/Archer-orange.webp', 'Archer', 'orange'),
    avatar('/avatars/Archer-purple.webp', 'Archer', 'purple'),
    avatar('/avatars/destroyer-blue.webp', 'Destroyer', 'blue'),
    avatar('/avatars/destroyer-green.webp', 'Destroyer', 'green'),
    avatar('/avatars/destroyer-orange.webp', 'Destroyer', 'orange'),
    avatar('/avatars/destroyer-purple.webp', 'Destroyer', 'purple'),
    avatar('/avatars/frigates-blue.webp', 'Frigates', 'blue'),
    avatar('/avatars/frigates-green.webp', 'Frigates', 'green'),
    avatar('/avatars/frigates-orange.webp', 'Frigates', 'orange'),
    avatar('/avatars/frigates-purple.webp', 'Frigates', 'purple'),
    avatar('/avatars/Healer-blue.webp', 'Healer', 'blue'),
    avatar('/avatars/Healer-green.webp', 'Healer', 'green'),
    avatar('/avatars/Healer-orange.webp', 'Healer', 'orange'),
    avatar('/avatars/Healer-purple.webp', 'Healer', 'purple'),
    avatar('/avatars/Morter-blue.webp', 'Morter', 'blue'),
    avatar('/avatars/Morter-green.webp', 'Morter', 'green'),
    avatar('/avatars/Morter-orange.webp', 'Morter', 'orange'),
    avatar('/avatars/Morter-purple.webp', 'Morter', 'purple'),
    avatar('/avatars/Support-blue.webp', 'Support', 'blue'),
    avatar('/avatars/Support-green.webp', 'Support', 'green'),
    avatar('/avatars/Support-orange.webp', 'Support', 'orange'),
    avatar('/avatars/Support-purple.webp', 'Support', 'purple'),
    avatar('/avatars/Tank-blue.webp', 'Tank', 'blue'),
    avatar('/avatars/Tank-green.webp', 'Tank', 'green'),
    avatar('/avatars/Tank-orange.webp', 'Tank', 'orange'),
    avatar('/avatars/Tank-purple.webp', 'Tank', 'purple'),
    avatar('/avatars/Transport-blue.webp', 'Transport', 'blue'),
    avatar('/avatars/Transport-vert.webp', 'Transport', 'green'),
    avatar('/avatars/Transport-orange.webp', 'Transport', 'orange'),
    avatar('/avatars/Transport-purple.webp', 'Transport', 'purple'),
];

export const AVATAR_COLOR_STYLES: Record<ProfileAvatarColor, string> = {
    blue: '#60a5fa',
    green: '#4ade80',
    orange: '#fb923c',
    purple: '#c084fc',
};

export function getProfileAvatarPrice(path: string): number {
    return PROFILE_AVATARS.find((avatarOption) => avatarOption.path === path)?.price ?? 0;
}
