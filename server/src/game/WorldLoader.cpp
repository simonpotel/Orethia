#include "game/WorldLoader.hpp"
#include "game/Game.hpp"
#include "game/entities/camps/Seasonic.hpp"
#include "game/entities/SailShip.hpp"
#include "game/entities/Animal.hpp"
#include <cmath>
#include <cstdlib>

void WorldLoader::loadDefault(Game& game) {
    spawnCamps(game);
    spawnStaticEntities(game);
    spawnFlowers(game);
    spawnGrass(game);
    spawnLamps(game);
    spawnShips(game);
    spawnAnimals(game);
}

void WorldLoader::loadFromFile(Game& game, const std::string& path) {
    // Future implementation: load from JSON/YAML file
    // For now, fall back to default
    loadDefault(game);
}

void WorldLoader::spawnCamps(Game& game) {
    game.addCampTyped<Seasonic>(0.0f, 8.0f, 0.0f);
    game.addCampTyped<Seasonic>(0.0f, 8.0f, -140.0f);
    game.addCampTyped<Seasonic>(0.0f, 8.0f, 140.0f);
    game.addCampTyped<Seasonic>(-140.0f, 8.0f, 0.0f);
    game.addCampTyped<Seasonic>(140.0f, 8.0f, 0.0f);
}

