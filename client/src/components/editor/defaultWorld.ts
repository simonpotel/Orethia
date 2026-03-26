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
        modelPath,
        collision: false,
        bbHalfX: 0,
        bbHalfY: 0,
        bbHalfZ: 0
    };
}

function createCamp(cx: number, cy: number, cz: number, entities: EntityState[]) {
    entities.push(createEntity(cx - 13.0, cy + 2.0, cz + 7.0, 0.0, 0.0, 0.0, 4.0, 0, "Campfire_1.glb"));
    entities.push(createEntity(cx + 17.5, cy + 0.2, cz + 4.5, 0.0, -1.0, 0.0, 1.3, 0, "Tent.glb"));
    entities.push(createEntity(cx - 2.5, cy + 0.1, cz + 5.0, 0.0, 0.0, 0.0, 8.0, 0, "Rocks.glb"));
    entities.push(createEntity(cx - 15.5, cy + 0.1, cz + 16.0, 0.0, -1.6, 0.0, 10.9, 0, "Rocks.glb"));
    entities.push(createEntity(cx - 11.5, cy + 0.1, cz - 5.0, 0.0, -3.2, 0.0, 9.4, 0, "Rocks.glb"));
    entities.push(createEntity(cx + 12.0, cy + 0.1, cz - 7.5, 0.0, -1.2, 0.0, 8.0, 0, "Rocks.glb"));
    entities.push(createEntity(cx - 24.0, cy, cz + 9.0, 0.0, 0.0, 0.0, 6.0, 0, "Wood_Log_with_Moss.glb"));
    entities.push(createEntity(cx - 5.5, cy, cz - 4.5, 0.0, 0.0, 0.0, 0.1, 0, "Tree.glb"));
    entities.push(createEntity(cx + 0.0, cy + 0.2, cz + 1.5, 0.0, 0.0, 0.0, 1.0, 0, "Flower_Group.glb"));
    entities.push(createEntity(cx - 6.5, cy + 0.2, cz + 17.0, 0.0, 0.0, 0.0, 1.3, 0, "Flower_Group.glb"));
    entities.push(createEntity(cx + 21.0, cy + 0.2, cz + 14.5, 0.0, 0.2, 0.0, 1.4, 0, "Flower_Group.glb"));
    entities.push(createEntity(cx - 1.5, cy + 0.3, cz - 4.0, 0.0, 0.0, 0.0, 10.0, 0, "Mushroom_1.glb"));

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
            6.0, 4, "Adventurer_1.glb"
        ));
    }
}

