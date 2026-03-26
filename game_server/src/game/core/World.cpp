#include "game/core/World.hpp"
#include "game/core/Game.hpp"
#include "game/camps/types/Basic.hpp"
#include "game/entities/vehicles/SailShip.hpp"
#include "game/entities/animals/Animal.hpp"
#include <cmath>
#include <cstdlib>
#include <ctime>
#include <vector>
#include <string>
#include <algorithm>
#include <random>

using Rng = World::Rng;

static float dist2D(float ax, float az, float bx, float bz) {
    float dx = ax - bx, dz = az - bz;
    return std::sqrt(dx*dx + dz*dz);
}

static void generateCampPositions(Rng& rng, float outX[], float outZ[], int& count) {
    const int  TARGET   = 6;
    const float RADIUS  = 110.0f; 
    const float MIN_SEP = 40.0f;
    const int  MAX_ITER = 2000;

    count = 0;
    for (int iter = 0; iter < MAX_ITER && count < TARGET; iter++) {
        float r = std::sqrt(rng.nextFloat(0.f, 1.f)) * RADIUS;
        float angle = rng.nextFloat(0.f, 6.2831853f);
        float cx = std::cos(angle) * r;
        float cz = std::sin(angle) * r;

        bool ok = true;
        for (int j = 0; j < count; j++) {
            if (dist2D(cx, cz, outX[j], outZ[j]) < MIN_SEP) { ok = false; break; }
        }
        if (ok) { outX[count] = cx; outZ[count] = cz; count++; }
    }
}

static const char* kCampfireModel = "base campfire.glb";
static const char* kRockModels[] = {
    "Assets Nature/Rocks/Moss/1 Color/Round_Rocks/Rock_Round_m_11.glb",
    "Assets Nature/Rocks/Moss/1 Color/Round_Rocks/Rock_Round_m_16.glb",
    "Assets Nature/Rocks/Moss/1 Color/Round_Rocks/Rock_Round_m_12.glb",
    "Assets Nature/Rocks/Moss/1 Color/Round_Rocks/Rock_Round_m_14.glb",
    "Assets Nature/Rocks/Moss/1 Color/Sharp_Rocks/Rock_Sharp_m_01.glb",
    "Assets Nature/Rocks/Moss/1 Color/Sharp_Rocks/Rock_Sharp_m_02.glb",
};
static const int kRockCount = 6;

static const char* kTreeModels[] = {
    "Assets Nature/Tree/Automn/Trees/No_Bottoms/Apple_Trees/Apple_Tree_m_01.glb",
    "Assets Nature/Tree/Automn/Trees/No_Bottoms/Apple_Trees/Apple_Tree_crk_m_04.glb",
    "Assets Nature/Tree/Normal/Trees/No_Bottoms/Fir_Trees/OneSided/Fir_Tree_OneSided_m_01.glb",
    "Assets Nature/Tree/Normal/Trees/No_Bottoms/Fir_Trees/OneSided/Fir_Tree_OneSided_m_04.glb",
    "Assets Nature/Tree/Normal/Trees/No_Bottoms/Simple_Trees/Simple_Tree_m_01.glb",
    "Assets Nature/Tree/Normal/Trees/No_Bottoms/Simple_Trees/Simple_Tree_m_05.glb",
    "Assets Nature/Tree/Normal/Trees/No_Bottoms/Simple_Trees/Simple_Tree_s_01.glb",
    "Assets Nature/Tree/Normal/Trees/No_Bottoms/Fir_Trees/OneSided/Fir_Tree_OneSided_m_07.glb",
};
static const int kTreeCount = 8;

static const char* kVegModels[] = {
    "Assets Nature/Vegetations/Flowers/OneSided/Flower_a_OneS_01.glb",
    "Assets Nature/Vegetations/Flowers/OneSided/Flower_b_OneS_03.glb",
    "Assets Nature/Vegetations/Flowers/OneSided/Flower_c_OneS_07.glb",
    "Assets Nature/Vegetations/Flowers/OneSided/Flower_d_OneS_02.glb",
    "Assets Nature/Vegetations/Flowers/OneSided/Flower_e_OneS_05.glb",
    "Assets Nature/Vegetations/Grass/Grass3D/Grass3D_a_01.glb",
    "Assets Nature/Vegetations/Grass/Grass3D/Grass3D_b_04.glb",
};
static const int kVegCount = 7;

