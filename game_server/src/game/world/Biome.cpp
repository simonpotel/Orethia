#include "game/world/Biome.hpp"
#include <algorithm>
#include <iterator>

namespace game::world {

namespace {

// helper pour construire une vue (data, count) depuis un tableau constexpr
template <typename T, std::size_t N>
constexpr BiomeAssetPool makePool(const T (&arr)[N]) {
    return { arr, N };
}

template <std::size_t N>
constexpr BiomePatchList makePatchList(const BiomePatch (&arr)[N]) {
    return { arr, N };
}

// PLAINS (0) - feuillus tempérés, prairies, fleurs des champs, quelques zones arides

constexpr BiomeAsset kPlainsTrees[] = {
    {"Assets Nature/Tree/Normal/Trees/No_Bottoms/Oak_Trees/Oak_Tree_m_01.glb",     0.85f, 1.20f, 10},
    {"Assets Nature/Tree/Normal/Trees/No_Bottoms/Oak_Trees/Oak_Tree_m_04.glb",     0.85f, 1.20f, 10},
    {"Assets Nature/Tree/Normal/Trees/No_Bottoms/Oak_Trees/Oak_Tree_m_09.glb",     0.85f, 1.20f,  8},
    {"Assets Nature/Tree/Normal/Trees/No_Bottoms/Oak_Trees/Oak_Tree_l_02.glb",     0.90f, 1.15f,  6},
    {"Assets Nature/Tree/Normal/Trees/No_Bottoms/Apple_Trees/Apple_Tree_m_01.glb", 0.85f, 1.15f,  6},
    {"Assets Nature/Tree/Normal/Trees/No_Bottoms/Apple_Trees/Apple_Tree_m_04.glb", 0.85f, 1.15f,  6},
    {"Assets Nature/Tree/Normal/Trees/No_Bottoms/Birch_Trees/Birch_Tree_m_02.glb", 0.90f, 1.20f,  8},
    {"Assets Nature/Tree/Normal/Trees/No_Bottoms/Birch_Trees/Birch_Tree_m_05.glb", 0.90f, 1.20f,  8},
    {"Assets Nature/Tree/Normal/Trees/No_Bottoms/Birch_Trees/Birch_Tree_l_02.glb", 0.95f, 1.25f,  4},
    {"Assets Nature/Tree/Normal/Trees/No_Bottoms/Dead Trees/Dead_Tree_m_01.glb",   0.90f, 1.20f,  2},
    {"Assets Nature/Tree/Normal/Trees/No_Bottoms/Dead Trees/Dead_Tree_s_03.glb",   0.85f, 1.15f,  2},
};

constexpr BiomeAsset kPlainsBushes[] = {
    {"Assets Nature/Vegetations/Bushes/Bush/Bush_a_m_01.glb", 0.80f, 1.20f, 10},
    {"Assets Nature/Vegetations/Bushes/Bush/Bush_a_m_03.glb", 0.80f, 1.20f, 10},
    {"Assets Nature/Vegetations/Bushes/Bush/Bush_a_m_06.glb", 0.80f, 1.20f,  8},
    {"Assets Nature/Vegetations/Bushes/Bush/Bush_b_m_02.glb", 0.80f, 1.20f,  8},
    {"Assets Nature/Vegetations/Bushes/Bush/Bush_c_m_01.glb", 0.80f, 1.20f,  6},
    {"Assets Nature/Vegetations/Bushes/Bush/Bush_d_m_02.glb", 0.80f, 1.20f,  6},
};

constexpr BiomeAsset kPlainsFlowers[] = {
    {"Assets Nature/Vegetations/Flowers/OneSided/Flower_a_OneS_01.glb", 0.90f, 1.30f, 10},
    {"Assets Nature/Vegetations/Flowers/OneSided/Flower_a_OneS_05.glb", 0.90f, 1.30f, 10},
    {"Assets Nature/Vegetations/Flowers/OneSided/Flower_a_OneS_08.glb", 0.90f, 1.30f,  8},
    {"Assets Nature/Vegetations/Flowers/OneSided/Flower_b_OneS_03.glb", 0.90f, 1.30f,  8},
    {"Assets Nature/Vegetations/Flowers/OneSided/Flower_b_OneS_07.glb", 0.90f, 1.30f,  8},
    {"Assets Nature/Vegetations/Flowers/OneSided/Flower_c_OneS_04.glb", 0.90f, 1.30f,  8},
    {"Assets Nature/Vegetations/Flowers/OneSided/Flower_c_OneS_10.glb", 0.90f, 1.30f,  6},
    {"Assets Nature/Vegetations/Flowers/OneSided/Flower_d_OneS_02.glb", 0.90f, 1.30f,  6},
};

constexpr BiomeAsset kPlainsGrass[] = {
    {"Assets Nature/Vegetations/Grass/Grass3D/Grass3D_a_01.glb", 0.90f, 1.40f, 10},
    {"Assets Nature/Vegetations/Grass/Grass3D/Grass3D_a_03.glb", 0.90f, 1.40f, 10},
    {"Assets Nature/Vegetations/Grass/Grass3D/Grass3D_a_05.glb", 0.90f, 1.40f, 10},
    {"Assets Nature/Vegetations/Grass/Grass3D/Grass3D_b_02.glb", 0.90f, 1.40f,  8},
    {"Assets Nature/Vegetations/Grass/Grass3D/Grass3D_b_07.glb", 0.90f, 1.40f,  8},
};

constexpr BiomeAsset kPlainsRocks[] = {
    {"Assets Nature/Rocks/Moss/1 Color/Round_Rocks/Rock_Round_s_01.glb", 0.80f, 1.20f, 12},
    {"Assets Nature/Rocks/Moss/1 Color/Round_Rocks/Rock_Round_s_03.glb", 0.80f, 1.20f, 10},
    {"Assets Nature/Rocks/Moss/2 Color/Round_Rocks/Rock_Round_m_2C_01.glb", 0.85f, 1.25f,  8},
    {"Assets Nature/Rocks/Moss/2 Color/Round_Rocks/Rock_Round_s_2C_03.glb", 0.80f, 1.20f,  8},
    {"Assets Nature/Rocks/Moss/1 Color/Square_Rocks/Rock_Square_m_01.glb", 0.85f, 1.25f,  6},
    {"Assets Nature/Rocks/Moss/1 Color/Flat_Rocks/Rock_Flat_m_01.glb",   0.80f, 1.20f,  6},
};

constexpr BiomeAsset kPlainsProps[] = {
    {"Assets Nature/Vegetations/Mushrooms/Mushroom_a_01.glb",      0.90f, 1.30f, 8},
    {"Assets Nature/Vegetations/Mushrooms/Mushroom_b_02.glb",      0.90f, 1.30f, 8},
    {"Assets Nature/Vegetations/Cactus/No_Bottoms/Cactus_s_02.glb", 0.85f, 1.20f, 4},
    {"Assets Nature/Tree/Normal/Firewood/Oak_Firewood/Oak_Firewood_01.glb", 0.70f, 1.00f, 4},
    {"Assets Nature/Tree/Normal/Fruits/Apples/Apple_01.glb",       0.80f, 1.10f, 3},
};

// patches : forêts, prairies, champs, désert, sol nu - répartition procédurale
constexpr BiomePatch kPlainsPatches[] = {
    // nom            poids tree    bush    flower  grass   rock    prop
    {"forest",         18,  0.55f,  0.05f,  0.04f,  0.08f,  0.02f,  0.00f},
    {"open_meadow",    22,  0.00f,  0.00f,  0.00f,  0.18f,  0.00f,  0.00f},
    {"flower_field",   12,  0.00f,  0.02f,  0.55f,  0.18f,  0.00f,  0.00f},
    {"bush_thicket",   10,  0.05f,  0.45f,  0.06f,  0.10f,  0.01f,  0.00f},
    {"rocky_outcrop",   8,  0.02f,  0.06f,  0.02f,  0.05f,  0.40f,  0.02f},
    {"dry_patch",       6,  0.00f,  0.05f,  0.02f,  0.04f,  0.10f,  0.18f},
    {"sparse",         16,  0.05f,  0.03f,  0.06f,  0.10f,  0.01f,  0.00f},
    {"bare",            8,  0.00f,  0.00f,  0.00f,  0.00f,  0.00f,  0.00f},
};

// LUSH (1) - été dense : forêts mixtes, sous-bois à champignons, prairies fleuries

constexpr BiomeAsset kLushTrees[] = {
    {"Assets Nature/Tree/Normal/Trees/No_Bottoms/Oak_Trees/Oak_Tree_l_01.glb",                     0.95f, 1.30f, 10},
    {"Assets Nature/Tree/Normal/Trees/No_Bottoms/Oak_Trees/Oak_Tree_l_04.glb",                     0.95f, 1.30f, 10},
    {"Assets Nature/Tree/Normal/Trees/No_Bottoms/Oak_Trees/Oak_Tree_l_05.glb",                     0.95f, 1.30f,  8},
    {"Assets Nature/Tree/Normal/Trees/No_Bottoms/Fir_Trees/OneSided/Fir_Tree_OneSided_m_02.glb",   0.90f, 1.25f,  8},
    {"Assets Nature/Tree/Normal/Trees/No_Bottoms/Fir_Trees/OneSided/Fir_Tree_OneSided_m_08.glb",   0.90f, 1.25f,  8},
    {"Assets Nature/Tree/Normal/Trees/No_Bottoms/Pine_Trees/OneSided/Pine_Tree_OneSided_m_04.glb", 0.90f, 1.25f,  8},
    {"Assets Nature/Tree/Normal/Trees/No_Bottoms/Pine_Trees/OneSided/Pine_Tree_OneSided_l_02.glb", 0.95f, 1.30f,  6},
    {"Assets Nature/Tree/Normal/Trees/No_Bottoms/Birch_Trees/Birch_Tree_l_03.glb",                 0.95f, 1.25f,  6},
};

constexpr BiomeAsset kLushBushes[] = {
    {"Assets Nature/Vegetations/Bushes/FlowerBush/FlowerBush_a_m_02.glb", 0.85f, 1.25f, 10},
    {"Assets Nature/Vegetations/Bushes/FlowerBush/FlowerBush_a_m_05.glb", 0.85f, 1.25f, 10},
    {"Assets Nature/Vegetations/Bushes/FlowerBush/FlowerBush_b_m_01.glb", 0.85f, 1.25f, 10},
    {"Assets Nature/Vegetations/Bushes/FlowerBush/FlowerBush_f_m_03.glb", 0.85f, 1.25f,  8},
    {"Assets Nature/Vegetations/Bushes/Bush/Bush_f_m_01.glb",             0.85f, 1.25f,  8},
    {"Assets Nature/Vegetations/Bushes/Bush/Bush_g_m_02.glb",             0.85f, 1.25f,  8},
    {"Assets Nature/Vegetations/Bushes/Bush/Bush_h_m_04.glb",             0.85f, 1.25f,  8},
};

constexpr BiomeAsset kLushFlowers[] = {
    {"Assets Nature/Vegetations/Flowers/OneSided/Flower_c_OneS_02.glb", 0.95f, 1.35f, 10},
    {"Assets Nature/Vegetations/Flowers/OneSided/Flower_c_OneS_08.glb", 0.95f, 1.35f, 10},
    {"Assets Nature/Vegetations/Flowers/OneSided/Flower_c_OneS_14.glb", 0.95f, 1.35f, 10},
    {"Assets Nature/Vegetations/Flowers/OneSided/Flower_d_OneS_03.glb", 0.95f, 1.35f,  8},
    {"Assets Nature/Vegetations/Flowers/OneSided/Flower_d_OneS_07.glb", 0.95f, 1.35f,  8},
    {"Assets Nature/Vegetations/Flowers/OneSided/Flower_e_OneS_04.glb", 0.95f, 1.35f,  8},
    {"Assets Nature/Vegetations/Flowers/OneSided/Flower_e_OneS_09.glb", 0.95f, 1.35f,  6},
};

constexpr BiomeAsset kLushGrass[] = {
    {"Assets Nature/Vegetations/Grass/Grass3D/Grass3D_a_02.glb", 1.00f, 1.50f, 10},
    {"Assets Nature/Vegetations/Grass/Grass3D/Grass3D_a_06.glb", 1.00f, 1.50f, 10},
    {"Assets Nature/Vegetations/Grass/Grass3D/Grass3D_a_08.glb", 1.00f, 1.50f, 10},
    {"Assets Nature/Vegetations/Grass/Grass3D/Grass3D_b_04.glb", 1.00f, 1.50f,  8},
    {"Assets Nature/Vegetations/Grass/Grass3D/Grass3D_b_05.glb", 1.00f, 1.50f,  8},
};

constexpr BiomeAsset kLushRocks[] = {
    {"Assets Nature/Rocks/Moss/1 Color/Round_Rocks/Rock_Round_m_05.glb", 0.85f, 1.25f, 10},
    {"Assets Nature/Rocks/Moss/2 Color/Round_Rocks/Rock_Round_m_2C_05.glb", 0.90f, 1.30f, 10},
    {"Assets Nature/Rocks/Moss/2 Color/Sharp_Rocks/Rock_Sharp_m_2C_01.glb", 0.85f, 1.25f,  8},
};

constexpr BiomeAsset kLushProps[] = {
    {"Assets Nature/Vegetations/Mushrooms/Mushroom_c_03.glb",        0.95f, 1.35f, 10},
    {"Assets Nature/Vegetations/Mushrooms/Mushroom_e_05.glb",        0.95f, 1.35f, 10},
    {"Assets Nature/Rocks/Moss/1 Color/Crystals/Crystal_m_01.glb",  0.90f, 1.30f,  8},
    {"Assets Nature/Rocks/Moss/1 Color/Crystals/Crystals_s_02.glb", 0.85f, 1.20f,  6},
    {"Assets Nature/Vegetations/Plants/Other_Plants/OneSided/Plant_k_OneS_01.glb", 0.85f, 1.20f,  6},
    {"Assets Nature/Vegetations/Plants/Reeds/Reed_a_03.glb",         0.90f, 1.30f,  4},
};

constexpr BiomePatch kLushPatches[] = {
    // nom              poids tree    bush    flower  grass   rock    prop
    {"dense_forest",     22,  0.65f,  0.10f,  0.05f,  0.10f,  0.02f,  0.02f},
    {"mushroom_grove",   10,  0.20f,  0.05f,  0.05f,  0.10f,  0.01f,  0.45f},
    {"wildflower_field", 16,  0.00f,  0.04f,  0.65f,  0.30f,  0.00f,  0.00f},
    {"bush_garden",      12,  0.05f,  0.55f,  0.20f,  0.15f,  0.00f,  0.00f},
    {"open_grass",       18,  0.00f,  0.00f,  0.04f,  0.30f,  0.00f,  0.00f},
    {"rocky_glade",       7,  0.05f,  0.05f,  0.04f,  0.10f,  0.12f,  0.02f},
    {"crystal_grove",    15,  0.00f,  0.00f,  0.00f,  0.00f,  0.06f,  0.40f},
    {"sparse",           12,  0.10f,  0.05f,  0.10f,  0.18f,  0.01f,  0.02f},
    {"bare",              3,  0.00f,  0.00f,  0.00f,  0.00f,  0.00f,  0.00f},
};

// AUTUMN (2) - feuillage orangé, sols à champignons, prairies sèches

constexpr BiomeAsset kAutumnTrees[] = {
    {"Assets Nature/Tree/Automn/Trees/No_Bottoms/Oak_Trees/Oak_Tree_m_02.glb",    0.85f, 1.20f, 10},
    {"Assets Nature/Tree/Automn/Trees/No_Bottoms/Oak_Trees/Oak_Tree_m_07.glb",    0.85f, 1.20f, 10},
    {"Assets Nature/Tree/Automn/Trees/No_Bottoms/Oak_Trees/Oak_Tree_l_03.glb",    0.90f, 1.25f,  8},
    {"Assets Nature/Tree/Automn/Trees/No_Bottoms/Apple_Trees/Apple_Tree_m_01.glb",0.85f, 1.15f,  8},
    {"Assets Nature/Tree/Automn/Trees/No_Bottoms/Birch_Trees/Birch_Tree_m_04.glb",0.90f, 1.20f,  8},
    {"Assets Nature/Tree/Automn/Trees/No_Bottoms/Birch_Trees/Birch_Tree_l_02.glb",0.95f, 1.20f,  6},
    {"Assets Nature/Tree/Normal/Trees/No_Bottoms/Dead Trees/Dead_Tree_m_03.glb",  0.90f, 1.25f,  4},
    {"Assets Nature/Tree/Normal/Trees/No_Bottoms/Dead Trees/Dead_Tree_s_01.glb",  0.85f, 1.15f,  4},
};

constexpr BiomeAsset kAutumnBushes[] = {
    {"Assets Nature/Vegetations/Bushes/DeadBush/Dead_Bush_a_02.glb", 0.85f, 1.20f, 10},
    {"Assets Nature/Vegetations/Bushes/DeadBush/Dead_Bush_a_04.glb", 0.85f, 1.20f, 10},
    {"Assets Nature/Vegetations/Bushes/DeadBush/Dead_Bush_b_03.glb", 0.85f, 1.20f,  8},
    {"Assets Nature/Vegetations/Bushes/Bush/Bush_e_m_01.glb",        0.85f, 1.20f,  6},
    {"Assets Nature/Vegetations/Bushes/Bush/Bush_e_m_02.glb",        0.85f, 1.20f,  6},
};

constexpr BiomeAsset kAutumnFlowers[] = {
    {"Assets Nature/Vegetations/Flowers/OneSided/Flower_d_OneS_05.glb", 0.85f, 1.20f, 8},
    {"Assets Nature/Vegetations/Flowers/OneSided/Flower_e_OneS_02.glb", 0.85f, 1.20f, 6},
    {"Assets Nature/Vegetations/Flowers/OneSided/Flower_e_OneS_07.glb", 0.85f, 1.20f, 6},
};

constexpr BiomeAsset kAutumnGrass[] = {
    {"Assets Nature/Vegetations/Grass/Grass3D/Grass3D_a_04.glb", 0.85f, 1.25f, 8},
    {"Assets Nature/Vegetations/Grass/Grass3D/Grass3D_a_07.glb", 0.85f, 1.25f, 8},
    {"Assets Nature/Vegetations/Grass/Grass3D/Grass3D_b_03.glb", 0.85f, 1.25f, 8},
    {"Assets Nature/Vegetations/Grass/Grass3D/Grass3D_b_06.glb", 0.85f, 1.25f, 6},
};

constexpr BiomeAsset kAutumnRocks[] = {
    {"Assets Nature/Rocks/Moss/1 Color/Round_Rocks/Rock_Round_s_03.glb", 0.85f, 1.25f, 10},
    {"Assets Nature/Rocks/Moss/1 Color/Square_Rocks/Rock_Square_m_03.glb", 0.85f, 1.25f,  8},
    {"Assets Nature/Rocks/Moss/1 Color/Flat_Rocks/Rock_Flat_m_01.glb",   0.85f, 1.25f,  6},
};

constexpr BiomeAsset kAutumnProps[] = {
    {"Assets Nature/Vegetations/Mushrooms/Mushroom_a_04.glb", 0.95f, 1.35f, 10},
    {"Assets Nature/Vegetations/Mushrooms/Mushroom_d_02.glb", 0.95f, 1.35f, 10},
    {"Assets Nature/Vegetations/Mushrooms/Mushroom_f_05.glb", 0.95f, 1.35f,  8},
    {"Assets Nature/Vegetations/Mushrooms/Mushroom_k_03.glb", 0.95f, 1.35f,  8},
    {"Assets Nature/Tree/Normal/Firewood/Oak_Firewood/Oak_Firewood_Pile_01.glb", 0.80f, 1.10f,  6},
    {"Assets Nature/Rocks/Moss/1 Color/Bricks/Brick_Pile_m_01.glb", 0.85f, 1.15f, 6},
    {"Assets Nature/Tree/Automn/Stumps/Oak_Stump_01.glb",     0.95f, 1.20f,  4},
};

constexpr BiomePatch kAutumnPatches[] = {
    // nom               poids tree    bush    flower  grass   rock    prop
    {"autumn_forest",     22,  0.55f,  0.05f,  0.02f,  0.06f,  0.02f,  0.05f},
    {"mushroom_carpet",   12,  0.10f,  0.05f,  0.02f,  0.06f,  0.02f,  0.55f},
    {"dead_meadow",       18,  0.00f,  0.10f,  0.04f,  0.10f,  0.02f,  0.04f},
    {"rocky_slope",       10,  0.05f,  0.05f,  0.00f,  0.04f,  0.40f,  0.02f},
    {"sparse",            22,  0.10f,  0.04f,  0.04f,  0.08f,  0.02f,  0.05f},
    {"bare",              16,  0.00f,  0.00f,  0.00f,  0.00f,  0.00f,  0.00f},
};

// SNOW (3) - sapinières enneigées, rocaille blanche, vastes étendues nues

constexpr BiomeAsset kSnowTrees[] = {
    {"Assets Nature/Tree/Normal/Trees_Snow/No_Bottoms/Fir_Trees/OneSided/Fir_Tree_OneSided_m_Snow_02.glb",    0.95f, 1.30f, 10},
    {"Assets Nature/Tree/Normal/Trees_Snow/No_Bottoms/Fir_Trees/OneSided/Fir_Tree_OneSided_m_Snow_07.glb",    0.95f, 1.30f, 10},
    {"Assets Nature/Tree/Normal/Trees_Snow/No_Bottoms/Fir_Trees/OneSided/Fir_Tree_OneSided_s_Snow_03.glb",    0.90f, 1.20f,  8},
    {"Assets Nature/Tree/Normal/Trees_Snow/No_Bottoms/Fir_Trees/OneSided/Fir_Tree_OneSided_s_Snow_06.glb",    0.90f, 1.20f,  8},
    {"Assets Nature/Tree/Normal/Trees_Snow/No_Bottoms/Pine_Trees/OneSided/Pine_Tree_OneSided_m_Snow_05.glb",  0.90f, 1.25f,  6},
    {"Assets Nature/Tree/Normal/Trees_Snow/No_Bottoms/Acacia_Trees/Acacia_Tree_l_Snow_04.glb",                0.90f, 1.20f,  4},
};

constexpr BiomeAsset kSnowBushes[] = {
    {"Assets Nature/Vegetations/Bushes/DeadBush/Dead_Bush_a_01.glb", 0.80f, 1.10f, 6},
    {"Assets Nature/Vegetations/Bushes/DeadBush/Dead_Bush_b_02.glb", 0.80f, 1.10f, 6},
};

constexpr BiomeAsset kSnowFlowers[] = {
    {"Assets Nature/Vegetations/Flowers/OneSided/Flower_e_OneS_08.glb", 0.70f, 0.90f, 1},
};

constexpr BiomeAsset kSnowGrass[] = {
    {"Assets Nature/Vegetations/Grass/Grass3D/Grass3D_a_07.glb", 0.70f, 1.00f, 4},
};

constexpr BiomeAsset kSnowRocks[] = {
    {"Assets Nature/Rocks/Snow/1 Color/Round_Rocks/Rock_Round_s_02.glb", 0.85f, 1.25f, 12},
    {"Assets Nature/Rocks/Snow/1 Color/Round_Rocks/Rock_Round_m_04.glb", 0.85f, 1.25f, 10},
    {"Assets Nature/Rocks/Snow/1 Color/Round_Rocks/Rock_Round_m_12.glb", 0.85f, 1.25f,  8},
    {"Assets Nature/Rocks/Snow/1 Color/Sharp_Rocks/Rock_Sharp_m_01.glb", 0.85f, 1.25f,  6},
};

constexpr BiomeAsset kSnowProps[] = {
    {"Assets Nature/Tree/Normal/Logs_Snow/Pine Logs/Pine_Log_Snow_01.glb", 0.85f, 1.15f, 6},
    {"Assets Nature/Rocks/Snow/1 Color/Crystals/Crystal_m_03.glb",         0.90f, 1.20f, 6},
    {"Assets Nature/Rocks/Snow/1 Color/Bricks/Brick_Pile_m_01.glb",        0.85f, 1.15f, 4},
    {"Assets Nature/Tree/Automn/Stumps/Oak_Stump_01.glb",                  0.85f, 1.15f, 4},
};

constexpr BiomePatch kSnowPatches[] = {
    // nom              poids tree    bush    flower  grass   rock    prop
    {"pine_forest",      18,  0.60f,  0.03f,  0.00f,  0.04f,  0.05f,  0.01f},
    {"snowy_rocks",      18,  0.05f,  0.02f,  0.00f,  0.02f,  0.12f,  0.00f},
    {"frozen_meadow",    14,  0.00f,  0.04f,  0.01f,  0.10f,  0.04f,  0.00f},
    {"sparse_taiga",     20,  0.15f,  0.04f,  0.00f,  0.04f,  0.08f,  0.02f},
    {"ice_field",        15,  0.00f,  0.00f,  0.00f,  0.00f,  0.08f,  0.40f},
    {"bare_snow",        30,  0.00f,  0.00f,  0.00f,  0.00f,  0.00f,  0.00f},
};

// catalogue principal des biomes
// les multiplicateurs permettent de tuner globalement le pourcentage de chaque
// catégorie sans toucher aux densités des patches.

const BiomeDef kBiomeDefs[static_cast<std::size_t>(BiomeId::COUNT)] = {
    // PLAINS
    {
        "Plains",
        /*tree*/ 1.00f, /*bush*/ 1.00f, /*flower*/ 1.00f,
        /*grass*/ 1.00f, /*rock*/ 1.00f, /*prop*/ 1.00f,
        makePatchList(kPlainsPatches),
        makePool(kPlainsTrees),
        makePool(kPlainsBushes),
        makePool(kPlainsFlowers),
        makePool(kPlainsGrass),
        makePool(kPlainsRocks),
        makePool(kPlainsProps),
    },
    // LUSH
    {
        "Lush",
        /*tree*/ 1.10f, /*bush*/ 1.20f, /*flower*/ 1.30f,
        /*grass*/ 1.20f, /*rock*/ 0.90f, /*prop*/ 1.20f,
        makePatchList(kLushPatches),
        makePool(kLushTrees),
        makePool(kLushBushes),
        makePool(kLushFlowers),
        makePool(kLushGrass),
        makePool(kLushRocks),
        makePool(kLushProps),
    },
    // AUTUMN
    {
        "Autumn",
        /*tree*/ 1.00f, /*bush*/ 0.90f, /*flower*/ 0.40f,
        /*grass*/ 0.80f, /*rock*/ 1.10f, /*prop*/ 1.30f,
        makePatchList(kAutumnPatches),
        makePool(kAutumnTrees),
        makePool(kAutumnBushes),
        makePool(kAutumnFlowers),
        makePool(kAutumnGrass),
        makePool(kAutumnRocks),
        makePool(kAutumnProps),
    },
    // SNOW
    {
        "Snow",
        /*tree*/ 2.40f, /*bush*/ 1.20f, /*flower*/ 0.15f,
        /*grass*/ 0.90f, /*rock*/ 3.60f, /*prop*/ 1.20f,
        makePatchList(kSnowPatches),
        makePool(kSnowTrees),
        makePool(kSnowBushes),
        makePool(kSnowFlowers),
        makePool(kSnowGrass),
        makePool(kSnowRocks),
        makePool(kSnowProps),
    },
};

} // namespace

const BiomeDef& getBiomeDef(BiomeId id) {
    const auto idx = static_cast<std::size_t>(id);
    if (idx >= static_cast<std::size_t>(BiomeId::COUNT)) {
        return kBiomeDefs[0];
    }
    return kBiomeDefs[idx];
}

const BiomePatch* selectPatch(const BiomeDef& def, float noise01) {
    if (def.patches.count == 0) return nullptr;

    // somme totale des poids
    float total = 0.0f;
    for (std::size_t i = 0; i < def.patches.count; ++i) {
        total += std::max(0.0f, def.patches.data[i].weight);
    }
    if (total <= 0.0f) return &def.patches.data[0];

    // clamp [0,1) puis projection sur la somme cumulée
    const float clamped = std::min(0.9999f, std::max(0.0f, noise01));
    float threshold = clamped * total;
    float acc = 0.0f;
    for (std::size_t i = 0; i < def.patches.count; ++i) {
        acc += std::max(0.0f, def.patches.data[i].weight);
        if (threshold < acc) return &def.patches.data[i];
    }
    return &def.patches.data[def.patches.count - 1];
}

} // namespace game::world
