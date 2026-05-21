export type ProfileAvatarColor = 'blue' | 'green' | 'orange' | 'purple';

export interface ProfileAvatarOption {
    path: string;
    name: string;
    color: ProfileAvatarColor;
}

export const DEFAULT_PROFILE_AVATAR = '/avatars/Viking-blue.webp';

export const PROFILE_AVATARS: ProfileAvatarOption[] = [
    { name: 'AntiArmor', color: 'blue', path: '/avatars/AntiArmor-blue.webp' },
    { name: 'AntiArmor', color: 'green', path: '/avatars/AntiArmor-green.webp' },
    { name: 'AntiArmor', color: 'orange', path: '/avatars/AntiArmor-orange.webp' },
    { name: 'AntiArmor', color: 'purple', path: '/avatars/AntiArmor-purple.webp' },
    { name: 'Archer', color: 'blue', path: '/avatars/Archer-blue.webp' },
    { name: 'Archer', color: 'green', path: '/avatars/Archer-green.webp' },
    { name: 'Archer', color: 'orange', path: '/avatars/Archer-orange.webp' },
    { name: 'Archer', color: 'purple', path: '/avatars/Archer-purple.webp' },
    { name: 'Destroyer', color: 'blue', path: '/avatars/destroyer-blue.webp' },
    { name: 'Destroyer', color: 'green', path: '/avatars/destroyer-green.webp' },
    { name: 'Destroyer', color: 'orange', path: '/avatars/destroyer-orange.webp' },
    { name: 'Destroyer', color: 'purple', path: '/avatars/destroyer-purple.webp' },
    { name: 'Frigates', color: 'blue', path: '/avatars/frigates-blue.webp' },
    { name: 'Frigates', color: 'green', path: '/avatars/frigates-green.webp' },
    { name: 'Frigates', color: 'orange', path: '/avatars/frigates-orange.webp' },
    { name: 'Frigates', color: 'purple', path: '/avatars/frigates-purple.webp' },
    { name: 'Healer', color: 'blue', path: '/avatars/Healer-blue.webp' },
    { name: 'Healer', color: 'green', path: '/avatars/Healer-green.webp' },
    { name: 'Healer', color: 'orange', path: '/avatars/Healer-orange.webp' },
    { name: 'Healer', color: 'purple', path: '/avatars/Healer-purple.webp' },
    { name: 'Morter', color: 'blue', path: '/avatars/Morter-blue.webp' },
    { name: 'Morter', color: 'green', path: '/avatars/Morter-green.webp' },
    { name: 'Morter', color: 'orange', path: '/avatars/Morter-orange.webp' },
    { name: 'Morter', color: 'purple', path: '/avatars/Morter-purple.webp' },
    { name: 'Support', color: 'blue', path: '/avatars/Support-blue.webp' },
    { name: 'Support', color: 'green', path: '/avatars/Support-green.webp' },
    { name: 'Support', color: 'orange', path: '/avatars/Support-orange.webp' },
    { name: 'Support', color: 'purple', path: '/avatars/Support-purple.webp' },
    { name: 'Tank', color: 'blue', path: '/avatars/Tank-blue.webp' },
    { name: 'Tank', color: 'green', path: '/avatars/Tank-green.webp' },
    { name: 'Tank', color: 'orange', path: '/avatars/Tank-orange.webp' },
    { name: 'Tank', color: 'purple', path: '/avatars/Tank-purple.webp' },
    { name: 'Transport', color: 'blue', path: '/avatars/Transport-blue.webp' },
    { name: 'Transport', color: 'green', path: '/avatars/Transport-vert.webp' },
    { name: 'Transport', color: 'orange', path: '/avatars/Transport-orange.webp' },
    { name: 'Transport', color: 'purple', path: '/avatars/Transport-purple.webp' },
    { name: 'Viking', color: 'blue', path: '/avatars/Viking-blue.webp' },
    { name: 'Viking', color: 'green', path: '/avatars/Viking-green.webp' },
    { name: 'Viking', color: 'orange', path: '/avatars/Viking-orange.webp' },
    { name: 'Viking', color: 'purple', path: '/avatars/Viking-purple.webp' },
];

export const AVATAR_COLOR_STYLES: Record<ProfileAvatarColor, string> = {
    blue: '#60a5fa',
    green: '#4ade80',
    orange: '#fb923c',
    purple: '#c084fc',
};
