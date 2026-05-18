import { campBoundsStore } from '@/store/campBoundsStore';

function makeEntity(id: number, x: number, z: number) {
    return [
        id,
        {
            id,
            x,
            y: 0,
            z,
            rotX: 0,
            rotY: 0,
            rotZ: 0,
            scale: 1,
            animId: 0,
            destX: x,
            destY: 0,
            destZ: z,
            velX: 0,
            velY: 0,
            velZ: 0,
            finalAnimId: 0,
            modelPath: 'model',
            collision: false,
            bbHalfX: 0,
            bbHalfY: 0,
            bbHalfZ: 0,
        },
    ] as const;
}

describe('campBoundsStore', () => {
    beforeEach(() => {
        campBoundsStore.update(new Map(), new Map());
    });

    afterEach(() => {
        campBoundsStore.update(new Map(), new Map());
    });

    it('computes bounds with padding for camp members', () => {
        // ceci vérifie le calcul géométrique principal
        const camps = new Map([[7, { troopIds: [1], otherIds: [2] }]]);
        const entities = new Map([
            makeEntity(1, 10, 20),
            makeEntity(2, 14, 26),
        ]);

        campBoundsStore.update(camps, entities as any);

        expect(campBoundsStore.getSnapshot()).toEqual([
            {
                campId: 7,
                minX: 8,
                maxX: 16,
                minZ: 18,
                maxZ: 28,
                centerX: 12,
                centerZ: 23,
                memberCount: 2,
            },
        ]);
    });

    it('removes a camp when it has no members', () => {
        const camps = new Map([[4, { troopIds: [1], otherIds: [] }]]);
        const entities = new Map([makeEntity(1, 2, 3)]);

        campBoundsStore.update(camps, entities as any);
        campBoundsStore.update(new Map([[4, { troopIds: [], otherIds: [] }]]), entities as any);

        expect(campBoundsStore.getSnapshot()).toEqual([]);
    });

    it('ignores missing entities and drops empty bounds', () => {
        const camps = new Map([[5, { troopIds: [10], otherIds: [11] }]]);

        campBoundsStore.update(camps, new Map([[10, makeEntity(10, 1, 1)[1]]] as any) as any);

        expect(campBoundsStore.getSnapshot()).toEqual([
            expect.objectContaining({ campId: 5, memberCount: 1 }),
        ]);

        campBoundsStore.update(camps, new Map());
        expect(campBoundsStore.getSnapshot()).toEqual([]);
    });

    it('does not notify listeners when the snapshot is unchanged', () => {
        // ceci évite des notifications inutiles
        const camps = new Map([[8, { troopIds: [1], otherIds: [] }]]);
        const entities = new Map([makeEntity(1, 6, 9)]);
        let notifyCount = 0;
        const unsubscribe = campBoundsStore.subscribe(() => {
            notifyCount++;
        });

        campBoundsStore.update(camps, entities as any);
        campBoundsStore.update(camps, entities as any);

        unsubscribe();
        expect(notifyCount).toBe(1);
    });
});