static void spawnCampDecoration(Game& game, Rng& rng, float cx, float cz) {
    const float Y = 8.0f;

    game.createStaticEntity(cx, Y, cz, 0.f, rng.nextFloat(0.f, 6.28f), 0.f, 2.5f, 0, kCampfireModel);

    int rockN = 3 + rng.nextInt(3);
    for (int i = 0; i < rockN; i++) {
        float a  = rng.nextFloat(0.f, 6.28f);
        float rd = rng.nextFloat(6.f, 18.f);
        float rx = cx + std::cos(a) * rd;
        float rz = cz + std::sin(a) * rd;
        float sc = rng.nextFloat(0.8f, 2.5f);
        const char* mdl = kRockModels[rng.nextInt(kRockCount)];
        game.createStaticEntity(rx, Y, rz, 0.f, rng.nextFloat(0.f, 6.28f), 0.f, sc, -1, mdl);
    }

    int treeN = 2 + rng.nextInt(3);
    for (int i = 0; i < treeN; i++) {
        float a  = rng.nextFloat(0.f, 6.28f);
        float rd = rng.nextFloat(18.f, 32.f);
        float tx = cx + std::cos(a) * rd;
        float tz = cz + std::sin(a) * rd;
        float sc = rng.nextFloat(3.0f, 6.0f);
        const char* mdl = kTreeModels[rng.nextInt(kTreeCount)];
        game.createStaticEntity(tx, Y, tz, 0.f, rng.nextFloat(0.f, 6.28f), 0.f, sc, -1, mdl);
    }

    int vegN = 8 + rng.nextInt(7);
    for (int i = 0; i < vegN; i++) {
        float a  = rng.nextFloat(0.f, 6.28f);
        float rd = rng.nextFloat(4.f, 28.f);
        float vx = cx + std::cos(a) * rd;
        float vz = cz + std::sin(a) * rd;
        const char* mdl = kVegModels[rng.nextInt(kVegCount)];
        game.createStaticEntity(vx, Y + 0.2f, vz, 0.f, rng.nextFloat(0.f, 6.28f), 0.f,
            rng.nextFloat(0.5f, 1.2f), -1, mdl);
    }
}

void World::loadDefault(Game& game) {
    std::random_device rd;
    game.worldSeed = rd();

    Rng rng(game.worldSeed);

    spawnCamps(game, rng);
    spawnStaticEntities(game, rng);
    spawnFlowers(game, rng);
    spawnGrass(game, rng);
    spawnGlobalForest(game, rng);
    spawnLamps(game);
    spawnShips(game);
}

void World::loadFromFile(Game& game, const std::string& path) {
    loadDefault(game);
}

void World::spawnCamps(Game& game, Rng& rng) {
    generateCampPositions(rng, game.worldCampX, game.worldCampZ, game.worldCampCount);

    for (int i = 0; i < game.worldCampCount; i++) {
        float cx = game.worldCampX[i];
        float cz = game.worldCampZ[i];
        game.addCampTyped<Basic>(cx, 8.0f, cz);
        spawnCampDecoration(game, rng, cx, cz);
    }
}