void WorldLoader::spawnStaticEntities(Game& game) {
    game.createStaticEntity(-25.5f, 10.0f, -11.0f, 0.0f, 0.0f, 0.0f, 10.0f, -1, "Assets Nature/Rocks/Moss/1 Color/Round_Rocks/Rock_Round_m_11.glb");
    game.createStaticEntity(-72.5f, 5.5f, -68.0f, 0.0f, 0.0f, 0.0f, 15.0f, -1, "Assets Nature/Rocks/Moss/1 Color/Round_Rocks/Rock_Round_m_16.glb");
    game.createStaticEntity(-61.5f, 7.8f, 113.0f, 0.0f, 0.0f, 0.0f, 4.0f, -1, "Assets Nature/Tree/Automn/Stumps/Oak_Stump_01.glb");
    game.createStaticEntity(-88.5f, 10.0f, 94.5f, 0.0f, 0.6f, 0.0f, 20.0f, -1, "Assets Nature/Tree/Automn/Trees/No_Bottoms/Fir_Trees/OneSided/Fir_Tree_OneSided_s_01.glb");
    game.createStaticEntity(-66.5f, 10.0f, 128.0f, 0.0f, 0.6f, 0.0f, 20.0f, -1, "Assets Nature/Tree/Automn/Trees/No_Bottoms/Fir_Trees/OneSided/Fir_Tree_OneSided_s_01.glb");
    game.createStaticEntity(-72.5f, 10.0f, 105.5f, 0.0f, -1.0f, 0.0f, 20.0f, -1, "Assets Nature/Tree/Automn/Trees/No_Bottoms/Fir_Trees/OneSided/Fir_Tree_OneSided_s_01.glb");
    game.createStaticEntity(-87.0f, 10.0f, 123.0f, 0.0f, -0.2f, 0.0f, 20.0f, -1, "Assets Nature/Tree/Automn/Trees/No_Bottoms/Fir_Trees/OneSided/Fir_Tree_OneSided_s_01.glb");
    game.createStaticEntity(-69.0f, 10.0f, 87.0f, 0.0f, 0.0f, 0.0f, 30.0f, -1, "Assets Nature/Tree/Automn/Trees/No_Bottoms/Fir_Trees/OneSided/Fir_Tree_OneSided_s_06.glb");
    game.createStaticEntity(-93.5f, 7.0f, -118.0f, 0.0f, 0.0f, 0.0f, 3.0f, -1, "Assets Nature/Tree/Normal/Trees_Snow/No_Bottoms/Acacia_Trees/Acacia_Tree_NoLeaves_crk_l_Snow_03.glb");
    game.createStaticEntity(-77.0f, 9.0f, -127.5f, 0.12217303f, 0.2f, 0.0f, 5.0f, -1, "Assets Nature/Tree/Normal/Trees_Snow/No_Bottoms/Acacia_Trees/Acacia_Tree_l_Snow_04.glb");
    game.createStaticEntity(-127.5f, 10.0f, -114.5f, 0.0f, 1.2f, 0.0f, 20.0f, -1, "Assets Nature/Tree/Normal/Trees_Snow/No_Bottoms/Apple_Trees/Apple_Tree_s_Snow_03.glb");
    game.createStaticEntity(-68.0f, 10.0f, -152.5f, 0.0f, -0.4f, 0.0f, 10.0f, -1, "Assets Nature/Tree/Normal/Trees_Snow/With_Bottoms/Fir Trees/Fir_Tree_m_Snow_BT_06.glb");
    game.createStaticEntity(-55.0f, 10.0f, -122.0f, 0.0f, 0.8f, 0.0f, 30.0f, -1, "Assets Nature/Tree/Normal/Trees_Snow/With_Bottoms/Fir Trees/Fir_Tree_s_Snow_BT_06.glb");
    game.createStaticEntity(96.5f, -2.6f, -178.5f, 0.8726645f, -2.0f, 0.0f, 1.0f, -1, "Boat.glb");
    game.createStaticEntity(22.0f, 6.3f, -234.0f, 0.0f, 3.2f, 0.0f, 50.0f, -1, "Shipping Port.glb");
    game.createStaticEntity(18.5f, 0.0f, 273.0f, 0.0f, 3.6f, 0.0f, 8.0f, -1, "Ship.glb");
    game.createStaticEntity(-667.0f, -6.0f, -163.0f, 0.0f, 1.4f, 0.0f, 30.0f, -1, "Sail Ship.glb");
    game.createStaticEntity(-688.0f, -6.0f, -112.0f, 0.0f, 1.4f, 0.0f, 15.0f, -1, "Sail Ship.glb");
    game.createStaticEntity(-665.0f, -6.0f, -217.5f, 0.0f, 1.4f, 0.0f, 15.0f, -1, "Sail Ship.glb");
    game.createStaticEntity(-705.0f, -6.0f, -252.0f, 0.0f, 1.4f, 0.0f, 15.0f, -1, "Sail Ship.glb");
    game.createStaticEntity(-732.0f, -6.0f, -86.5f, 0.0f, 1.4f, 0.0f, 15.0f, -1, "Sail Ship.glb");
    game.createStaticEntity(139.5f, 9.0f, -94.0f, 0.0f, 0.0f, 0.0f, 7.0f, -1, "Assets Nature/Tree/Automn/Trees/No_Bottoms/Apple_Trees/Apple_Tree_m_01.glb");
    game.createStaticEntity(153.5f, 9.0f, -57.0f, 0.0f, -0.2f, 0.0f, 10.0f, -1, "Assets Nature/Tree/Automn/Trees/No_Bottoms/Apple_Trees/Apple_Tree_crk_m_04.glb");
    game.createStaticEntity(0.0f, 0.0f, 0.0f, 0.0f, 0.0f, 0.0f, 1.0f, -1, "Assets Nature/Tree/Automn/Trees/No_Bottoms/Apple_Trees/Apple_Tree_crk_s_01.glb");
    
    game.createStaticEntity(122.5f, 9.0f, 76.5f, 0.0f, 6.8f, 0.0f, 2.0f, 0, "Assets Nature/Rocks/Moss/1 Color/Rock_Arches/Rock_Arch_04.glb");
    game.createStaticEntity(145.0f, 7.5f, 82.5f, 0.0f, -5.6f, 0.0f, 0.1f, 0, "Tree.glb");
    game.createStaticEntity(82.5f, 0.0f, 169.5f, -0.4f, 0.0f, 0.0f, 25.0f, 0, "Assets Nature/Rocks/Moss/1 Color/Sharp_Rocks/Rock_Sharp_m_01.glb");
    game.createStaticEntity(95.0f, 0.0f, 169.5f, -0.6f, 1.0f, 0.0f, 25.0f, 0, "Assets Nature/Rocks/Moss/1 Color/Sharp_Rocks/Rock_Sharp_m_01.glb");
    game.createStaticEntity(-136.5f, 0.0f, -58.0f, 0.0f, -5.0f, 0.0f, 7.0f, 0, "House.glb");
    game.createStaticEntity(-160.5f, 8.0f, -40.0f, 0.0f, -0.8f, 0.0f, 0.1f, 0, "Tree.glb");
    game.createStaticEntity(-156.5f, 8.0f, -83.0f, 0.0f, 2.0f, 0.0f, 0.1f, 0, "Tree.glb");
    game.createStaticEntity(-35.5f, 8.0f, -67.0f, 0.0f, -0.2f, 0.0f, 0.1f, 0, "Tree.glb");
    game.createStaticEntity(57.5f, 8.0f, -97.5f, 0.0f, 0.4f, 0.0f, 0.1f, 0, "Tree.glb");
    game.createStaticEntity(-89.5f, 8.0f, 45.5f, 0.0f, -1.2f, 0.0f, 0.1f, 0, "Tree.glb");
    game.createStaticEntity(62.5f, 7.5f, 101.0f, 0.0f, -7.0f, 0.0f, 0.1f, 0, "Tree.glb");
    game.createStaticEntity(50.5f, 7.5f, 135.0f, 6.2f, -8.6f, 0.0f, 0.1f, 0, "Tree.glb");
    game.createStaticEntity(80.0f, 8.0f, -47.0f, 0.0f, 1.0f, 0.0f, 0.1f, 0, "Tree.glb");
    game.createStaticEntity(500.0f, 0.0f, 0.0f, 0.0f, 4.6f, 0.0f, 75.0f, 0, "Assets Nature/Rocks/Moss/1 Color/Round_Rocks/Rock_Round_l_03.glb");
    game.createStaticEntity(600.0f, -10.0f, 175.0f, 0.4f, 3.8f, 0.0f, 45.0f, 0, "Assets Nature/Rocks/Moss/1 Color/Round_Rocks/Rock_Round_l_03.glb");
}

