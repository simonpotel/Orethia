import { TroopType } from '@/network/client/messageTypes';

const UI_WEBP_ASSETS = new Set([
    'Beer',
    'Boat',
    'Gold',
    'Heart',
    'House',
    'Morter',
    'Shield',
    'Support',
    'Sword',
    'Tree',
]);

type UiExtensionMode = 'auto' | 'png' | 'webp';

export function uiAsset(baseName: string, mode: UiExtensionMode = 'auto') {
    // on préfère webp quand il existe déjà, sinon on garde le png.
    const ext = mode === 'auto'
        ? (UI_WEBP_ASSETS.has(baseName) ? 'webp' : 'png')
        : mode;

    return `/ui/${baseName}.${ext}`;
}

export function troopAsset(troopType: number) {
    switch (troopType) {
        case TroopType.VIKING:
            return uiAsset('Axe');
        case TroopType.SUPPORT:
            return uiAsset('Support');
        case TroopType.HEALER:
            return uiAsset('Healer');
        case TroopType.ARCHER:
            return uiAsset('Bow');
        case TroopType.TANK:
            return uiAsset('Shield');
        case TroopType.ANTI_ARMOR:
            return uiAsset('Sword');
        case TroopType.MORTER:
            return uiAsset('Morter');
        default:
            return uiAsset('Sword');
    }
}