void World::spawnStaticEntities(Game& game, Rng& rng) {
    game.createStaticEntity(96.5f, -2.6f, -178.5f, 0.8726645f, -2.0f, 0.0f, 1.0f, -1, "Boat.glb");
    game.createStaticEntity(22.0f, 6.3f, -234.0f, 0.0f, 3.2f, 0.0f, 50.0f, -1, "Shipping Port.glb");
    game.createStaticEntity(18.5f, 0.0f, 273.0f, 0.0f, 3.6f, 0.0f, 8.0f, -1, "Ship.glb");
    game.createStaticEntity(-667.0f, -6.0f, -163.0f, 0.0f, 1.4f, 0.0f, 30.0f, -1, "Sail Ship.glb");
    game.createStaticEntity(-688.0f, -6.0f, -112.0f, 0.0f, 1.4f, 0.0f, 15.0f, -1, "Sail Ship.glb");
    game.createStaticEntity(-665.0f, -6.0f, -217.5f, 0.0f, 1.4f, 0.0f, 15.0f, -1, "Sail Ship.glb");
    game.createStaticEntity(-705.0f, -6.0f, -252.0f, 0.0f, 1.4f, 0.0f, 15.0f, -1, "Sail Ship.glb");
    game.createStaticEntity(-732.0f, -6.0f, -86.5f, 0.0f, 1.4f, 0.0f, 15.0f, -1, "Sail Ship.glb");

    game.createStaticEntity(-136.5f, 0.0f, -58.0f, 0.0f, -5.0f, 0.0f, 7.0f, 0, "House.glb");
}

void World::spawnFlowers(Game& game, Rng& rng) {
    const std::vector<std::string> flowerModels = {
        "Assets Nature/Vegetations/Flowers/OneSided/Flower_a_OneS_01.glb",
        "Assets Nature/Vegetations/Flowers/OneSided/Flower_a_OneS_03.glb",
        "Assets Nature/Vegetations/Flowers/OneSided/Flower_b_OneS_02.glb",
        "Assets Nature/Vegetations/Flowers/OneSided/Flower_b_OneS_05.glb",
        "Assets Nature/Vegetations/Flowers/OneSided/Flower_c_OneS_04.glb",
        "Assets Nature/Vegetations/Flowers/OneSided/Flower_c_OneS_09.glb",
        "Assets Nature/Vegetations/Flowers/OneSided/Flower_d_OneS_01.glb",
        "Assets Nature/Vegetations/Flowers/OneSided/Flower_d_OneS_06.glb",
        "Assets Nature/Vegetations/Flowers/OneSided/Flower_e_OneS_02.glb",
        "Assets Nature/Vegetations/Flowers/OneSided/Flower_e_OneS_07.glb",
        "tulip 3.glb",
        "tulip 3.glb",
        "tulip 3.glb",
        "Flower_Group.glb",
        "Flower_Group.glb",
        "Flower_Group.glb"
    };

    for (int i = 0; i < 300; i++) {
        float r = std::sqrt(rng.nextFloat(0.f, 1.f)) * 140.f;
        float angle = rng.nextFloat(0.f, 6.28f);
        float x     = std::cos(angle) * r;
        float z     = std::sin(angle) * r;
        float rotY  = rng.nextFloat(0.f, 6.28f);
        int   idx   = rng.nextInt((int)flowerModels.size());
        game.createStaticEntity(x, 8.0f, z, 0.0f, rotY, 0.0f, rng.nextFloat(1.0f, 1.5f), -1, flowerModels[idx]);
    }
}