void WorldLoader::spawnFlowers(Game& game) {
    const std::vector<std::string> flowerModels = {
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
    };

    for(int i = 0; i < 150; i++) {
        float radius = 150.0f;
        float angle = (float)(rand() % 360) * (3.14159f / 180.0f);
        float dist = (float)(rand() % (int)radius);
        float x = cos(angle) * dist;
        float z = sin(angle) * dist;

        float rotY = ((rand() % 360) / 180.0f) * 3.14159f;
        int modelIdx = rand() % flowerModels.size();
        game.createStaticEntity(x, 8.0f, z, 0.0f, rotY, 0.0f, 7.5f, -1, flowerModels[modelIdx]);
    }
}

void WorldLoader::spawnGrass(Game& game) {
    const std::vector<std::string> grassModels = {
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
    };

    for(int i = 0; i < 600; i++) {
        float radius = 150.0f;
        float angle = (float)(rand() % 360) * (3.14159f / 180.0f);
        float dist = (float)(rand() % (int)radius);
        float x = cos(angle) * dist;
        float z = sin(angle) * dist;

        float rotY = ((rand() % 360) / 180.0f) * 3.14159f;
        int modelIdx = rand() % grassModels.size();
        game.createStaticEntity(x, 8.0f, z, 0.0f, rotY, 0.0f, 3.5f, -1, grassModels[modelIdx]);
    }
}

void WorldLoader::spawnLamps(Game& game) {
    game.createStaticEntity(67.0f, 0.0f, 0.0f, 0.0f, 0.0f, 0.0f, 6.0f, -1, "lamp1.glb");
    game.createStaticEntity(-79.0f, 0.0f, 0.0f, 0.0f, 0.0f, 0.0f, 6.0f, -1, "lamp3.glb");
    game.createStaticEntity(0.0f, 0.0f, 60.0f, 0.0f, 0.0f, 0.0f, 6.0f, -1, "lamp1.glb");
    game.createStaticEntity(0.0f, 0.0f, -71.0f, 0.0f, 0.0f, 0.0f, 6.0f, -1, "lamp3.glb");
}

void WorldLoader::spawnShips(Game& game) {
    SailShip* patrolShip = game.createMovingEntity<SailShip>(-280.0f, -6.0f, -250.0f, 0.0f, 0.0f, 0.0f, 20.0f, 0, "Sail Ship.glb");
    patrolShip->setSquareRoute(0.0f, 0.0f, 500.0f);
}

void WorldLoader::spawnAnimals(Game& game) {
    const char* animalModels[] = { "Bull.glb", "Cow.glb", "Stag.glb" };
    float animalPositions[][2] = {
        {60.0f, 40.0f}, {30.0f, 80.0f}, {90.0f, 20.0f},
        {-60.0f, 40.0f}, {-30.0f, 80.0f}, {-90.0f, 20.0f},
        {60.0f, -40.0f}, {30.0f, -80.0f}, {90.0f, -20.0f},
        {-60.0f, -40.0f}, {-30.0f, -80.0f}, {-90.0f, -20.0f}
    };

    for (int type = 0; type < 3; type++) {
        for (int i = 0; i < 3; i++) {
            int idx = type * 3 + i;
            float x = animalPositions[idx][0];
            float z = animalPositions[idx][1];
            Animal* animal = game.createMovingEntity<Animal>(x, 8.0f, z, 0.0f, 0.0f, 0.0f, 2.0f, 10, animalModels[type]);
            animal->startRandomPatrol(x, z, 80.0f);
        }
    }
}
