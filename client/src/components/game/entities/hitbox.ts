import type { EntityState } from '@/network/client/messageTypes';

export interface AnimationHalfExtents {
    halfX: number;
    halfY?: number;
    halfZ: number;
}

export interface ModelHalfExtents {
    halfX: number;
    halfY: number;
    halfZ: number;
    animations?: Record<string, AnimationHalfExtents>;
}

export interface Hitbox3D {
    halfX: number;
    halfY: number;
    halfZ: number;
}

const store = new Map<string, ModelHalfExtents>();

function norm(p: string): string {
    return p.replace(/\\/g, '/');
}

export function setModelHalfExtents(modelPath: string, extents: ModelHalfExtents): void {
    if (
        !Number.isFinite(extents.halfX) || extents.halfX <= 0 ||
        !Number.isFinite(extents.halfY) || extents.halfY <= 0 ||
        !Number.isFinite(extents.halfZ) || extents.halfZ <= 0
    ) return;

    if (extents.animations) {
        for (const key of Object.keys(extents.animations)) {
            const a = extents.animations[key];
            if (!Number.isFinite(a.halfX) || a.halfX <= 0 || !Number.isFinite(a.halfZ) || a.halfZ <= 0) return;
        }
    }

    store.set(norm(modelPath), {
        halfX: extents.halfX,
        halfY: extents.halfY,
        halfZ: extents.halfZ,
        animations: extents.animations,
    });
}

export function resolveHitbox3D(entity: EntityState): Hitbox3D {
    const s = Math.max(entity.scale, 0.01);
    const model = store.get(norm(entity.modelPath));
    const anim = model?.animations?.[String(entity.animId)];

    const animHX = anim ? anim.halfX * s : 0;
    const animHZ = anim ? anim.halfZ * s : 0;
    const animHY = anim?.halfY ? anim.halfY * s : 0;
    const modelHX = model ? model.halfX * s : 0;
    const modelHY = model ? model.halfY * s : 0;
    const modelHZ = model ? model.halfZ * s : 0;

    let halfX: number;
    let halfZ: number;

    if (animHX > 0 && animHZ > 0) {
        halfX = animHX;
        halfZ = animHZ;
    } else if (entity.bbHalfX > 0 && entity.bbHalfZ > 0) {
        halfX = entity.bbHalfX;
        halfZ = entity.bbHalfZ;
    } else if (modelHX > 0 && modelHZ > 0) {
        halfX = modelHX;
        halfZ = modelHZ;
    } else {
        halfX = entity.bbHalfX * s;
        halfZ = entity.bbHalfZ * s;
    }

    let halfY: number;
    if (animHY > 0) halfY = animHY;
    else if (modelHY > 0) halfY = modelHY;
    else halfY = Math.max(halfX, halfZ);

    return { halfX, halfY, halfZ };
}
