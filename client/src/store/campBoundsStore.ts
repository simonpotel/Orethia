import type { EntityState } from '@/network/client/messageTypes';

export interface CampBounds {
    campId: number;
    minX: number;
    maxX: number;
    minZ: number;
    maxZ: number;
    centerX: number;
    centerZ: number;
    memberCount: number;
}

interface CampData {
    adventurerIds: number[];
    otherIds: number[];
}

const PADDING = 2;
const EPSILON = 0.01;

class CampBoundsStore {
    private bounds: Map<number, CampBounds> = new Map();
    private listeners: Set<() => void> = new Set();
    private cachedSnapshot: CampBounds[] = [];
    private snapshotDirty = false;

    update(camps: Map<number, CampData>, entities: Map<number, EntityState>) {
        let changed = false;
        const processedIds = new Set<number>();

        camps.forEach((data, campId) => {
            processedIds.add(campId);

            const memberIds = data.adventurerIds.concat(data.otherIds);
            if (memberIds.length === 0) {
                if (this.bounds.has(campId)) {
                    this.bounds.delete(campId);
                    changed = true;
                }
                return;
            }

            let minX = Infinity, maxX = -Infinity;
            let minZ = Infinity, maxZ = -Infinity;
            let count = 0;

            for (let i = 0; i < memberIds.length; i++) {
                const ent = entities.get(memberIds[i]);
                if (ent) {
                    const x = ent.x, z = ent.z;
                    if (x < minX) minX = x;
                    if (x > maxX) maxX = x;
                    if (z < minZ) minZ = z;
                    if (z > maxZ) maxZ = z;
                    count++;
                }
            }

            if (count === 0) {
                if (this.bounds.has(campId)) {
                    this.bounds.delete(campId);
                    changed = true;
                }
                return;
            }

            minX -= PADDING;
            maxX += PADDING;
            minZ -= PADDING;
            maxZ += PADDING;

            const existing = this.bounds.get(campId);
            if (existing &&
                Math.abs(existing.minX - minX) < EPSILON &&
                Math.abs(existing.maxX - maxX) < EPSILON &&
                Math.abs(existing.minZ - minZ) < EPSILON &&
                Math.abs(existing.maxZ - maxZ) < EPSILON &&
                existing.memberCount === count) {
                return;
            }

            this.bounds.set(campId, {
                campId,
                minX,
                maxX,
                minZ,
                maxZ,
                centerX: (minX + maxX) / 2,
                centerZ: (minZ + maxZ) / 2,
                memberCount: count
            });
            changed = true;
        });

        this.bounds.forEach((_, campId) => {
            if (!processedIds.has(campId)) {
                this.bounds.delete(campId);
                changed = true;
            }
        });

        if (changed) {
            this.snapshotDirty = true;
            this.notifyListeners();
        }
    }

    getSnapshot = (): CampBounds[] => {
        if (this.snapshotDirty) {
            this.cachedSnapshot = Array.from(this.bounds.values());
            this.snapshotDirty = false;
        }
        return this.cachedSnapshot;
    };

    subscribe = (listener: () => void): (() => void) => {
        this.listeners.add(listener);
        return () => {
            this.listeners.delete(listener);
        };
    };

    private notifyListeners() {
        this.listeners.forEach(l => l());
    }
}

export const campBoundsStore = new CampBoundsStore();

