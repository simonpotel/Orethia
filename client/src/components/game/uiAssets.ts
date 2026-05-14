import { TroopType } from '@/network/client/messageTypes';

export function uiAsset(baseName: string) {
    return `/ui/${baseName}.webp`;
}

export function troopAsset(troopType: number) {
    switch (troopType) {
        case TroopType.VIKING:    return uiAsset('Axe');
        case TroopType.SUPPORT:   return uiAsset('Support');
        case TroopType.HEALER:    return uiAsset('Healer');
        case TroopType.ARCHER:    return uiAsset('Bow');
        case TroopType.TANK:      return uiAsset('Shield');
        case TroopType.ANTI_ARMOR: return uiAsset('Sword');
        case TroopType.MORTER:    return uiAsset('Morter');
        default:                  return uiAsset('Sword');
    }
}