function createStaticEntities(entities: EntityState[]) {
    entities.push(createEntity(-25.5, 10.0, -11.0, 0.0, 0.0, 0.0, 10.0, -1, "Assets Nature/Rocks/Moss/1 Color/Round_Rocks/Rock_Round_m_11.glb"));
    entities.push(createEntity(-72.5, 5.5, -68.0, 0.0, 0.0, 0.0, 15.0, -1, "Assets Nature/Rocks/Moss/1 Color/Round_Rocks/Rock_Round_m_16.glb"));
    entities.push(createEntity(-61.5, 7.8, 113.0, 0.0, 0.0, 0.0, 4.0, -1, "Assets Nature/Tree/Automn/Stumps/Oak_Stump_01.glb"));
    entities.push(createEntity(-88.5, 10.0, 94.5, 0.0, 0.6, 0.0, 20.0, -1, "Assets Nature/Tree/Automn/Trees/No_Bottoms/Fir_Trees/OneSided/Fir_Tree_OneSided_s_01.glb"));
    entities.push(createEntity(-66.5, 10.0, 128.0, 0.0, 0.6, 0.0, 20.0, -1, "Assets Nature/Tree/Automn/Trees/No_Bottoms/Fir_Trees/OneSided/Fir_Tree_OneSided_s_01.glb"));
    entities.push(createEntity(-72.5, 10.0, 105.5, 0.0, -1.0, 0.0, 20.0, -1, "Assets Nature/Tree/Automn/Trees/No_Bottoms/Fir_Trees/OneSided/Fir_Tree_OneSided_s_01.glb"));
    entities.push(createEntity(-87.0, 10.0, 123.0, 0.0, -0.2, 0.0, 20.0, -1, "Assets Nature/Tree/Automn/Trees/No_Bottoms/Fir_Trees/OneSided/Fir_Tree_OneSided_s_01.glb"));
    entities.push(createEntity(-69.0, 10.0, 87.0, 0.0, 0.0, 0.0, 30.0, -1, "Assets Nature/Tree/Automn/Trees/No_Bottoms/Fir_Trees/OneSided/Fir_Tree_OneSided_s_06.glb"));
    entities.push(createEntity(-93.5, 7.0, -118.0, 0.0, 0.0, 0.0, 3.0, -1, "Assets Nature/Tree/Normal/Trees_Snow/No_Bottoms/Acacia_Trees/Acacia_Tree_NoLeaves_crk_l_Snow_03.glb"));
    entities.push(createEntity(-77.0, 9.0, -127.5, 0.12217303, 0.2, 0.0, 5.0, -1, "Assets Nature/Tree/Normal/Trees_Snow/No_Bottoms/Acacia_Trees/Acacia_Tree_l_Snow_04.glb"));
    entities.push(createEntity(-127.5, 10.0, -114.5, 0.0, 1.2, 0.0, 20.0, -1, "Assets Nature/Tree/Normal/Trees_Snow/No_Bottoms/Apple_Trees/Apple_Tree_s_Snow_03.glb"));
    entities.push(createEntity(-68.0, 10.0, -152.5, 0.0, -0.4, 0.0, 10.0, -1, "Assets Nature/Tree/Normal/Trees_Snow/With_Bottoms/Fir Trees/Fir_Tree_m_Snow_BT_06.glb"));
    entities.push(createEntity(-55.0, 10.0, -122.0, 0.0, 0.8, 0.0, 30.0, -1, "Assets Nature/Tree/Normal/Trees_Snow/With_Bottoms/Fir Trees/Fir_Tree_s_Snow_BT_06.glb"));
    entities.push(createEntity(96.5, -2.6, -178.5, 0.8726645, -2.0, 0.0, 1.0, -1, "Boat.glb"));
    entities.push(createEntity(22.0, 6.3, -234.0, 0.0, 3.2, 0.0, 50.0, -1, "Shipping Port.glb"));
    entities.push(createEntity(18.5, 0.0, 273.0, 0.0, 3.6, 0.0, 8.0, -1, "Ship.glb"));
    entities.push(createEntity(-667.0, -6.0, -163.0, 0.0, 1.4, 0.0, 30.0, -1, "Sail Ship.glb"));
    entities.push(createEntity(-688.0, -6.0, -112.0, 0.0, 1.4, 0.0, 15.0, -1, "Sail Ship.glb"));
    entities.push(createEntity(-665.0, -6.0, -217.5, 0.0, 1.4, 0.0, 15.0, -1, "Sail Ship.glb"));
    entities.push(createEntity(-705.0, -6.0, -252.0, 0.0, 1.4, 0.0, 15.0, -1, "Sail Ship.glb"));
    entities.push(createEntity(-732.0, -6.0, -86.5, 0.0, 1.4, 0.0, 15.0, -1, "Sail Ship.glb"));
    entities.push(createEntity(139.5, 9.0, -94.0, 0.0, 0.0, 0.0, 7.0, -1, "Assets Nature/Tree/Automn/Trees/No_Bottoms/Apple_Trees/Apple_Tree_m_01.glb"));
    entities.push(createEntity(153.5, 9.0, -57.0, 0.0, -0.2, 0.0, 10.0, -1, "Assets Nature/Tree/Automn/Trees/No_Bottoms/Apple_Trees/Apple_Tree_crk_m_04.glb"));
    entities.push(createEntity(0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 1.0, -1, "Assets Nature/Tree/Automn/Trees/No_Bottoms/Apple_Trees/Apple_Tree_crk_s_01.glb"));
}

