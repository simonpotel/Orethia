export interface RuntimeAnimationHalfExtents {
    halfX: number;
    halfY?: number;
    halfZ: number;
}

export interface RuntimeModelHalfExtents {
    halfX: number;
    halfY: number;
    halfZ: number;
    animations?: Record<string, RuntimeAnimationHalfExtents>;
}

const modelHalfExtentsByPath = new Map<string, RuntimeModelHalfExtents>();

function normalizeModelPath(modelPath: string): string {
    return modelPath.replace(/\\/g, '/');
}

export function setModelRuntimeHalfExtents(modelPath: string, extents: RuntimeModelHalfExtents): void {
    if (
        !Number.isFinite(extents.halfX) || extents.halfX <= 0 ||
        !Number.isFinite(extents.halfY) || extents.halfY <= 0 ||
        !Number.isFinite(extents.halfZ) || extents.halfZ <= 0
    ) {
        return;
    }

    if (extents.animations) {
        for (const key of Object.keys(extents.animations)) {
            const anim = extents.animations[key];
            if (
                !Number.isFinite(anim.halfX) || anim.halfX <= 0 ||
                !Number.isFinite(anim.halfZ) || anim.halfZ <= 0
            ) {
                return;
            }
        }
    }

    modelHalfExtentsByPath.set(normalizeModelPath(modelPath), {
        halfX: extents.halfX,
        halfY: extents.halfY,
        halfZ: extents.halfZ,
        animations: extents.animations,
    });
}

export function getModelRuntimeHalfExtents(modelPath: string): RuntimeModelHalfExtents | undefined {
    return modelHalfExtentsByPath.get(normalizeModelPath(modelPath));
}
