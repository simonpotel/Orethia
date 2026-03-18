import type { EntityState } from '@/network/client/messageTypes';
import { getModelRuntimeHalfExtents } from '@/network/client/runtimeHitboxMetrics';

export interface ResolvedHitboxHalfExtents {
    halfX: number;
    halfZ: number;
    source: 'runtime' | 'entity';
}

export interface ResolvedHitboxHalfExtents3D extends ResolvedHitboxHalfExtents {
    halfY: number;
}

export function resolveEntityHitboxHalfExtents(entity: EntityState): ResolvedHitboxHalfExtents {
    const entityScale = Math.max(entity.scale, 0.01);
    const runtimeModel = getModelRuntimeHalfExtents(entity.modelPath);
    const runtimeModelHalfX = runtimeModel ? runtimeModel.halfX * entityScale : 0;
    const runtimeModelHalfZ = runtimeModel ? runtimeModel.halfZ * entityScale : 0;
    const runtimeAnim = runtimeModel?.animations?.[String(entity.animId)];
    const runtimeAnimHalfX = runtimeAnim ? runtimeAnim.halfX * entityScale : 0;
    const runtimeAnimHalfZ = runtimeAnim ? runtimeAnim.halfZ * entityScale : 0;

    if (runtimeAnimHalfX > 0 && runtimeAnimHalfZ > 0) {
        return {
            halfX: runtimeAnimHalfX,
            halfZ: runtimeAnimHalfZ,
            source: 'runtime',
        };
    }

    // Priorité à la hitbox runtime venant du serveur pour coller exactement à l'in-game.
    // On ne dépend pas du flag collision pour éviter les fallbacks incohérents (ex: états KO).
    if (entity.bbHalfX > 0 && entity.bbHalfZ > 0) {
        return {
            // Les valeurs runtime sont déjà celles utilisées par la simulation serveur.
            halfX: entity.bbHalfX,
            halfZ: entity.bbHalfZ,
            source: 'entity',
        };
    }

    if (runtimeModelHalfX > 0 && runtimeModelHalfZ > 0) {
        return {
            halfX: runtimeModelHalfX,
            halfZ: runtimeModelHalfZ,
            source: 'runtime',
        };
    }

    return {
        // Comportement historique conservé pour compatibilité.
        halfX: entity.bbHalfX * entityScale,
        halfZ: entity.bbHalfZ * entityScale,
        source: 'entity',
    };
}

export function resolveEntityHitboxHalfExtents3D(entity: EntityState): ResolvedHitboxHalfExtents3D {
    const flat = resolveEntityHitboxHalfExtents(entity);
    const entityScale = Math.max(entity.scale, 0.01);

    const runtimeModel = getModelRuntimeHalfExtents(entity.modelPath);
    const runtimeAnim = runtimeModel?.animations?.[String(entity.animId)];
    const runtimeAnimHalfY = runtimeAnim?.halfY ? runtimeAnim.halfY * entityScale : 0;
    const runtimeHalfY = runtimeModel ? runtimeModel.halfY * entityScale : 0;

    if (runtimeAnimHalfY > 0) {
        return {
            ...flat,
            halfY: runtimeAnimHalfY,
        };
    }

    if (runtimeHalfY > 0) {
        return {
            ...flat,
            halfY: runtimeHalfY,
        };
    }

    const fallbackHalfY = Math.max(flat.halfX, flat.halfZ);
    return {
        ...flat,
        halfY: fallbackHalfY,
    };
}