function createFlowers(entities: EntityState[]) {
    const flowerModels = [
        "Assets Nature/Vegetations/Flowers/OneSided/Flower_a_OneS_01.glb",
        "Assets Nature/Vegetations/Flowers/OneSided/Flower_a_OneS_02.glb",
        "Assets Nature/Vegetations/Flowers/OneSided/Flower_a_OneS_03.glb",
        "Assets Nature/Vegetations/Flowers/OneSided/Flower_a_OneS_04.glb",
        "Assets Nature/Vegetations/Flowers/OneSided/Flower_a_OneS_05.glb",
        "Assets Nature/Vegetations/Flowers/OneSided/Flower_a_OneS_06.glb",
        "Assets Nature/Vegetations/Flowers/OneSided/Flower_a_OneS_07.glb",
        "Assets Nature/Vegetations/Flowers/OneSided/Flower_a_OneS_08.glb",
        "Assets Nature/Vegetations/Flowers/OneSided/Flower_a_OneS_09.glb",
        "Assets Nature/Vegetations/Flowers/OneSided/Flower_a_OneS_10.glb",
        "Assets Nature/Vegetations/Flowers/OneSided/Flower_a_OneS_11.glb",
        "Assets Nature/Vegetations/Flowers/OneSided/Flower_b_OneS_01.glb",
        "Assets Nature/Vegetations/Flowers/OneSided/Flower_b_OneS_02.glb",
        "Assets Nature/Vegetations/Flowers/OneSided/Flower_b_OneS_03.glb",
        "Assets Nature/Vegetations/Flowers/OneSided/Flower_b_OneS_04.glb",
        "Assets Nature/Vegetations/Flowers/OneSided/Flower_b_OneS_05.glb",
        "Assets Nature/Vegetations/Flowers/OneSided/Flower_b_OneS_06.glb",
        "Assets Nature/Vegetations/Flowers/OneSided/Flower_b_OneS_07.glb",
        "Assets Nature/Vegetations/Flowers/OneSided/Flower_b_OneS_08.glb",
        "Assets Nature/Vegetations/Flowers/OneSided/Flower_b_OneS_09.glb",
        "Assets Nature/Vegetations/Flowers/OneSided/Flower_c_OneS_01.glb",
        "Assets Nature/Vegetations/Flowers/OneSided/Flower_c_OneS_02.glb",
        "Assets Nature/Vegetations/Flowers/OneSided/Flower_c_OneS_03.glb",
        "Assets Nature/Vegetations/Flowers/OneSided/Flower_c_OneS_04.glb",
        "Assets Nature/Vegetations/Flowers/OneSided/Flower_c_OneS_05.glb",
        "Assets Nature/Vegetations/Flowers/OneSided/Flower_c_OneS_06.glb",
        "Assets Nature/Vegetations/Flowers/OneSided/Flower_c_OneS_07.glb",
        "Assets Nature/Vegetations/Flowers/OneSided/Flower_c_OneS_08.glb",
        "Assets Nature/Vegetations/Flowers/OneSided/Flower_c_OneS_09.glb",
        "Assets Nature/Vegetations/Flowers/OneSided/Flower_c_OneS_10.glb",
        "Assets Nature/Vegetations/Flowers/OneSided/Flower_c_OneS_11.glb",
        "Assets Nature/Vegetations/Flowers/OneSided/Flower_c_OneS_12.glb",
        "Assets Nature/Vegetations/Flowers/OneSided/Flower_c_OneS_13.glb",
        "Assets Nature/Vegetations/Flowers/OneSided/Flower_c_OneS_14.glb",
        "Assets Nature/Vegetations/Flowers/OneSided/Flower_c_OneS_15.glb",
        "Assets Nature/Vegetations/Flowers/OneSided/Flower_c_OneS_16.glb",
        "Assets Nature/Vegetations/Flowers/OneSided/Flower_d_OneS_01.glb",
        "Assets Nature/Vegetations/Flowers/OneSided/Flower_d_OneS_02.glb",
        "Assets Nature/Vegetations/Flowers/OneSided/Flower_d_OneS_03.glb",
        "Assets Nature/Vegetations/Flowers/OneSided/Flower_d_OneS_04.glb",
        "Assets Nature/Vegetations/Flowers/OneSided/Flower_d_OneS_05.glb",
        "Assets Nature/Vegetations/Flowers/OneSided/Flower_d_OneS_06.glb",
        "Assets Nature/Vegetations/Flowers/OneSided/Flower_d_OneS_07.glb",
        "Assets Nature/Vegetations/Flowers/OneSided/Flower_d_OneS_08.glb",
        "Assets Nature/Vegetations/Flowers/OneSided/Flower_e_OneS_01.glb",
        "Assets Nature/Vegetations/Flowers/OneSided/Flower_e_OneS_02.glb",
        "Assets Nature/Vegetations/Flowers/OneSided/Flower_e_OneS_03.glb",
        "Assets Nature/Vegetations/Flowers/OneSided/Flower_e_OneS_04.glb",
        "Assets Nature/Vegetations/Flowers/OneSided/Flower_e_OneS_05.glb",
        "Assets Nature/Vegetations/Flowers/OneSided/Flower_e_OneS_06.glb",
        "Assets Nature/Vegetations/Flowers/OneSided/Flower_e_OneS_07.glb",
        "Assets Nature/Vegetations/Flowers/OneSided/Flower_e_OneS_08.glb",
        "Assets Nature/Vegetations/Flowers/OneSided/Flower_e_OneS_09.glb",
        "Assets Nature/Vegetations/Flowers/OneSided/Flower_e_OneS_10.glb"
    ];

    for (let i = 0; i < 150; i++) {
        const radius = 150.0;
        const angle = Math.random() * Math.PI * 2;
        const dist = Math.random() * radius;
        const x = Math.cos(angle) * dist;
        const z = Math.sin(angle) * dist;

        const rotY = Math.random() * Math.PI * 2;
        const model = flowerModels[Math.floor(Math.random() * flowerModels.length)];
        entities.push(createEntity(x, 8.0, z, 0.0, rotY, 0.0, 7.5, -1, model));
    }
}

