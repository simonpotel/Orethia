import type { EntityState } from "@/network/client/messageTypes";

let nextId = 1;

function createEntity(
    x: number, y: number, z: number,
    rotX: number, rotY: number, rotZ: number,
    scale: number, animId: number, modelPath: string
): EntityState {
    return {
        id: nextId++,
        x, y, z,
        rotX, rotY, rotZ,
        scale,
        animId,
        destX: x, destY: y, destZ: z,
        velX: 0, velY: 0, velZ: 0,
        finalAnimId: animId,
        modelPath
    };
}

function createCamp(cx: number, cy: number, cz: number, entities: EntityState[]) {
    entities.push(createEntity(cx - 13.0, cy + 2.0, cz + 7.0, 0.0, 0.0, 0.0, 4.0, 0, "Campfire (1).glb"));
    entities.push(createEntity(cx + 17.5, cy + 0.2, cz + 4.5, 0.0, -1.0, 0.0, 1.3, 0, "Tent.glb"));
    entities.push(createEntity(cx - 2.5, cy + 0.1, cz + 5.0, 0.0, 0.0, 0.0, 8.0, 0, "Rocks.glb"));
    entities.push(createEntity(cx - 15.5, cy + 0.1, cz + 16.0, 0.0, -1.6, 0.0, 10.9, 0, "Rocks.glb"));
    entities.push(createEntity(cx - 11.5, cy + 0.1, cz - 5.0, 0.0, -3.2, 0.0, 9.4, 0, "Rocks.glb"));
    entities.push(createEntity(cx + 12.0, cy + 0.1, cz - 7.5, 0.0, -1.2, 0.0, 8.0, 0, "Rocks.glb"));
    entities.push(createEntity(cx - 24.0, cy, cz + 9.0, 0.0, 0.0, 0.0, 6.0, 0, "Wood Log with Moss.glb"));
    entities.push(createEntity(cx - 5.5, cy, cz - 4.5, 0.0, 0.0, 0.0, 0.1, 0, "Tree.glb"));
    entities.push(createEntity(cx + 0.0, cy + 0.2, cz + 1.5, 0.0, 0.0, 0.0, 1.0, 0, "Flower Group.glb"));
    entities.push(createEntity(cx - 6.5, cy + 0.2, cz + 17.0, 0.0, 0.0, 0.0, 1.3, 0, "Flower Group.glb"));
    entities.push(createEntity(cx + 21.0, cy + 0.2, cz + 14.5, 0.0, 0.2, 0.0, 1.4, 0, "Flower Group.glb"));
    entities.push(createEntity(cx - 1.5, cy + 0.3, cz - 4.0, 0.0, 0.0, 0.0, 10.0, 0, "Mushroom (1).glb"));

    const offsets = [
        { x: -5, z: 5 },
        { x: 10, z: -10 },
        { x: -12, z: -8 },
        { x: 8, z: 12 },
        { x: 0, z: -14 }
    ];

    for (let i = 0; i < 5; i++) {
        const off = offsets[i];
        entities.push(createEntity(
            cx + off.x, cy, cz + off.z,
            0.0, (i * 72) * (Math.PI / 180), 0.0,
            6.0, 4, "Adventurer (1).glb"
        ));
    }
}

export function getDefaultWorldEntities(): EntityState[] {
    nextId = 1;
    const entities: EntityState[] = [];


    createCamp(0.0, 8.0, 0.0, entities);

    createCamp(0.0, 8.0, -140.0, entities);

    createCamp(0.0, 8.0, 140.0, entities);

    createCamp(-140.0, 8.0, 0.0, entities);

    createCamp(140.0, 8.0, 0.0, entities);

    return entities;
}