void World::spawnGrass(Game& game, Rng& rng) {
    const std::vector<std::string> grassModels = {
        "Assets Nature/Vegetations/Grass/Grass3D/Grass3D_a_01.glb",
        "Assets Nature/Vegetations/Grass/Grass3D/Grass3D_a_02.glb",
        "Assets Nature/Vegetations/Grass/Grass3D/Grass3D_a_03.glb",
        "Assets Nature/Vegetations/Grass/Grass3D/Grass3D_a_04.glb",
        "Assets Nature/Vegetations/Grass/Grass3D/Grass3D_a_05.glb",
        "Assets Nature/Vegetations/Grass/Grass3D/Grass3D_b_01.glb",
        "Assets Nature/Vegetations/Grass/Grass3D/Grass3D_b_02.glb",
        "Assets Nature/Vegetations/Grass/Grass3D/Grass3D_b_03.glb",
        "Assets Nature/Vegetations/Grass/Grass3D/Grass3D_b_06.glb",
        "Assets Nature/Vegetations/Grass/Grass3D/Grass3D_b_08.glb",
    };

    for (int i = 0; i < 600; i++) {
        float angle = rng.nextFloat(0.f, 6.28f);
        float dist  = rng.nextFloat(0.f, 150.f);
        float x     = std::cos(angle) * dist;
        float z     = std::sin(angle) * dist;
        float rotY  = rng.nextFloat(0.f, 6.28f);
        int   idx   = rng.nextInt((int)grassModels.size());
        game.createStaticEntity(x, 8.0f, z, 0.0f, rotY, 0.0f, 0.8f, -1, grassModels[idx]);
    }
}
void World::spawnGlobalForest(Game& game, Rng& rng) {
    const std::vector<std::string> extraVegModels = {
        "Assets Nature/Vegetations/Bushes/Bush/Bush_a_m_01.glb",
        "Assets Nature/Vegetations/Bushes/Bush/Bush_a_m_02.glb",
        "Assets Nature/Vegetations/Bushes/Bush/Bush_b_m_01.glb",
        "Assets Nature/Vegetations/Bushes/Bush/Bush_b_m_02.glb",
        "Assets Nature/Vegetations/Bushes/Bush/Bush_c_m_01.glb",
        "Assets Nature/Vegetations/Bushes/Bush/Bush_d_m_01.glb",
        "Assets Nature/Vegetations/Bushes/DeadBush/Dead_Bush_a_01.glb",
        "Assets Nature/Vegetations/Bushes/DeadBush/Dead_Bush_b_01.glb",
    };

    for (int i = 0; i < 100; i++) {
        float r = std::sqrt(rng.nextFloat(0.f, 1.f)) * 155.f; 
        float angle = rng.nextFloat(0.f, 6.28f);
        float x     = std::cos(angle) * r;
        float z     = std::sin(angle) * r;
        
        float randChoice = rng.nextFloat(0.0f, 1.0f);
        float rotY = rng.nextFloat(0.f, 6.28f);

        if (randChoice < 0.15f) {
            float sc    = rng.nextFloat(3.0f, 7.5f);
            const char* mdl = kTreeModels[rng.nextInt(kTreeCount)];
            game.createStaticEntity(x, 8.0f, z, 0.0f, rotY, 0.0f, sc, -1, mdl);
        } else if (randChoice < 0.35f) {
            float sc    = rng.nextFloat(1.5f, 4.0f);
            const char* mdl = kRockModels[rng.nextInt(kRockCount)];
            game.createStaticEntity(x, 8.0f, z, 0.0f, rotY, 0.0f, sc, -1, mdl);
        } else {
            float sc    = rng.nextFloat(0.6f, 1.6f);
            int idx = rng.nextInt((int)extraVegModels.size());
            game.createStaticEntity(x, 8.0f, z, 0.0f, rotY, 0.0f, sc, -1, extraVegModels[idx]);
        }
    }
}
void World::spawnLamps(Game& game) {
    game.createStaticEntity(67.0f, 0.0f, 0.0f, 0.0f, 0.0f, 0.0f, 6.0f, -1, "lamp1.glb");
    game.createStaticEntity(-79.0f, 0.0f, 0.0f, 0.0f, 0.0f, 0.0f, 6.0f, -1, "lamp3.glb");
    game.createStaticEntity(0.0f, 0.0f, 60.0f, 0.0f, 0.0f, 0.0f, 6.0f, -1, "lamp1.glb");
    game.createStaticEntity(0.0f, 0.0f, -71.0f, 0.0f, 0.0f, 0.0f, 6.0f, -1, "lamp3.glb");
}

void World::spawnShips(Game& game) {
    SailShip* patrolShip = game.createMovingEntity<SailShip>(-280.0f, -6.0f, -250.0f, 0.0f, 0.0f, 0.0f, 20.0f, 0, "Sail Ship.glb");
    patrolShip->setSquareRoute(0.0f, 0.0f, 500.0f);
}

void World::spawnAnimals(Game& game) {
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