function createGrass(entities: EntityState[]) {
    const grassModels = [
        "Assets Nature/Vegetations/Grass/Grass3D/Grass3D_a_01.glb",
        "Assets Nature/Vegetations/Grass/Grass3D/Grass3D_a_02.glb",
        "Assets Nature/Vegetations/Grass/Grass3D/Grass3D_a_03.glb",
        "Assets Nature/Vegetations/Grass/Grass3D/Grass3D_a_04.glb",
        "Assets Nature/Vegetations/Grass/Grass3D/Grass3D_a_05.glb",
        "Assets Nature/Vegetations/Grass/Grass3D/Grass3D_a_06.glb",
        "Assets Nature/Vegetations/Grass/Grass3D/Grass3D_a_07.glb",
        "Assets Nature/Vegetations/Grass/Grass3D/Grass3D_a_08.glb",
        "Assets Nature/Vegetations/Grass/Grass3D/Grass3D_b_01.glb",
        "Assets Nature/Vegetations/Grass/Grass3D/Grass3D_b_02.glb",
        "Assets Nature/Vegetations/Grass/Grass3D/Grass3D_b_03.glb",
        "Assets Nature/Vegetations/Grass/Grass3D/Grass3D_b_04.glb",
        "Assets Nature/Vegetations/Grass/Grass3D/Grass3D_b_05.glb",
        "Assets Nature/Vegetations/Grass/Grass3D/Grass3D_b_06.glb",
        "Assets Nature/Vegetations/Grass/Grass3D/Grass3D_b_07.glb",
        "Assets Nature/Vegetations/Grass/Grass3D/Grass3D_b_08.glb"
    ];

    for (let i = 0; i < 600; i++) {
        const radius = 150.0;
        const angle = Math.random() * Math.PI * 2;
        const dist = Math.random() * radius;
        const x = Math.cos(angle) * dist;
        const z = Math.sin(angle) * dist;

        const rotY = Math.random() * Math.PI * 2;
        const model = grassModels[Math.floor(Math.random() * grassModels.length)];
        entities.push(createEntity(x, 8.0, z, 0.0, rotY, 0.0, 3.5, -1, model));
    }
}

function createLamps(entities: EntityState[]) {
    entities.push(createEntity(67.0, 0.0, 0.0, 0.0, 0.0, 0.0, 6.0, -1, "lamp1.glb"));
    entities.push(createEntity(-79.0, 0.0, 0.0, 0.0, 0.0, 0.0, 6.0, -1, "lamp3.glb"));
    entities.push(createEntity(0.0, 0.0, 60.0, 0.0, 0.0, 0.0, 6.0, -1, "lamp1.glb"));
    entities.push(createEntity(0.0, 0.0, -71.0, 0.0, 0.0, 0.0, 6.0, -1, "lamp3.glb"));
}

function createShips(entities: EntityState[]) {
    entities.push(createEntity(-280.0, -6.0, -250.0, 0.0, 0.0, 0.0, 20.0, 0, "Sail Ship.glb"));
}

function createAnimals(entities: EntityState[]) {
    const animalModels = ["Bull.glb", "Cow.glb", "Stag.glb"];
    const animalPositions = [
        [60.0, 40.0], [30.0, 80.0], [90.0, 20.0],
        [-60.0, 40.0], [-30.0, 80.0], [-90.0, 20.0],
        [60.0, -40.0], [30.0, -80.0], [90.0, -20.0]
    ];

    for (let type = 0; type < 3; type++) {
        for (let i = 0; i < 3; i++) {
            const idx = type * 3 + i;
            if (idx >= animalPositions.length) continue;
            const pos = animalPositions[idx];
            entities.push(createEntity(pos[0], 8.0, pos[1], 0.0, 0.0, 0.0, 2.0, 10, animalModels[type]));
        }
    }
}

export function getDefaultWorldEntities(): EntityState[] {
    nextId = 1;
    const entities: EntityState[] = [];

    createCamp(0.0, 8.0, -110.0, entities);
    createCamp(95.0, 8.0, -60.0, entities);
    createCamp(95.0, 8.0, 60.0, entities);
    createCamp(0.0, 8.0, 110.0, entities);
    createCamp(-95.0, 8.0, 60.0, entities);
    createCamp(-95.0, 8.0, -60.0, entities);

    createStaticEntities(entities);
    createFlowers(entities);
    createGrass(entities);
    createLamps(entities);
    createShips(entities);
    createAnimals(entities);

    return entities;
}
