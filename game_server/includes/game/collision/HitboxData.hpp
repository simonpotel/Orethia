#ifndef HITBOX_DATA_HPP
#define HITBOX_DATA_HPP

#include <array>
#include <cstdint>
#include <stdexcept>
#include <string>
#include <string_view>

struct AnimHitbox {
    float halfX;
    float halfY;
    float halfZ;
};

// fnv-1a 64 bits, résolu à la compilation
constexpr uint64_t fnv1a(std::string_view s) noexcept {
    uint64_t h = 0xcbf29ce484222325ULL;
    for (char c : s) {
        h ^= static_cast<uint64_t>(static_cast<unsigned char>(c));
        h *= 0x100000001b3ULL;
    }
    return h;
}

constexpr std::array<AnimHitbox, 1> ASSETS_NATURE_ROCKS_MOSS_1_COLOR_ROUND_ROCKS_ROCK_ROUND_M_11_HITBOXES = {{
    { 0.684553f, 0.388622f, 0.597251f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> ASSETS_NATURE_ROCKS_MOSS_1_COLOR_ROUND_ROCKS_ROCK_ROUND_M_12_HITBOXES = {{
    { 0.783144f, 0.211788f, 0.508907f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> ASSETS_NATURE_ROCKS_MOSS_1_COLOR_ROUND_ROCKS_ROCK_ROUND_M_14_HITBOXES = {{
    { 0.910272f, 0.234861f, 0.540990f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> ASSETS_NATURE_ROCKS_MOSS_1_COLOR_ROUND_ROCKS_ROCK_ROUND_M_16_HITBOXES = {{
    { 0.385000f, 0.745226f, 0.385000f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> ASSETS_NATURE_ROCKS_MOSS_1_COLOR_SHARP_ROCKS_ROCK_SHARP_M_01_HITBOXES = {{
    { 0.254211f, 0.984073f, 0.232658f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> ASSETS_NATURE_ROCKS_MOSS_1_COLOR_SHARP_ROCKS_ROCK_SHARP_M_02_HITBOXES = {{
    { 0.391866f, 0.911394f, 0.399588f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> ASSETS_NATURE_TREE_AUTOMN_TREES_NO_BOTTOMS_APPLE_TREES_APPLE_TREE_CRK_M_04_HITBOXES = {{
    { 4.342989f, 4.346438f, 2.791444f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> ASSETS_NATURE_TREE_AUTOMN_TREES_NO_BOTTOMS_APPLE_TREES_APPLE_TREE_M_01_HITBOXES = {{
    { 2.692709f, 3.747443f, 2.107161f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> ASSETS_NATURE_TREE_NORMAL_TREES_NO_BOTTOMS_FIR_TREES_ONESIDED_FIR_TREE_ONESIDED_M_01_HITBOXES = {{
    { 1.490735f, 3.376587f, 1.611043f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> ASSETS_NATURE_TREE_NORMAL_TREES_NO_BOTTOMS_FIR_TREES_ONESIDED_FIR_TREE_ONESIDED_M_04_HITBOXES = {{
    { 1.968627f, 3.159393f, 2.032048f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> ASSETS_NATURE_TREE_NORMAL_TREES_NO_BOTTOMS_FIR_TREES_ONESIDED_FIR_TREE_ONESIDED_M_07_HITBOXES = {{
    { 2.045340f, 3.506725f, 2.086208f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> ASSETS_NATURE_TREE_NORMAL_TREES_NO_BOTTOMS_FIR_TREES_ONESIDED_FIR_TREE_ONESIDED_S_01_HITBOXES = {{
    { 0.451060f, 1.325735f, 0.571620f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> ASSETS_NATURE_TREE_NORMAL_TREES_NO_BOTTOMS_SIMPLE_TREES_SIMPLE_TREE_M_01_HITBOXES = {{
    { 2.556418f, 3.329099f, 1.362821f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> ASSETS_NATURE_TREE_NORMAL_TREES_NO_BOTTOMS_SIMPLE_TREES_SIMPLE_TREE_M_05_HITBOXES = {{
    { 2.200148f, 3.556499f, 1.598786f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> ASSETS_NATURE_TREE_NORMAL_TREES_NO_BOTTOMS_SIMPLE_TREES_SIMPLE_TREE_S_01_HITBOXES = {{
    { 0.561927f, 2.007394f, 0.537297f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> ASSETS_NATURE_VEGETATIONS_BUSHES_BUSH_BUSH_A_M_01_HITBOXES = {{
    { 0.612418f, 0.998922f, 0.623125f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> ASSETS_NATURE_VEGETATIONS_BUSHES_BUSH_BUSH_A_M_02_HITBOXES = {{
    { 0.733757f, 1.120366f, 0.733757f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> ASSETS_NATURE_VEGETATIONS_BUSHES_BUSH_BUSH_B_M_01_HITBOXES = {{
    { 1.036526f, 0.935529f, 0.972431f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> ASSETS_NATURE_VEGETATIONS_BUSHES_BUSH_BUSH_B_M_02_HITBOXES = {{
    { 0.857081f, 0.810434f, 0.874544f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> ASSETS_NATURE_VEGETATIONS_BUSHES_BUSH_BUSH_C_M_01_HITBOXES = {{
    { 0.802942f, 0.622104f, 0.781454f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> ASSETS_NATURE_VEGETATIONS_BUSHES_BUSH_BUSH_D_M_01_HITBOXES = {{
    { 0.895390f, 0.715893f, 0.755950f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> ASSETS_NATURE_VEGETATIONS_BUSHES_DEADBUSH_DEAD_BUSH_A_01_HITBOXES = {{
    { 0.257567f, 0.718778f, 0.230830f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> ASSETS_NATURE_VEGETATIONS_BUSHES_DEADBUSH_DEAD_BUSH_B_01_HITBOXES = {{
    { 0.236561f, 0.228423f, 0.238851f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> ASSETS_NATURE_VEGETATIONS_FLOWERS_ONESIDED_FLOWER_A_ONES_01_HITBOXES = {{
    { 0.131888f, 0.410325f, 0.140315f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> ASSETS_NATURE_VEGETATIONS_FLOWERS_ONESIDED_FLOWER_A_ONES_03_HITBOXES = {{
    { 0.291655f, 0.421783f, 0.252623f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> ASSETS_NATURE_VEGETATIONS_FLOWERS_ONESIDED_FLOWER_B_ONES_02_HITBOXES = {{
    { 0.166819f, 0.212018f, 0.196408f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> ASSETS_NATURE_VEGETATIONS_FLOWERS_ONESIDED_FLOWER_B_ONES_03_HITBOXES = {{
    { 0.180949f, 0.249234f, 0.174556f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> ASSETS_NATURE_VEGETATIONS_FLOWERS_ONESIDED_FLOWER_B_ONES_05_HITBOXES = {{
    { 0.149551f, 0.229461f, 0.125962f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> ASSETS_NATURE_VEGETATIONS_FLOWERS_ONESIDED_FLOWER_C_ONES_04_HITBOXES = {{
    { 0.137083f, 0.195393f, 0.074588f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> ASSETS_NATURE_VEGETATIONS_FLOWERS_ONESIDED_FLOWER_C_ONES_07_HITBOXES = {{
    { 0.130930f, 0.221011f, 0.104193f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> ASSETS_NATURE_VEGETATIONS_FLOWERS_ONESIDED_FLOWER_C_ONES_09_HITBOXES = {{
    { 0.166215f, 0.219966f, 0.190621f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> ASSETS_NATURE_VEGETATIONS_FLOWERS_ONESIDED_FLOWER_D_ONES_01_HITBOXES = {{
    { 0.096364f, 0.164440f, 0.097658f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> ASSETS_NATURE_VEGETATIONS_FLOWERS_ONESIDED_FLOWER_D_ONES_02_HITBOXES = {{
    { 0.119217f, 0.123358f, 0.119747f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> ASSETS_NATURE_VEGETATIONS_FLOWERS_ONESIDED_FLOWER_D_ONES_06_HITBOXES = {{
    { 0.109759f, 0.142362f, 0.111400f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> ASSETS_NATURE_VEGETATIONS_FLOWERS_ONESIDED_FLOWER_E_ONES_02_HITBOXES = {{
    { 0.072224f, 0.187953f, 0.088471f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> ASSETS_NATURE_VEGETATIONS_FLOWERS_ONESIDED_FLOWER_E_ONES_05_HITBOXES = {{
    { 0.099600f, 0.182663f, 0.067004f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> ASSETS_NATURE_VEGETATIONS_FLOWERS_ONESIDED_FLOWER_E_ONES_07_HITBOXES = {{
    { 0.098643f, 0.192278f, 0.207391f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> ASSETS_NATURE_VEGETATIONS_GRASS_GRASS3D_GRASS3D_A_01_HITBOXES = {{
    { 0.135275f, 0.230538f, 0.027972f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> ASSETS_NATURE_VEGETATIONS_GRASS_GRASS3D_GRASS3D_A_02_HITBOXES = {{
    { 0.129112f, 0.229709f, 0.117400f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> ASSETS_NATURE_VEGETATIONS_GRASS_GRASS3D_GRASS3D_A_03_HITBOXES = {{
    { 0.143471f, 0.293830f, 0.112350f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> ASSETS_NATURE_VEGETATIONS_GRASS_GRASS3D_GRASS3D_A_04_HITBOXES = {{
    { 0.204776f, 0.282906f, 0.122615f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> ASSETS_NATURE_VEGETATIONS_GRASS_GRASS3D_GRASS3D_A_05_HITBOXES = {{
    { 0.246116f, 0.260139f, 0.357506f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> ASSETS_NATURE_VEGETATIONS_GRASS_GRASS3D_GRASS3D_B_01_HITBOXES = {{
    { 0.192710f, 0.206188f, 0.098600f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> ASSETS_NATURE_VEGETATIONS_GRASS_GRASS3D_GRASS3D_B_02_HITBOXES = {{
    { 0.235714f, 0.229023f, 0.168079f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> ASSETS_NATURE_VEGETATIONS_GRASS_GRASS3D_GRASS3D_B_03_HITBOXES = {{
    { 0.274260f, 0.226476f, 0.193268f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> ASSETS_NATURE_VEGETATIONS_GRASS_GRASS3D_GRASS3D_B_04_HITBOXES = {{
    { 0.363293f, 0.348779f, 0.423504f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> ASSETS_NATURE_VEGETATIONS_GRASS_GRASS3D_GRASS3D_B_06_HITBOXES = {{
    { 0.612807f, 0.232788f, 0.503488f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> ASSETS_NATURE_VEGETATIONS_GRASS_GRASS3D_GRASS3D_B_08_HITBOXES = {{
    { 1.133920f, 0.348779f, 0.985775f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> BOAT_HITBOXES = {{
    { 2.334378f, 1.004829f, 4.505357f }, // 0: static
}};

constexpr std::array<AnimHitbox, 25> BULL_HITBOXES = {{
    { 1.327315f, 2.302123f, 4.071087f }, // 0: Attack_Headbutt
    { 1.327315f, 2.302123f, 4.071087f }, // 1: Attack_Kick
    { 1.327315f, 2.302123f, 4.071087f }, // 2: Death
    { 1.327315f, 2.302123f, 4.071087f }, // 3: Eating
    { 1.327315f, 2.302123f, 4.071087f }, // 4: Gallop
    { 1.327315f, 2.302123f, 4.071087f }, // 5: Gallop_Jump
    { 1.327315f, 2.302123f, 4.071087f }, // 6: Idle_HitReact_Left
    { 1.327315f, 2.302123f, 4.071087f }, // 7: Idle_HitReact_Right
    { 1.327315f, 2.302123f, 4.071087f }, // 8: Jump_toIdle
    { 1.327315f, 2.302123f, 4.071087f }, // 9: Walk
    { 1.327315f, 2.302123f, 4.071087f }, // 10: Idle_Headlow
    { 1.327315f, 2.302123f, 4.071087f }, // 11: Idle_2
    { 1.327315f, 2.302123f, 4.071087f }, // 12: Idle
    { 1.327315f, 2.302123f, 4.071087f }, // 13: AnimalArmature|Attack_Headbutt
    { 1.327315f, 2.302123f, 4.071087f }, // 14: AnimalArmature|Attack_Kick
    { 1.327315f, 2.302123f, 4.071087f }, // 15: AnimalArmature|Death
    { 1.327315f, 2.302123f, 4.071087f }, // 16: AnimalArmature|Eating
    { 1.327315f, 2.302123f, 4.071087f }, // 17: AnimalArmature|Gallop
    { 1.327315f, 2.302123f, 4.071087f }, // 18: AnimalArmature|Gallop_Jump
    { 1.327315f, 2.302123f, 4.071087f }, // 19: AnimalArmature|Idle
    { 1.327315f, 2.302123f, 4.071087f }, // 20: AnimalArmature|Idle_2
    { 1.327315f, 2.302123f, 4.071087f }, // 21: AnimalArmature|Idle_Headlow
    { 1.327315f, 2.302123f, 4.071087f }, // 22: AnimalArmature|Idle_HitReact_Left
    { 1.327315f, 2.302123f, 4.071087f }, // 23: AnimalArmature|Jump_toIdle
    { 1.327315f, 2.302123f, 4.071087f }, // 24: AnimalArmature|Walk
}};

constexpr std::array<AnimHitbox, 1> CAMPFIRE_1_HITBOXES = {{
    { 0.838548f, 1.333557f, 0.792631f }, // 0: static
}};

constexpr std::array<AnimHitbox, 7> CHARACTERS_ARCHER_HITBOXES = {{
    { 0.938399f, 1.206929f, 0.822810f }, // 0: idle
    { 0.938399f, 1.093849f, 2.015579f }, // 1: run
    { 0.938399f, 1.093850f, 0.719819f }, // 2: run_onplace
    { 0.938399f, 1.470603f, 0.924782f }, // 3: tir
    { 0.938399f, 1.380907f, 0.791968f }, // 4: vise
    { 0.938399f, 1.211852f, 1.406228f }, // 5: walk
    { 0.938399f, 1.211852f, 0.810871f }, // 6: walk_onplace
}};

constexpr std::array<AnimHitbox, 11> CHARACTERS_HEALER_HITBOXES = {{
    { 1.000000f, 0.967146f, 0.445586f }, // 0: Armature.001_Idle.001
    { 1.000000f, 0.967146f, 0.445586f }, // 1: Armature.001_run.001
    { 1.000000f, 0.967146f, 0.445586f }, // 2: Armature.001_walk.001
    { 1.000000f, 0.967146f, 0.445586f }, // 3: die
    { 1.000000f, 0.967146f, 0.445586f }, // 4: heal
    { 1.000000f, 0.967146f, 0.445586f }, // 5: Idle.001
    { 1.000000f, 0.967146f, 0.445586f }, // 6: mixamo.com.001
    { 1.000000f, 0.967146f, 0.445586f }, // 7: run.001
    { 1.000000f, 0.967146f, 0.445586f }, // 8: run_onplace
    { 1.000000f, 0.967146f, 0.445586f }, // 9: walk.001
    { 1.000000f, 0.967146f, 0.445586f }, // 10: walk_onplace
}};

constexpr std::array<AnimHitbox, 9> CHARACTERS_SUPPORT_HITBOXES = {{
    { 1.461026f, 1.836992f, 1.540036f }, // 0: attaque_1
    { 1.531174f, 2.033649f, 1.497487f }, // 1: attaque_2
    { 1.683912f, 1.455384f, 1.086921f }, // 2: die
    { 0.938399f, 1.218111f, 0.699301f }, // 3: idle
    { 0.986440f, 1.268565f, 1.981538f }, // 4: run
    { 0.986438f, 1.268564f, 0.991074f }, // 5: run_onplace
    { 1.531174f, 2.033649f, 1.497487f }, // 6: usele
    { 0.938399f, 1.234605f, 1.434016f }, // 7: walk
    { 0.938399f, 1.234605f, 1.168549f }, // 8: walk_onplace
}};

constexpr std::array<AnimHitbox, 10> CHARACTERS_VIKING_HITBOXES = {{
    { 1.397690f, 1.194187f, 0.806698f }, // 0: die
    { 0.958089f, 1.523726f, 1.768418f }, // 1: fast_run_viking
    { 0.831623f, 1.000000f, 0.516268f }, // 2: idle_viking
    { 0.848835f, 1.000000f, 0.714925f }, // 3: mixamo.com.001
    { 0.848834f, 1.000000f, 1.408761f }, // 4: run
    { 0.848835f, 1.000000f, 0.714925f }, // 5: run_onplace
    { 1.322407f, 1.738095f, 1.284083f }, // 6: standing_melee_combo_attack_v2_viking
    { 0.928698f, 1.000000f, 1.170850f }, // 7: standing_walk_forward_viking
    { 0.831623f, 1.000000f, 0.882442f }, // 8: walk_onplace
    { 0.831623f, 1.000000f, 1.010723f }, // 9: walking_viking
}};

constexpr std::array<AnimHitbox, 25> COW_HITBOXES = {{
    { 1.156171f, 2.293322f, 4.033492f }, // 0: Attack_Headbutt
    { 1.156171f, 2.293322f, 4.033492f }, // 1: Attack_Kick
    { 1.156171f, 2.293322f, 4.033492f }, // 2: Death
    { 1.156171f, 2.293322f, 4.033492f }, // 3: Eating
    { 1.156171f, 2.293322f, 4.033492f }, // 4: Gallop
    { 1.156171f, 2.293322f, 4.033492f }, // 5: Gallop_Jump
    { 1.156171f, 2.293322f, 4.033492f }, // 6: Idle_HitReact_Left
    { 1.156171f, 2.293322f, 4.033492f }, // 7: Idle_HitReact_Right
    { 1.156171f, 2.293322f, 4.033492f }, // 8: Jump_toIdle
    { 1.156171f, 2.293322f, 4.033492f }, // 9: Walk
    { 1.156171f, 2.293322f, 4.033492f }, // 10: Idle_Headlow
    { 1.156171f, 2.293322f, 4.033492f }, // 11: Idle_2
    { 1.156171f, 2.293322f, 4.033492f }, // 12: Idle
    { 1.156171f, 2.293322f, 4.033492f }, // 13: AnimalArmature|Attack_Headbutt
    { 1.156171f, 2.293322f, 4.033492f }, // 14: AnimalArmature|Attack_Kick
    { 1.156171f, 2.293322f, 4.033492f }, // 15: AnimalArmature|Death
    { 1.156171f, 2.293322f, 4.033492f }, // 16: AnimalArmature|Eating
    { 1.156171f, 2.293322f, 4.033492f }, // 17: AnimalArmature|Gallop
    { 1.156171f, 2.293322f, 4.033492f }, // 18: AnimalArmature|Gallop_Jump
    { 1.156171f, 2.293322f, 4.033492f }, // 19: AnimalArmature|Idle
    { 1.156171f, 2.293322f, 4.033492f }, // 20: AnimalArmature|Idle_2
    { 1.156171f, 2.293322f, 4.033492f }, // 21: AnimalArmature|Idle_Headlow
    { 1.156171f, 2.293322f, 4.033492f }, // 22: AnimalArmature|Idle_HitReact_Left
    { 1.156171f, 2.293322f, 4.033492f }, // 23: AnimalArmature|Jump_toIdle
    { 1.156171f, 2.293322f, 4.033492f }, // 24: AnimalArmature|Walk
}};

constexpr std::array<AnimHitbox, 1> FLOWER_GROUP_HITBOXES = {{
    { 0.744238f, 1.027418f, 0.795564f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> HOUSE_HITBOXES = {{
    { 4.228280f, 5.321367f, 1.888923f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> MUSHROOM_1_HITBOXES = {{
    { 0.062435f, 0.069600f, 0.072094f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> ROCKS_HITBOXES = {{
    { 0.151830f, 0.040053f, 0.130932f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> SAIL_SHIP_HITBOXES = {{
    { 0.847529f, 1.924839f, 3.187714f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> SHIP_HITBOXES = {{
    { 7.716478f, 5.739516f, 2.650291f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> SHIPPING_PORT_HITBOXES = {{
    { 0.653954f, 0.485593f, 0.362113f }, // 0: static
}};

constexpr std::array<AnimHitbox, 26> STAG_HITBOXES = {{
    { 1.761406f, 2.869043f, 3.167700f }, // 0: Attack_Headbutt
    { 1.268044f, 2.909042f, 3.062600f }, // 1: Attack_Kick
    { 2.965937f, 3.027313f, 2.637582f }, // 2: Death
    { 1.268046f, 2.698655f, 3.161499f }, // 3: Eating
    { 1.291081f, 2.738032f, 2.587009f }, // 4: Gallop
    { 1.291023f, 3.439613f, 3.096573f }, // 5: Gallop_Jump
    { 1.775429f, 2.947062f, 2.422873f }, // 6: Idle_HitReact_Left
    { 1.769583f, 2.946629f, 2.422873f }, // 7: Idle_HitReact_Right
    { 1.291023f, 3.447675f, 3.061042f }, // 8: Jump_toIdle
    { 1.292182f, 2.703862f, 2.422873f }, // 9: Walk
    { 1.268043f, 2.752198f, 2.604516f }, // 10: Idle_Headlow
    { 1.506657f, 2.810141f, 2.422873f }, // 11: Idle_2
    { 1.483867f, 2.779348f, 2.422873f }, // 12: Idle
    { 1.761406f, 2.869043f, 3.167700f }, // 13: AnimalArmature|Attack_Headbutt
    { 1.268044f, 2.909042f, 3.062600f }, // 14: AnimalArmature|Attack_Kick
    { 2.965937f, 3.027313f, 2.637582f }, // 15: AnimalArmature|Death
    { 1.268046f, 2.698655f, 3.161499f }, // 16: AnimalArmature|Eating
    { 1.291081f, 2.738032f, 2.587009f }, // 17: AnimalArmature|Gallop
    { 1.291023f, 3.439613f, 3.096573f }, // 18: AnimalArmature|Gallop_Jump
    { 1.483867f, 2.779348f, 2.422873f }, // 19: AnimalArmature|Idle
    { 1.506657f, 2.810141f, 2.422873f }, // 20: AnimalArmature|Idle_2
    { 1.268043f, 2.752198f, 2.604516f }, // 21: AnimalArmature|Idle_Headlow
    { 1.775429f, 2.947062f, 2.422873f }, // 22: AnimalArmature|Idle_HitReact_Left
    { 1.769583f, 2.946629f, 2.422873f }, // 23: AnimalArmature|Idle_HitReact_Right
    { 1.291023f, 3.447675f, 3.061042f }, // 24: AnimalArmature|Jump_toIdle
    { 1.292182f, 2.703862f, 2.422873f }, // 25: AnimalArmature|Walk
}};

constexpr std::array<AnimHitbox, 1> TENT_HITBOXES = {{
    { 7.290245f, 5.162222f, 12.434097f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> TREE_HITBOXES = {{
    { 154.204800f, 254.543228f, 161.868797f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> WOOD_LOG_WITH_MOSS_HITBOXES = {{
    { 0.448318f, 0.344162f, 1.335148f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> BASE_CAMPFIRE_HITBOXES = {{
    { 0.221505f, 0.138234f, 0.216949f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> HEX_TILES_BASE_HEX_GRASS_HITBOXES = {{
    { 1.000000f, 1.000000f, 1.000000f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> HEX_TILES_BASE_HEX_GRASS_SLOPED_HIGH_HITBOXES = {{
    { 1.000000f, 1.000000f, 1.000000f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> HEX_TILES_BASE_HEX_GRASS_SLOPED_LOW_HITBOXES = {{
    { 1.000000f, 1.000000f, 1.000000f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> HEX_TILES_BASE_HEX_WATER_HITBOXES = {{
    { 1.000000f, 1.000000f, 1.000000f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> HEX_TILES_COAST_HEX_COAST_A_HITBOXES = {{
    { 1.000000f, 1.000000f, 1.000000f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> HEX_TILES_COAST_HEX_COAST_B_HITBOXES = {{
    { 1.000000f, 1.000000f, 1.000000f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> HEX_TILES_COAST_HEX_COAST_C_HITBOXES = {{
    { 1.000000f, 1.000000f, 1.000000f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> HEX_TILES_COAST_HEX_COAST_D_HITBOXES = {{
    { 1.000000f, 1.000000f, 1.000000f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> HEX_TILES_COAST_HEX_COAST_E_HITBOXES = {{
    { 1.000000f, 1.000000f, 1.000000f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> HEX_TILES_RIVERS_HEX_RIVER_A_HITBOXES = {{
    { 1.000000f, 1.000000f, 1.000000f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> HEX_TILES_RIVERS_HEX_RIVER_B_HITBOXES = {{
    { 1.000000f, 1.000000f, 1.000000f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> HEX_TILES_RIVERS_HEX_RIVER_D_HITBOXES = {{
    { 1.000000f, 1.000000f, 1.000000f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> HEX_TILES_RIVERS_HEX_RIVER_E_HITBOXES = {{
    { 1.000000f, 1.000000f, 1.000000f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> HEX_TILES_RIVERS_HEX_RIVER_F_HITBOXES = {{
    { 1.000000f, 1.000000f, 1.000000f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> HEX_TILES_RIVERS_HEX_RIVER_CROSSING_A_HITBOXES = {{
    { 1.000000f, 1.000000f, 1.000000f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> HEX_TILES_RIVERS_HEX_RIVER_CROSSING_B_HITBOXES = {{
    { 1.000000f, 1.000000f, 1.000000f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> HEX_TILES_ROADS_HEX_ROAD_A_HITBOXES = {{
    { 1.000000f, 1.000000f, 1.000000f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> HEX_TILES_ROADS_HEX_ROAD_B_HITBOXES = {{
    { 1.000000f, 1.000000f, 1.000000f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> HEX_TILES_ROADS_HEX_ROAD_D_HITBOXES = {{
    { 1.000000f, 1.000000f, 1.000000f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> HEX_TILES_ROADS_HEX_ROAD_E_HITBOXES = {{
    { 1.000000f, 1.000000f, 1.000000f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> HEX_TILES_ROADS_HEX_ROAD_F_HITBOXES = {{
    { 1.000000f, 1.000000f, 1.000000f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> HEX_TILES_ROADS_HEX_ROAD_M_HITBOXES = {{
    { 1.000000f, 1.000000f, 1.000000f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> LAMP1_HITBOXES = {{
    { 0.456734f, 1.609058f, 1.039665f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> LAMP3_HITBOXES = {{
    { 0.456734f, 1.609058f, 1.039665f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> TULIP_3_HITBOXES = {{
    { 0.485396f, 0.623083f, 0.455904f }, // 0: static
}};

constexpr std::array<AnimHitbox, 24> ADVENTURER_HITBOXES = {{
    { 0.258929f, 0.893961f, 0.317393f }, // 0: CharacterArmature|Death
    { 0.258929f, 0.893961f, 0.317393f }, // 1: CharacterArmature|Gun_Shoot
    { 0.258929f, 0.893961f, 0.317393f }, // 2: CharacterArmature|HitRecieve
    { 0.258929f, 0.893961f, 0.317393f }, // 3: CharacterArmature|HitRecieve_2
    { 0.258929f, 0.893961f, 0.317393f }, // 4: CharacterArmature|Idle
    { 0.258929f, 0.893961f, 0.317393f }, // 5: CharacterArmature|Idle_Gun
    { 0.258929f, 0.893961f, 0.317393f }, // 6: CharacterArmature|Idle_Gun_Pointing
    { 0.258929f, 0.893961f, 0.317393f }, // 7: CharacterArmature|Idle_Gun_Shoot
    { 0.258929f, 0.893961f, 0.317393f }, // 8: CharacterArmature|Idle_Neutral
    { 0.258929f, 0.893961f, 0.317393f }, // 9: CharacterArmature|Idle_Sword
    { 0.258929f, 0.893961f, 0.317393f }, // 10: CharacterArmature|Interact
    { 0.258929f, 0.893961f, 0.317393f }, // 11: CharacterArmature|Kick_Left
    { 0.258929f, 0.893961f, 0.317393f }, // 12: CharacterArmature|Kick_Right
    { 0.258929f, 0.893961f, 0.317393f }, // 13: CharacterArmature|Punch_Left
    { 0.258929f, 0.893961f, 0.317393f }, // 14: CharacterArmature|Punch_Right
    { 0.258929f, 0.893961f, 0.317393f }, // 15: CharacterArmature|Roll
    { 0.258929f, 0.893961f, 0.317393f }, // 16: CharacterArmature|Run
    { 0.258929f, 0.893961f, 0.317393f }, // 17: CharacterArmature|Run_Back
    { 0.258929f, 0.893961f, 0.317393f }, // 18: CharacterArmature|Run_Left
    { 0.258929f, 0.893961f, 0.317393f }, // 19: CharacterArmature|Run_Right
    { 0.258929f, 0.893961f, 0.317393f }, // 20: CharacterArmature|Run_Shoot
    { 0.258929f, 0.893961f, 0.317393f }, // 21: CharacterArmature|Sword_Slash
    { 0.258929f, 0.893961f, 0.317393f }, // 22: CharacterArmature|Walk
    { 0.258929f, 0.893961f, 0.317393f }, // 23: CharacterArmature|Wave
}};

constexpr std::array<AnimHitbox, 24> ADVENTURER_1_HITBOXES = {{
    { 0.302480f, 0.913474f, 0.360192f }, // 0: CharacterArmature|Death
    { 0.302480f, 0.913474f, 0.360192f }, // 1: CharacterArmature|Gun_Shoot
    { 0.302480f, 0.913474f, 0.360192f }, // 2: CharacterArmature|HitRecieve
    { 0.302480f, 0.913474f, 0.360192f }, // 3: CharacterArmature|HitRecieve_2
    { 0.302480f, 0.913474f, 0.360192f }, // 4: CharacterArmature|Idle
    { 0.302480f, 0.913474f, 0.360192f }, // 5: CharacterArmature|Idle_Gun
    { 0.302480f, 0.913474f, 0.360192f }, // 6: CharacterArmature|Idle_Gun_Pointing
    { 0.302480f, 0.913474f, 0.360192f }, // 7: CharacterArmature|Idle_Gun_Shoot
    { 0.302480f, 0.913474f, 0.360192f }, // 8: CharacterArmature|Idle_Neutral
    { 0.302480f, 0.913474f, 0.360192f }, // 9: CharacterArmature|Idle_Sword
    { 0.302480f, 0.913474f, 0.360192f }, // 10: CharacterArmature|Interact
    { 0.302480f, 0.913474f, 0.360192f }, // 11: CharacterArmature|Kick_Left
    { 0.302480f, 0.913474f, 0.360192f }, // 12: CharacterArmature|Kick_Right
    { 0.302480f, 0.913474f, 0.360192f }, // 13: CharacterArmature|Punch_Left
    { 0.302480f, 0.913474f, 0.360192f }, // 14: CharacterArmature|Punch_Right
    { 0.302480f, 0.913474f, 0.360192f }, // 15: CharacterArmature|Roll
    { 0.302480f, 0.913474f, 0.360192f }, // 16: CharacterArmature|Run
    { 0.302480f, 0.913474f, 0.360192f }, // 17: CharacterArmature|Run_Back
    { 0.302480f, 0.913474f, 0.360192f }, // 18: CharacterArmature|Run_Left
    { 0.302480f, 0.913474f, 0.360192f }, // 19: CharacterArmature|Run_Right
    { 0.302480f, 0.913474f, 0.360192f }, // 20: CharacterArmature|Run_Shoot
    { 0.302480f, 0.913474f, 0.360192f }, // 21: CharacterArmature|Sword_Slash
    { 0.302480f, 0.913474f, 0.360192f }, // 22: CharacterArmature|Walk
    { 0.302480f, 0.913474f, 0.360192f }, // 23: CharacterArmature|Wave
}};

constexpr std::array<AnimHitbox, 1> ANCHOR_HITBOXES = {{
    { 0.073337f, 1.035693f, 1.032476f }, // 0: static
}};

constexpr std::array<AnimHitbox, 6> ANGLERFISH_HITBOXES = {{
    { 1.888354f, 1.685125f, 2.640344f }, // 0: Fish_Armature|Attack
    { 1.888354f, 1.685125f, 2.640344f }, // 1: Fish_Armature|Death
    { 1.888354f, 1.685125f, 2.640344f }, // 2: Fish_Armature|Out_Of_Water
    { 1.888354f, 1.685125f, 2.640344f }, // 3: Fish_Armature|Swimming_Fast
    { 1.888354f, 1.685125f, 2.640344f }, // 4: Fish_Armature|Swimming_Impulse
    { 1.888354f, 1.685125f, 2.640344f }, // 5: Fish_Armature|Swimming_Normal
}};

constexpr std::array<AnimHitbox, 1> BACKPACK_HITBOXES = {{
    { 0.533608f, 0.475295f, 0.401866f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> BLUEFLOWERS_HITBOXES = {{
    { 0.244744f, 0.414474f, 0.306840f }, // 0: static
}};

constexpr std::array<AnimHitbox, 3> BRIDGE_HITBOXES = {{
    { 3.196034f, 0.813484f, 1.019969f }, // 0: Bridge-wooden-lighter|Fisher|Take 001|BaseLayer
    { 3.196034f, 0.813484f, 1.019969f }, // 1: Bridge-wooden-lighter|Fisher|Take 001|BaseLayer.001
    { 3.196034f, 0.813484f, 1.019969f }, // 2: Bridge-wooden-lighter|Fisher|Take 001|BaseLayer.002
}};

constexpr std::array<AnimHitbox, 6> BUTTERFLY_FISH_HITBOXES = {{
    { 1.655437f, 1.434028f, 2.328859f }, // 0: Fish_Armature|Attack
    { 1.655437f, 1.434028f, 2.328859f }, // 1: Fish_Armature|Death
    { 1.655437f, 1.434028f, 2.328859f }, // 2: Fish_Armature|Out_Of_Water
    { 1.655437f, 1.434028f, 2.328859f }, // 3: Fish_Armature|Swimming_Fast
    { 1.655437f, 1.434028f, 2.328859f }, // 4: Fish_Armature|Swimming_Impulse
    { 1.655437f, 1.434028f, 2.328859f }, // 5: Fish_Armature|Swimming_Normal
}};

constexpr std::array<AnimHitbox, 1> CAMP_FIRE_HITBOXES = {{
    { 34.710819f, 45.663693f, 40.828419f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> CAMPFIRE_HITBOXES = {{
    { 0.215000f, 0.140617f, 0.134616f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> CRAYFISH_HITBOXES = {{
    { 22.809015f, 9.631388f, 42.989735f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> DOCK__1__HITBOXES = {{
    { 1.092102f, 1.506344f, 1.328405f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> DOCK_LONG_HITBOXES = {{
    { 4.606570f, 3.901491f, 10.843830f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> DOCK_STAIRS_HITBOXES = {{
    { 4.347898f, 3.812703f, 4.736835f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> DOCK_WIDE_HITBOXES = {{
    { 7.313194f, 3.840163f, 10.843830f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> DOCK_HITBOXES = {{
    { 0.262161f, 0.232877f, 0.609398f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> DOCKS_HITBOXES = {{
    { 1.150329f, 0.625411f, 1.438766f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> FISH_HITBOXES = {{
    { 2.363079f, 5.710139f, 6.226232f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> GRASS__1__HITBOXES = {{
    { 0.922374f, 0.255587f, 0.248652f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> GRASS_WISPY_HITBOXES = {{
    { 0.770036f, 0.835901f, 0.796858f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> GRASS_HITBOXES = {{
    { 0.291525f, 0.143642f, 0.318411f }, // 0: static
}};

constexpr std::array<AnimHitbox, 26> HORSE_HITBOXES = {{
    { 0.705752f, 2.416869f, 2.845572f }, // 0: Attack_Headbutt
    { 0.705752f, 2.416869f, 2.845572f }, // 1: Attack_Kick
    { 0.705752f, 2.416869f, 2.845572f }, // 2: Death
    { 0.705752f, 2.416869f, 2.845572f }, // 3: Eating
    { 0.705752f, 2.416869f, 2.845572f }, // 4: Gallop_Jump
    { 0.705752f, 2.416869f, 2.845572f }, // 5: Gallop
    { 0.705752f, 2.416869f, 2.845572f }, // 6: Idle_HitReact_Left
    { 0.705752f, 2.416869f, 2.845572f }, // 7: Idle_HitReact_Right
    { 0.705752f, 2.416869f, 2.845572f }, // 8: Jump_toIdle
    { 0.705752f, 2.416869f, 2.845572f }, // 9: Walk
    { 0.705752f, 2.416869f, 2.845572f }, // 10: Idle_Headlow
    { 0.705752f, 2.416869f, 2.845572f }, // 11: Idle_2
    { 0.705752f, 2.416869f, 2.845572f }, // 12: Idle
    { 0.705752f, 2.416869f, 2.845572f }, // 13: AnimalArmature|Attack_Headbutt
    { 0.705752f, 2.416869f, 2.845572f }, // 14: AnimalArmature|Attack_Kick
    { 0.705752f, 2.416869f, 2.845572f }, // 15: AnimalArmature|Death
    { 0.705752f, 2.416869f, 2.845572f }, // 16: AnimalArmature|Eating
    { 0.705752f, 2.416869f, 2.845572f }, // 17: AnimalArmature|Gallop
    { 0.705752f, 2.416869f, 2.845572f }, // 18: AnimalArmature|Gallop_Jump
    { 0.705752f, 2.416869f, 2.845572f }, // 19: AnimalArmature|Idle
    { 0.705752f, 2.416869f, 2.845572f }, // 20: AnimalArmature|Idle_2
    { 0.705752f, 2.416869f, 2.845572f }, // 21: AnimalArmature|Idle_Headlow
    { 0.705752f, 2.416869f, 2.845572f }, // 22: AnimalArmature|Idle_HitReact_Left
    { 0.705752f, 2.416869f, 2.845572f }, // 23: AnimalArmature|Idle_HitReact_Right
    { 0.705752f, 2.416869f, 2.845572f }, // 24: AnimalArmature|Jump_toIdle
    { 0.705752f, 2.416869f, 2.845572f }, // 25: AnimalArmature|Walk
}};

constexpr std::array<AnimHitbox, 1> HOUSE__1__HITBOXES = {{
    { 6.771204f, 3.387031f, 2.297413f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> ICEBERG_HITBOXES = {{
    { 190.927994f, 283.762497f, 205.998001f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> ISLAND_HITBOXES = {{
    { 52.239716f, 22.164000f, 53.439697f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> LADYBUG_HITBOXES = {{
    { 27.687307f, 9.435243f, 27.746313f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> LANDING_PAD_HITBOXES = {{
    { 1.250000f, 0.250002f, 1.250000f }, // 0: static
}};

constexpr std::array<AnimHitbox, 6> LIONFISH_HITBOXES = {{
    { 1.902612f, 2.608075f, 3.159920f }, // 0: Fish_Armature|Attack
    { 1.902612f, 2.608075f, 3.159920f }, // 1: Fish_Armature|Death
    { 1.902612f, 2.608075f, 3.159920f }, // 2: Fish_Armature|Out_Of_Water
    { 1.902612f, 2.608075f, 3.159920f }, // 3: Fish_Armature|Swimming_Fast
    { 1.902612f, 2.608075f, 3.159920f }, // 4: Fish_Armature|Swimming_Impulse
    { 1.902612f, 2.608075f, 3.159920f }, // 5: Fish_Armature|Swimming_Normal
}};

constexpr std::array<AnimHitbox, 1> MEDIEVAL_BLUE_BUILDING_ARCHERYRANGE_BLUE_HITBOXES = {{
    { 1.000000f, 1.000000f, 1.000000f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> MEDIEVAL_BLUE_BUILDING_BARRACKS_BLUE_HITBOXES = {{
    { 1.000000f, 1.000000f, 1.000000f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> MEDIEVAL_BLUE_BUILDING_BLACKSMITH_BLUE_HITBOXES = {{
    { 1.000000f, 1.000000f, 1.000000f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> MEDIEVAL_BLUE_BUILDING_CASTLE_BLUE_HITBOXES = {{
    { 1.000000f, 1.000000f, 1.000000f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> MEDIEVAL_BLUE_BUILDING_CHURCH_BLUE_HITBOXES = {{
    { 1.000000f, 1.000000f, 1.000000f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> MEDIEVAL_BLUE_BUILDING_HOME_A_BLUE_HITBOXES = {{
    { 1.000000f, 1.000000f, 1.000000f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> MEDIEVAL_BLUE_BUILDING_HOME_B_BLUE_HITBOXES = {{
    { 1.000000f, 1.000000f, 1.000000f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> MEDIEVAL_BLUE_BUILDING_LUMBERMILL_BLUE_HITBOXES = {{
    { 1.000000f, 1.000000f, 1.000000f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> MEDIEVAL_BLUE_BUILDING_MARKET_BLUE_HITBOXES = {{
    { 1.000000f, 1.000000f, 1.000000f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> MEDIEVAL_BLUE_BUILDING_MINE_BLUE_HITBOXES = {{
    { 1.000000f, 1.000000f, 1.000000f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> MEDIEVAL_BLUE_BUILDING_TAVERN_BLUE_HITBOXES = {{
    { 1.000000f, 1.000000f, 1.000000f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> MEDIEVAL_BLUE_BUILDING_TOWER_A_BLUE_HITBOXES = {{
    { 1.000000f, 1.000000f, 1.000000f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> MEDIEVAL_BLUE_BUILDING_TOWER_BASE_BLUE_HITBOXES = {{
    { 1.000000f, 1.000000f, 1.000000f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> MEDIEVAL_BLUE_BUILDING_TOWER_B_BLUE_HITBOXES = {{
    { 1.000000f, 1.000000f, 1.000000f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> MEDIEVAL_BLUE_BUILDING_TOWER_CATAPULT_BLUE_HITBOXES = {{
    { 1.000000f, 1.000000f, 1.000000f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> MEDIEVAL_BLUE_BUILDING_WATERMILL_BLUE_HITBOXES = {{
    { 1.000000f, 1.000000f, 1.000000f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> MEDIEVAL_BLUE_BUILDING_WELL_BLUE_HITBOXES = {{
    { 1.000000f, 1.000000f, 1.000000f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> MEDIEVAL_BLUE_BUILDING_WINDMILL_BLUE_HITBOXES = {{
    { 1.000000f, 1.000000f, 1.000000f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> MEDIEVAL_GREEN_BUILDING_ARCHERYRANGE_GREEN_HITBOXES = {{
    { 1.000000f, 1.000000f, 1.000000f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> MEDIEVAL_GREEN_BUILDING_BARRACKS_GREEN_HITBOXES = {{
    { 1.000000f, 1.000000f, 1.000000f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> MEDIEVAL_GREEN_BUILDING_BLACKSMITH_GREEN_HITBOXES = {{
    { 1.000000f, 1.000000f, 1.000000f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> MEDIEVAL_GREEN_BUILDING_CASTLE_GREEN_HITBOXES = {{
    { 1.000000f, 1.000000f, 1.000000f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> MEDIEVAL_GREEN_BUILDING_CHURCH_GREEN_HITBOXES = {{
    { 1.000000f, 1.000000f, 1.000000f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> MEDIEVAL_GREEN_BUILDING_HOME_A_GREEN_HITBOXES = {{
    { 1.000000f, 1.000000f, 1.000000f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> MEDIEVAL_GREEN_BUILDING_HOME_B_GREEN_HITBOXES = {{
    { 1.000000f, 1.000000f, 1.000000f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> MEDIEVAL_GREEN_BUILDING_LUMBERMILL_GREEN_HITBOXES = {{
    { 1.000000f, 1.000000f, 1.000000f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> MEDIEVAL_GREEN_BUILDING_MARKET_GREEN_HITBOXES = {{
    { 1.000000f, 1.000000f, 1.000000f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> MEDIEVAL_GREEN_BUILDING_MINE_GREEN_HITBOXES = {{
    { 1.000000f, 1.000000f, 1.000000f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> MEDIEVAL_GREEN_BUILDING_TAVERN_GREEN_HITBOXES = {{
    { 1.000000f, 1.000000f, 1.000000f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> MEDIEVAL_GREEN_BUILDING_TOWER_A_GREEN_HITBOXES = {{
    { 1.000000f, 1.000000f, 1.000000f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> MEDIEVAL_GREEN_BUILDING_TOWER_BASE_GREEN_HITBOXES = {{
    { 1.000000f, 1.000000f, 1.000000f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> MEDIEVAL_GREEN_BUILDING_TOWER_B_GREEN_HITBOXES = {{
    { 1.000000f, 1.000000f, 1.000000f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> MEDIEVAL_GREEN_BUILDING_TOWER_CATAPULT_GREEN_HITBOXES = {{
    { 1.000000f, 1.000000f, 1.000000f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> MEDIEVAL_GREEN_BUILDING_WATERMILL_GREEN_HITBOXES = {{
    { 1.000000f, 1.000000f, 1.000000f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> MEDIEVAL_GREEN_BUILDING_WELL_GREEN_HITBOXES = {{
    { 1.000000f, 1.000000f, 1.000000f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> MEDIEVAL_GREEN_BUILDING_WINDMILL_GREEN_HITBOXES = {{
    { 1.000000f, 1.000000f, 1.000000f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> MEDIEVAL_NEUTRAL_BUILDING_BRIDGE_A_HITBOXES = {{
    { 1.000000f, 1.000000f, 1.000000f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> MEDIEVAL_NEUTRAL_BUILDING_BRIDGE_B_HITBOXES = {{
    { 1.000000f, 1.000000f, 1.000000f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> MEDIEVAL_NEUTRAL_BUILDING_DESTROYED_HITBOXES = {{
    { 1.000000f, 1.000000f, 1.000000f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> MEDIEVAL_NEUTRAL_BUILDING_DIRT_HITBOXES = {{
    { 1.000000f, 1.000000f, 1.000000f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> MEDIEVAL_NEUTRAL_BUILDING_GRAIN_HITBOXES = {{
    { 1.000000f, 1.000000f, 1.000000f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> MEDIEVAL_NEUTRAL_BUILDING_SCAFFOLDING_HITBOXES = {{
    { 1.000000f, 1.000000f, 1.000000f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> MEDIEVAL_NEUTRAL_BUILDING_STAGE_A_HITBOXES = {{
    { 1.000000f, 1.000000f, 1.000000f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> MEDIEVAL_NEUTRAL_BUILDING_STAGE_B_HITBOXES = {{
    { 1.000000f, 1.000000f, 1.000000f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> MEDIEVAL_NEUTRAL_BUILDING_STAGE_C_HITBOXES = {{
    { 1.000000f, 1.000000f, 1.000000f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> MEDIEVAL_NEUTRAL_FENCE_STONE_STRAIGHT_HITBOXES = {{
    { 1.000000f, 1.000000f, 1.000000f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> MEDIEVAL_NEUTRAL_FENCE_STONE_STRAIGHT_GATE_HITBOXES = {{
    { 1.000000f, 1.000000f, 1.000000f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> MEDIEVAL_NEUTRAL_FENCE_WOOD_STRAIGHT_HITBOXES = {{
    { 1.000000f, 1.000000f, 1.000000f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> MEDIEVAL_NEUTRAL_FENCE_WOOD_STRAIGHT_GATE_HITBOXES = {{
    { 1.000000f, 1.000000f, 1.000000f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> MEDIEVAL_NEUTRAL_PROJECTILE_CATAPULT_HITBOXES = {{
    { 1.000000f, 1.000000f, 1.000000f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> MEDIEVAL_NEUTRAL_WALL_CORNER_A_GATE_HITBOXES = {{
    { 1.000000f, 1.000000f, 1.000000f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> MEDIEVAL_NEUTRAL_WALL_CORNER_A_INSIDE_HITBOXES = {{
    { 1.000000f, 1.000000f, 1.000000f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> MEDIEVAL_NEUTRAL_WALL_CORNER_A_OUTSIDE_HITBOXES = {{
    { 1.000000f, 1.000000f, 1.000000f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> MEDIEVAL_NEUTRAL_WALL_CORNER_B_INSIDE_HITBOXES = {{
    { 1.000000f, 1.000000f, 1.000000f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> MEDIEVAL_NEUTRAL_WALL_CORNER_B_OUTSIDE_HITBOXES = {{
    { 1.000000f, 1.000000f, 1.000000f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> MEDIEVAL_NEUTRAL_WALL_STRAIGHT_HITBOXES = {{
    { 1.000000f, 1.000000f, 1.000000f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> MEDIEVAL_NEUTRAL_WALL_STRAIGHT_GATE_HITBOXES = {{
    { 1.000000f, 1.000000f, 1.000000f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> MEDIEVAL_RED_BUILDING_ARCHERYRANGE_RED_HITBOXES = {{
    { 1.000000f, 1.000000f, 1.000000f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> MEDIEVAL_RED_BUILDING_BARRACKS_RED_HITBOXES = {{
    { 1.000000f, 1.000000f, 1.000000f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> MEDIEVAL_RED_BUILDING_BLACKSMITH_RED_HITBOXES = {{
    { 1.000000f, 1.000000f, 1.000000f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> MEDIEVAL_RED_BUILDING_CASTLE_RED_HITBOXES = {{
    { 1.000000f, 1.000000f, 1.000000f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> MEDIEVAL_RED_BUILDING_CHURCH_RED_HITBOXES = {{
    { 1.000000f, 1.000000f, 1.000000f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> MEDIEVAL_RED_BUILDING_HOME_A_RED_HITBOXES = {{
    { 1.000000f, 1.000000f, 1.000000f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> MEDIEVAL_RED_BUILDING_HOME_B_RED_HITBOXES = {{
    { 1.000000f, 1.000000f, 1.000000f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> MEDIEVAL_RED_BUILDING_LUMBERMILL_RED_HITBOXES = {{
    { 1.000000f, 1.000000f, 1.000000f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> MEDIEVAL_RED_BUILDING_MARKET_RED_HITBOXES = {{
    { 1.000000f, 1.000000f, 1.000000f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> MEDIEVAL_RED_BUILDING_MINE_RED_HITBOXES = {{
    { 1.000000f, 1.000000f, 1.000000f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> MEDIEVAL_RED_BUILDING_TAVERN_RED_HITBOXES = {{
    { 1.000000f, 1.000000f, 1.000000f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> MEDIEVAL_RED_BUILDING_TOWER_A_RED_HITBOXES = {{
    { 1.000000f, 1.000000f, 1.000000f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> MEDIEVAL_RED_BUILDING_TOWER_BASE_RED_HITBOXES = {{
    { 1.000000f, 1.000000f, 1.000000f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> MEDIEVAL_RED_BUILDING_TOWER_B_RED_HITBOXES = {{
    { 1.000000f, 1.000000f, 1.000000f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> MEDIEVAL_RED_BUILDING_TOWER_CATAPULT_RED_HITBOXES = {{
    { 1.000000f, 1.000000f, 1.000000f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> MEDIEVAL_RED_BUILDING_WATERMILL_RED_HITBOXES = {{
    { 1.000000f, 1.000000f, 1.000000f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> MEDIEVAL_RED_BUILDING_WELL_RED_HITBOXES = {{
    { 1.000000f, 1.000000f, 1.000000f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> MEDIEVAL_RED_BUILDING_WINDMILL_RED_HITBOXES = {{
    { 1.000000f, 1.000000f, 1.000000f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> MEDIEVAL_YELLOW_BUILDING_ARCHERYRANGE_YELLOW_HITBOXES = {{
    { 1.000000f, 1.000000f, 1.000000f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> MEDIEVAL_YELLOW_BUILDING_BARRACKS_YELLOW_HITBOXES = {{
    { 1.000000f, 1.000000f, 1.000000f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> MEDIEVAL_YELLOW_BUILDING_BLACKSMITH_YELLOW_HITBOXES = {{
    { 1.000000f, 1.000000f, 1.000000f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> MEDIEVAL_YELLOW_BUILDING_CASTLE_YELLOW_HITBOXES = {{
    { 1.000000f, 1.000000f, 1.000000f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> MEDIEVAL_YELLOW_BUILDING_CHURCH_YELLOW_HITBOXES = {{
    { 1.000000f, 1.000000f, 1.000000f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> MEDIEVAL_YELLOW_BUILDING_HOME_A_YELLOW_HITBOXES = {{
    { 1.000000f, 1.000000f, 1.000000f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> MEDIEVAL_YELLOW_BUILDING_HOME_B_YELLOW_HITBOXES = {{
    { 1.000000f, 1.000000f, 1.000000f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> MEDIEVAL_YELLOW_BUILDING_LUMBERMILL_YELLOW_HITBOXES = {{
    { 1.000000f, 1.000000f, 1.000000f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> MEDIEVAL_YELLOW_BUILDING_MARKET_YELLOW_HITBOXES = {{
    { 1.000000f, 1.000000f, 1.000000f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> MEDIEVAL_YELLOW_BUILDING_MINE_YELLOW_HITBOXES = {{
    { 1.000000f, 1.000000f, 1.000000f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> MEDIEVAL_YELLOW_BUILDING_TAVERN_YELLOW_HITBOXES = {{
    { 1.000000f, 1.000000f, 1.000000f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> MEDIEVAL_YELLOW_BUILDING_TOWER_A_YELLOW_HITBOXES = {{
    { 1.000000f, 1.000000f, 1.000000f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> MEDIEVAL_YELLOW_BUILDING_TOWER_BASE_YELLOW_HITBOXES = {{
    { 1.000000f, 1.000000f, 1.000000f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> MEDIEVAL_YELLOW_BUILDING_TOWER_B_YELLOW_HITBOXES = {{
    { 1.000000f, 1.000000f, 1.000000f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> MEDIEVAL_YELLOW_BUILDING_TOWER_CATAPULT_YELLOW_HITBOXES = {{
    { 1.000000f, 1.000000f, 1.000000f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> MEDIEVAL_YELLOW_BUILDING_WATERMILL_YELLOW_HITBOXES = {{
    { 1.000000f, 1.000000f, 1.000000f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> MEDIEVAL_YELLOW_BUILDING_WELL_YELLOW_HITBOXES = {{
    { 1.000000f, 1.000000f, 1.000000f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> MEDIEVAL_YELLOW_BUILDING_WINDMILL_YELLOW_HITBOXES = {{
    { 1.000000f, 1.000000f, 1.000000f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> MOUNTAIN_GROUP_HITBOXES = {{
    { 1.787690f, 1.222409f, 1.231465f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> MUSHROOM__2__HITBOXES = {{
    { 0.281850f, 0.231740f, 0.389556f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> MUSHROOM_HITBOXES = {{
    { 0.495977f, 0.429221f, 0.462124f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> OCEAN_HITBOXES = {{
    { 1000.859009f, 55.701249f, 1001.595001f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> PICKUP_HEALTH_HITBOXES = {{
    { 0.484710f, 0.501791f, 0.220082f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> PINKFLOWERCORAIL_HITBOXES = {{
    { 1.236505f, 0.699617f, 1.269036f }, // 0: static
}};

constexpr std::array<AnimHitbox, 14> PIRATE_CAPTAIN_HITBOXES = {{
    { 0.913865f, 0.930344f, 0.885285f }, // 0: CharacterArmature|CharacterArmature|CharacterArmature|Death|CharacterArmature|Dea
    { 0.836786f, 0.919323f, 0.845460f }, // 1: CharacterArmature|CharacterArmature|CharacterArmature|Duck|CharacterArmature|Duck
    { 0.873624f, 0.874596f, 0.798493f }, // 2: CharacterArmature|CharacterArmature|CharacterArmature|HitReact|CharacterArmature|
    { 0.796365f, 0.856023f, 0.764465f }, // 3: CharacterArmature|CharacterArmature|CharacterArmature|Idle|CharacterArmature|Idle
    { 0.750704f, 0.806956f, 0.693247f }, // 4: CharacterArmature|CharacterArmature|CharacterArmature|Jump_Idle|CharacterArmature
    { 0.750704f, 0.811364f, 0.793260f }, // 5: CharacterArmature|CharacterArmature|CharacterArmature|Jump_Land|CharacterArmature
    { 0.796365f, 0.856023f, 0.794053f }, // 6: CharacterArmature|CharacterArmature|CharacterArmature|Jump|CharacterArmature|Jump
    { 0.797276f, 0.856023f, 0.776490f }, // 7: CharacterArmature|CharacterArmature|CharacterArmature|No|CharacterArmature|No
    { 0.860030f, 0.806956f, 0.843760f }, // 8: CharacterArmature|CharacterArmature|CharacterArmature|Punch|CharacterArmature|Pun
    { 0.776244f, 0.990592f, 0.853519f }, // 9: CharacterArmature|CharacterArmature|CharacterArmature|Run|CharacterArmature|Run
    { 1.047473f, 1.005398f, 1.036528f }, // 10: CharacterArmature|CharacterArmature|CharacterArmature|Sword|CharacterArmature|Swo
    { 0.750704f, 0.903147f, 0.930799f }, // 11: CharacterArmature|CharacterArmature|CharacterArmature|Walk|CharacterArmature|Walk
    { 0.848032f, 0.959344f, 0.859002f }, // 12: CharacterArmature|CharacterArmature|CharacterArmature|Wave|CharacterArmature|Wave
    { 0.796365f, 0.856023f, 0.780227f }, // 13: CharacterArmature|CharacterArmature|CharacterArmature|Yes|CharacterArmature|Yes
}};

constexpr std::array<AnimHitbox, 1> ROCK_FLAT_GRASS_HITBOXES = {{
    { 0.893197f, 0.082500f, 0.723920f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> ROCK_FLAT_HITBOXES = {{
    { 0.893197f, 0.082500f, 0.723920f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> ROCK_LARGE__1__HITBOXES = {{
    { 4.271444f, 4.103186f, 3.809383f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> ROCK_LARGE_HITBOXES = {{
    { 3.835339f, 1.644253f, 3.666240f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> ROCK_HITBOXES = {{
    { 1.078002f, 1.731776f, 0.850234f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> SHACK_HITBOXES = {{
    { 0.455382f, 0.384250f, 0.587404f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> SHARK_HITBOXES = {{
    { 2.941528f, 2.594981f, 7.883146f }, // 0: Armature|Swim
}};

constexpr std::array<AnimHitbox, 1> SMALL_SHIP_HITBOXES = {{
    { 2.574552f, 0.996047f, 1.800599f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> STRUCTURE_ROOF_HITBOXES = {{
    { 0.266381f, 0.342232f, 0.251503f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> TENT_HALF_HITBOXES = {{
    { 0.269621f, 0.229875f, 0.281170f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> TROUT_HITBOXES = {{
    { 57.416000f, 174.548500f, 346.161499f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> WHALE_HITBOXES = {{
    { 1.945387f, 1.667536f, 5.022697f }, // 0: Armature|Swim
}};

constexpr std::array<AnimHitbox, 1> WIZARD_GNOME_HITBOXES = {{
    { 1.846332f, 2.723269f, 1.917002f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> WIZARDUS_MAXIMUS_HITBOXES = {{
    { 0.885355f, 0.973867f, 0.413966f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> WOOD_LOG_HITBOXES = {{
    { 2.320430f, 0.546756f, 2.284836f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> WOODEN_SIGN_HITBOXES = {{
    { 1.112160f, 1.039518f, 0.221823f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> WORKBENCH_ANVIL_HITBOXES = {{
    { 0.154613f, 0.137250f, 0.134387f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> WORKBENCH_HITBOXES = {{
    { 0.144387f, 0.127650f, 0.134387f }, // 0: static
}};

inline const AnimHitbox& getHitbox(std::string_view model, int animIndex) {
    switch (fnv1a(model)) {
    case 13323386684649918935ULL: // Assets Nature/Rocks/Moss/1 Color/Round_Rocks/Rock_Round_m_11.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Assets Nature/Rocks/Moss/1 Color/Round_Rocks/Rock_Round_m_11.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return ASSETS_NATURE_ROCKS_MOSS_1_COLOR_ROUND_ROCKS_ROCK_ROUND_M_11_HITBOXES[static_cast<size_t>(animIndex)];
    case 13747435391983770550ULL: // Assets Nature/Rocks/Moss/1 Color/Round_Rocks/Rock_Round_m_12.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Assets Nature/Rocks/Moss/1 Color/Round_Rocks/Rock_Round_m_12.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return ASSETS_NATURE_ROCKS_MOSS_1_COLOR_ROUND_ROCKS_ROCK_ROUND_M_12_HITBOXES[static_cast<size_t>(animIndex)];
    case 3407091459781849812ULL: // Assets Nature/Rocks/Moss/1 Color/Round_Rocks/Rock_Round_m_14.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Assets Nature/Rocks/Moss/1 Color/Round_Rocks/Rock_Round_m_14.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return ASSETS_NATURE_ROCKS_MOSS_1_COLOR_ROUND_ROCKS_ROCK_ROUND_M_14_HITBOXES[static_cast<size_t>(animIndex)];
    case 2093399511356210242ULL: // Assets Nature/Rocks/Moss/1 Color/Round_Rocks/Rock_Round_m_16.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Assets Nature/Rocks/Moss/1 Color/Round_Rocks/Rock_Round_m_16.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return ASSETS_NATURE_ROCKS_MOSS_1_COLOR_ROUND_ROCKS_ROCK_ROUND_M_16_HITBOXES[static_cast<size_t>(animIndex)];
    case 17898453477861611922ULL: // Assets Nature/Rocks/Moss/1 Color/Sharp_Rocks/Rock_Sharp_m_01.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Assets Nature/Rocks/Moss/1 Color/Sharp_Rocks/Rock_Sharp_m_01.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return ASSETS_NATURE_ROCKS_MOSS_1_COLOR_SHARP_ROCKS_ROCK_SHARP_M_01_HITBOXES[static_cast<size_t>(animIndex)];
    case 9031825582398086307ULL: // Assets Nature/Rocks/Moss/1 Color/Sharp_Rocks/Rock_Sharp_m_02.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Assets Nature/Rocks/Moss/1 Color/Sharp_Rocks/Rock_Sharp_m_02.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return ASSETS_NATURE_ROCKS_MOSS_1_COLOR_SHARP_ROCKS_ROCK_SHARP_M_02_HITBOXES[static_cast<size_t>(animIndex)];
    case 457567707408776810ULL: // Assets Nature/Tree/Automn/Trees/No_Bottoms/Apple_Trees/Apple_Tree_crk_m_04.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Assets Nature/Tree/Automn/Trees/No_Bottoms/Apple_Trees/Apple_Tree_crk_m_04.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return ASSETS_NATURE_TREE_AUTOMN_TREES_NO_BOTTOMS_APPLE_TREES_APPLE_TREE_CRK_M_04_HITBOXES[static_cast<size_t>(animIndex)];
    case 11717132625817397306ULL: // Assets Nature/Tree/Automn/Trees/No_Bottoms/Apple_Trees/Apple_Tree_m_01.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Assets Nature/Tree/Automn/Trees/No_Bottoms/Apple_Trees/Apple_Tree_m_01.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return ASSETS_NATURE_TREE_AUTOMN_TREES_NO_BOTTOMS_APPLE_TREES_APPLE_TREE_M_01_HITBOXES[static_cast<size_t>(animIndex)];
    case 4636040087264954805ULL: // Assets Nature/Tree/Normal/Trees/No_Bottoms/Fir_Trees/OneSided/Fir_Tree_OneSided_m_01.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Assets Nature/Tree/Normal/Trees/No_Bottoms/Fir_Trees/OneSided/Fir_Tree_OneSided_m_01.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return ASSETS_NATURE_TREE_NORMAL_TREES_NO_BOTTOMS_FIR_TREES_ONESIDED_FIR_TREE_ONESIDED_M_01_HITBOXES[static_cast<size_t>(animIndex)];
    case 12966874984239815146ULL: // Assets Nature/Tree/Normal/Trees/No_Bottoms/Fir_Trees/OneSided/Fir_Tree_OneSided_m_04.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Assets Nature/Tree/Normal/Trees/No_Bottoms/Fir_Trees/OneSided/Fir_Tree_OneSided_m_04.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return ASSETS_NATURE_TREE_NORMAL_TREES_NO_BOTTOMS_FIR_TREES_ONESIDED_FIR_TREE_ONESIDED_M_04_HITBOXES[static_cast<size_t>(animIndex)];
    case 7279715770639237723ULL: // Assets Nature/Tree/Normal/Trees/No_Bottoms/Fir_Trees/OneSided/Fir_Tree_OneSided_m_07.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Assets Nature/Tree/Normal/Trees/No_Bottoms/Fir_Trees/OneSided/Fir_Tree_OneSided_m_07.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return ASSETS_NATURE_TREE_NORMAL_TREES_NO_BOTTOMS_FIR_TREES_ONESIDED_FIR_TREE_ONESIDED_M_07_HITBOXES[static_cast<size_t>(animIndex)];
    case 12038926067459308407ULL: // Assets Nature/Tree/Normal/Trees/No_Bottoms/Fir_Trees/OneSided/Fir_Tree_OneSided_s_01.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Assets Nature/Tree/Normal/Trees/No_Bottoms/Fir_Trees/OneSided/Fir_Tree_OneSided_s_01.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return ASSETS_NATURE_TREE_NORMAL_TREES_NO_BOTTOMS_FIR_TREES_ONESIDED_FIR_TREE_ONESIDED_S_01_HITBOXES[static_cast<size_t>(animIndex)];
    case 10498676486675296533ULL: // Assets Nature/Tree/Normal/Trees/No_Bottoms/Simple_Trees/Simple_Tree_m_01.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Assets Nature/Tree/Normal/Trees/No_Bottoms/Simple_Trees/Simple_Tree_m_01.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return ASSETS_NATURE_TREE_NORMAL_TREES_NO_BOTTOMS_SIMPLE_TREES_SIMPLE_TREE_M_01_HITBOXES[static_cast<size_t>(animIndex)];
    case 8822414920946356881ULL: // Assets Nature/Tree/Normal/Trees/No_Bottoms/Simple_Trees/Simple_Tree_m_05.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Assets Nature/Tree/Normal/Trees/No_Bottoms/Simple_Trees/Simple_Tree_m_05.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return ASSETS_NATURE_TREE_NORMAL_TREES_NO_BOTTOMS_SIMPLE_TREES_SIMPLE_TREE_M_05_HITBOXES[static_cast<size_t>(animIndex)];
    case 43419266104238807ULL: // Assets Nature/Tree/Normal/Trees/No_Bottoms/Simple_Trees/Simple_Tree_s_01.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Assets Nature/Tree/Normal/Trees/No_Bottoms/Simple_Trees/Simple_Tree_s_01.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return ASSETS_NATURE_TREE_NORMAL_TREES_NO_BOTTOMS_SIMPLE_TREES_SIMPLE_TREE_S_01_HITBOXES[static_cast<size_t>(animIndex)];
    case 5979762319687431613ULL: // Assets Nature/Vegetations/Bushes/Bush/Bush_a_m_01.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Assets Nature/Vegetations/Bushes/Bush/Bush_a_m_01.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return ASSETS_NATURE_VEGETATIONS_BUSHES_BUSH_BUSH_A_M_01_HITBOXES[static_cast<size_t>(animIndex)];
    case 18079797742962376216ULL: // Assets Nature/Vegetations/Bushes/Bush/Bush_a_m_02.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Assets Nature/Vegetations/Bushes/Bush/Bush_a_m_02.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return ASSETS_NATURE_VEGETATIONS_BUSHES_BUSH_BUSH_A_M_02_HITBOXES[static_cast<size_t>(animIndex)];
    case 7053112347016484374ULL: // Assets Nature/Vegetations/Bushes/Bush/Bush_b_m_01.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Assets Nature/Vegetations/Bushes/Bush/Bush_b_m_01.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return ASSETS_NATURE_VEGETATIONS_BUSHES_BUSH_BUSH_B_M_01_HITBOXES[static_cast<size_t>(animIndex)];
    case 6629345114659454775ULL: // Assets Nature/Vegetations/Bushes/Bush/Bush_b_m_02.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Assets Nature/Vegetations/Bushes/Bush/Bush_b_m_02.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return ASSETS_NATURE_VEGETATIONS_BUSHES_BUSH_BUSH_B_M_02_HITBOXES[static_cast<size_t>(animIndex)];
    case 17495832583409923127ULL: // Assets Nature/Vegetations/Bushes/Bush/Bush_c_m_01.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Assets Nature/Vegetations/Bushes/Bush/Bush_c_m_01.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return ASSETS_NATURE_VEGETATIONS_BUSHES_BUSH_BUSH_C_M_01_HITBOXES[static_cast<size_t>(animIndex)];
    case 7407215899548112872ULL: // Assets Nature/Vegetations/Bushes/Bush/Bush_d_m_01.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Assets Nature/Vegetations/Bushes/Bush/Bush_d_m_01.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return ASSETS_NATURE_VEGETATIONS_BUSHES_BUSH_BUSH_D_M_01_HITBOXES[static_cast<size_t>(animIndex)];
    case 3520871305215156134ULL: // Assets Nature/Vegetations/Bushes/DeadBush/Dead_Bush_a_01.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Assets Nature/Vegetations/Bushes/DeadBush/Dead_Bush_a_01.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return ASSETS_NATURE_VEGETATIONS_BUSHES_DEADBUSH_DEAD_BUSH_A_01_HITBOXES[static_cast<size_t>(animIndex)];
    case 13947614281649818433ULL: // Assets Nature/Vegetations/Bushes/DeadBush/Dead_Bush_b_01.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Assets Nature/Vegetations/Bushes/DeadBush/Dead_Bush_b_01.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return ASSETS_NATURE_VEGETATIONS_BUSHES_DEADBUSH_DEAD_BUSH_B_01_HITBOXES[static_cast<size_t>(animIndex)];
    case 14544058116184766911ULL: // Assets Nature/Vegetations/Flowers/OneSided/Flower_a_OneS_01.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Assets Nature/Vegetations/Flowers/OneSided/Flower_a_OneS_01.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return ASSETS_NATURE_VEGETATIONS_FLOWERS_ONESIDED_FLOWER_A_ONES_01_HITBOXES[static_cast<size_t>(animIndex)];
    case 13207337996222417557ULL: // Assets Nature/Vegetations/Flowers/OneSided/Flower_a_OneS_03.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Assets Nature/Vegetations/Flowers/OneSided/Flower_a_OneS_03.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return ASSETS_NATURE_VEGETATIONS_FLOWERS_ONESIDED_FLOWER_A_ONES_03_HITBOXES[static_cast<size_t>(animIndex)];
    case 17320238456074668299ULL: // Assets Nature/Vegetations/Flowers/OneSided/Flower_b_OneS_02.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Assets Nature/Vegetations/Flowers/OneSided/Flower_b_OneS_02.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return ASSETS_NATURE_VEGETATIONS_FLOWERS_ONESIDED_FLOWER_B_ONES_02_HITBOXES[static_cast<size_t>(animIndex)];
    case 18166710756325657996ULL: // Assets Nature/Vegetations/Flowers/OneSided/Flower_b_OneS_03.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Assets Nature/Vegetations/Flowers/OneSided/Flower_b_OneS_03.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return ASSETS_NATURE_VEGETATIONS_FLOWERS_ONESIDED_FLOWER_B_ONES_03_HITBOXES[static_cast<size_t>(animIndex)];
    case 864523141503077518ULL: // Assets Nature/Vegetations/Flowers/OneSided/Flower_b_OneS_05.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Assets Nature/Vegetations/Flowers/OneSided/Flower_b_OneS_05.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return ASSETS_NATURE_VEGETATIONS_FLOWERS_ONESIDED_FLOWER_B_ONES_05_HITBOXES[static_cast<size_t>(animIndex)];
    case 2848530780496432154ULL: // Assets Nature/Vegetations/Flowers/OneSided/Flower_c_OneS_04.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Assets Nature/Vegetations/Flowers/OneSided/Flower_c_OneS_04.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return ASSETS_NATURE_VEGETATIONS_FLOWERS_ONESIDED_FLOWER_C_ONES_04_HITBOXES[static_cast<size_t>(animIndex)];
    case 3232718747939097547ULL: // Assets Nature/Vegetations/Flowers/OneSided/Flower_c_OneS_07.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Assets Nature/Vegetations/Flowers/OneSided/Flower_c_OneS_07.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return ASSETS_NATURE_VEGETATIONS_FLOWERS_ONESIDED_FLOWER_C_ONES_07_HITBOXES[static_cast<size_t>(animIndex)];
    case 11702455964545905293ULL: // Assets Nature/Vegetations/Flowers/OneSided/Flower_c_OneS_09.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Assets Nature/Vegetations/Flowers/OneSided/Flower_c_OneS_09.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return ASSETS_NATURE_VEGETATIONS_FLOWERS_ONESIDED_FLOWER_C_ONES_09_HITBOXES[static_cast<size_t>(animIndex)];
    case 8817760224752098136ULL: // Assets Nature/Vegetations/Flowers/OneSided/Flower_d_OneS_01.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Assets Nature/Vegetations/Flowers/OneSided/Flower_d_OneS_01.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return ASSETS_NATURE_VEGETATIONS_FLOWERS_ONESIDED_FLOWER_D_ONES_01_HITBOXES[static_cast<size_t>(animIndex)];
    case 15409070629996595453ULL: // Assets Nature/Vegetations/Flowers/OneSided/Flower_d_OneS_02.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Assets Nature/Vegetations/Flowers/OneSided/Flower_d_OneS_02.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return ASSETS_NATURE_VEGETATIONS_FLOWERS_ONESIDED_FLOWER_D_ONES_02_HITBOXES[static_cast<size_t>(animIndex)];
    case 7415739989164475097ULL: // Assets Nature/Vegetations/Flowers/OneSided/Flower_d_OneS_06.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Assets Nature/Vegetations/Flowers/OneSided/Flower_d_OneS_06.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return ASSETS_NATURE_VEGETATIONS_FLOWERS_ONESIDED_FLOWER_D_ONES_06_HITBOXES[static_cast<size_t>(animIndex)];
    case 6822118105900621426ULL: // Assets Nature/Vegetations/Flowers/OneSided/Flower_e_OneS_02.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Assets Nature/Vegetations/Flowers/OneSided/Flower_e_OneS_02.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return ASSETS_NATURE_VEGETATIONS_FLOWERS_ONESIDED_FLOWER_E_ONES_02_HITBOXES[static_cast<size_t>(animIndex)];
    case 9015210398630484871ULL: // Assets Nature/Vegetations/Flowers/OneSided/Flower_e_OneS_05.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Assets Nature/Vegetations/Flowers/OneSided/Flower_e_OneS_05.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return ASSETS_NATURE_VEGETATIONS_FLOWERS_ONESIDED_FLOWER_E_ONES_05_HITBOXES[static_cast<size_t>(animIndex)];
    case 13924559614124968925ULL: // Assets Nature/Vegetations/Flowers/OneSided/Flower_e_OneS_07.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Assets Nature/Vegetations/Flowers/OneSided/Flower_e_OneS_07.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return ASSETS_NATURE_VEGETATIONS_FLOWERS_ONESIDED_FLOWER_E_ONES_07_HITBOXES[static_cast<size_t>(animIndex)];
    case 884537951710922359ULL: // Assets Nature/Vegetations/Grass/Grass3D/Grass3D_a_01.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Assets Nature/Vegetations/Grass/Grass3D/Grass3D_a_01.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return ASSETS_NATURE_VEGETATIONS_GRASS_GRASS3D_GRASS3D_A_01_HITBOXES[static_cast<size_t>(animIndex)];
    case 1063703429258061654ULL: // Assets Nature/Vegetations/Grass/Grass3D/Grass3D_a_02.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Assets Nature/Vegetations/Grass/Grass3D/Grass3D_a_02.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return ASSETS_NATURE_VEGETATIONS_GRASS_GRASS3D_GRASS3D_A_02_HITBOXES[static_cast<size_t>(animIndex)];
    case 14988124268172234445ULL: // Assets Nature/Vegetations/Grass/Grass3D/Grass3D_a_03.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Assets Nature/Vegetations/Grass/Grass3D/Grass3D_a_03.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return ASSETS_NATURE_VEGETATIONS_GRASS_GRASS3D_GRASS3D_A_03_HITBOXES[static_cast<size_t>(animIndex)];
    case 8978142219829905140ULL: // Assets Nature/Vegetations/Grass/Grass3D/Grass3D_a_04.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Assets Nature/Vegetations/Grass/Grass3D/Grass3D_a_04.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return ASSETS_NATURE_VEGETATIONS_GRASS_GRASS3D_GRASS3D_A_04_HITBOXES[static_cast<size_t>(animIndex)];
    case 1946821391568760115ULL: // Assets Nature/Vegetations/Grass/Grass3D/Grass3D_a_05.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Assets Nature/Vegetations/Grass/Grass3D/Grass3D_a_05.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return ASSETS_NATURE_VEGETATIONS_GRASS_GRASS3D_GRASS3D_A_05_HITBOXES[static_cast<size_t>(animIndex)];
    case 10942079288083472072ULL: // Assets Nature/Vegetations/Grass/Grass3D/Grass3D_b_01.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Assets Nature/Vegetations/Grass/Grass3D/Grass3D_b_01.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return ASSETS_NATURE_VEGETATIONS_GRASS_GRASS3D_GRASS3D_B_01_HITBOXES[static_cast<size_t>(animIndex)];
    case 2009275260010462445ULL: // Assets Nature/Vegetations/Grass/Grass3D/Grass3D_b_02.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Assets Nature/Vegetations/Grass/Grass3D/Grass3D_b_02.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return ASSETS_NATURE_VEGETATIONS_GRASS_GRASS3D_GRASS3D_B_02_HITBOXES[static_cast<size_t>(animIndex)];
    case 542092486500329846ULL: // Assets Nature/Vegetations/Grass/Grass3D/Grass3D_b_03.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Assets Nature/Vegetations/Grass/Grass3D/Grass3D_b_03.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return ASSETS_NATURE_VEGETATIONS_GRASS_GRASS3D_GRASS3D_B_03_HITBOXES[static_cast<size_t>(animIndex)];
    case 1617453274723637715ULL: // Assets Nature/Vegetations/Grass/Grass3D/Grass3D_b_04.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Assets Nature/Vegetations/Grass/Grass3D/Grass3D_b_04.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return ASSETS_NATURE_VEGETATIONS_GRASS_GRASS3D_GRASS3D_B_04_HITBOXES[static_cast<size_t>(animIndex)];
    case 250052382293743817ULL: // Assets Nature/Vegetations/Grass/Grass3D/Grass3D_b_06.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Assets Nature/Vegetations/Grass/Grass3D/Grass3D_b_06.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return ASSETS_NATURE_VEGETATIONS_GRASS_GRASS3D_GRASS3D_B_06_HITBOXES[static_cast<size_t>(animIndex)];
    case 7530046063096430575ULL: // Assets Nature/Vegetations/Grass/Grass3D/Grass3D_b_08.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Assets Nature/Vegetations/Grass/Grass3D/Grass3D_b_08.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return ASSETS_NATURE_VEGETATIONS_GRASS_GRASS3D_GRASS3D_B_08_HITBOXES[static_cast<size_t>(animIndex)];
    case 187959226264539514ULL: // Boat.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Boat.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return BOAT_HITBOXES[static_cast<size_t>(animIndex)];
    case 1844866235664024225ULL: // Bull.glb
        if (animIndex < 0 || animIndex >= 25)
            throw std::out_of_range("Bull.glb: anim " + std::to_string(animIndex) + " hors [0,25)");
        return BULL_HITBOXES[static_cast<size_t>(animIndex)];
    case 8387734073344821293ULL: // Campfire_1.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Campfire_1.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return CAMPFIRE_1_HITBOXES[static_cast<size_t>(animIndex)];
    case 15960740074572332928ULL: // Characters/Archer.glb
        if (animIndex < 0 || animIndex >= 7)
            throw std::out_of_range("Characters/Archer.glb: anim " + std::to_string(animIndex) + " hors [0,7)");
        return CHARACTERS_ARCHER_HITBOXES[static_cast<size_t>(animIndex)];
    case 13683767441989082290ULL: // Characters/Healer.glb
        if (animIndex < 0 || animIndex >= 11)
            throw std::out_of_range("Characters/Healer.glb: anim " + std::to_string(animIndex) + " hors [0,11)");
        return CHARACTERS_HEALER_HITBOXES[static_cast<size_t>(animIndex)];
    case 7832564906406683116ULL: // Characters/Support.glb
        if (animIndex < 0 || animIndex >= 9)
            throw std::out_of_range("Characters/Support.glb: anim " + std::to_string(animIndex) + " hors [0,9)");
        return CHARACTERS_SUPPORT_HITBOXES[static_cast<size_t>(animIndex)];
    case 8020184341969453917ULL: // Characters/Viking.glb
        if (animIndex < 0 || animIndex >= 10)
            throw std::out_of_range("Characters/Viking.glb: anim " + std::to_string(animIndex) + " hors [0,10)");
        return CHARACTERS_VIKING_HITBOXES[static_cast<size_t>(animIndex)];
    case 8216839779464237993ULL: // Cow.glb
        if (animIndex < 0 || animIndex >= 25)
            throw std::out_of_range("Cow.glb: anim " + std::to_string(animIndex) + " hors [0,25)");
        return COW_HITBOXES[static_cast<size_t>(animIndex)];
    case 6444916044806432551ULL: // Flower_Group.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Flower_Group.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return FLOWER_GROUP_HITBOXES[static_cast<size_t>(animIndex)];
    case 16312408099592648602ULL: // House.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("House.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return HOUSE_HITBOXES[static_cast<size_t>(animIndex)];
    case 6045209746444430026ULL: // Mushroom_1.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Mushroom_1.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return MUSHROOM_1_HITBOXES[static_cast<size_t>(animIndex)];
    case 14844259648179026488ULL: // Rocks.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Rocks.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return ROCKS_HITBOXES[static_cast<size_t>(animIndex)];
    case 16252354172546207299ULL: // Sail Ship.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Sail Ship.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return SAIL_SHIP_HITBOXES[static_cast<size_t>(animIndex)];
    case 2617917510919641318ULL: // Ship.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Ship.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return SHIP_HITBOXES[static_cast<size_t>(animIndex)];
    case 11351344699302903423ULL: // Shipping Port.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Shipping Port.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return SHIPPING_PORT_HITBOXES[static_cast<size_t>(animIndex)];
    case 4699922845773287247ULL: // Stag.glb
        if (animIndex < 0 || animIndex >= 26)
            throw std::out_of_range("Stag.glb: anim " + std::to_string(animIndex) + " hors [0,26)");
        return STAG_HITBOXES[static_cast<size_t>(animIndex)];
    case 7191331878406336633ULL: // Tent.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Tent.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return TENT_HITBOXES[static_cast<size_t>(animIndex)];
    case 11263048223207963976ULL: // Tree.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Tree.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return TREE_HITBOXES[static_cast<size_t>(animIndex)];
    case 12921946068856857088ULL: // Wood_Log_with_Moss.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Wood_Log_with_Moss.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return WOOD_LOG_WITH_MOSS_HITBOXES[static_cast<size_t>(animIndex)];
    case 568761450058500468ULL: // base campfire.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("base campfire.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return BASE_CAMPFIRE_HITBOXES[static_cast<size_t>(animIndex)];
    case 3964210619807687674ULL: // hex/tiles/base/hex_grass.gltf
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("hex/tiles/base/hex_grass.gltf: anim " + std::to_string(animIndex) + " hors [0,1)");
        return HEX_TILES_BASE_HEX_GRASS_HITBOXES[static_cast<size_t>(animIndex)];
    case 51773278944354729ULL: // hex/tiles/base/hex_grass_sloped_high.gltf
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("hex/tiles/base/hex_grass_sloped_high.gltf: anim " + std::to_string(animIndex) + " hors [0,1)");
        return HEX_TILES_BASE_HEX_GRASS_SLOPED_HIGH_HITBOXES[static_cast<size_t>(animIndex)];
    case 11252507745631995863ULL: // hex/tiles/base/hex_grass_sloped_low.gltf
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("hex/tiles/base/hex_grass_sloped_low.gltf: anim " + std::to_string(animIndex) + " hors [0,1)");
        return HEX_TILES_BASE_HEX_GRASS_SLOPED_LOW_HITBOXES[static_cast<size_t>(animIndex)];
    case 9797506130834305841ULL: // hex/tiles/base/hex_water.gltf
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("hex/tiles/base/hex_water.gltf: anim " + std::to_string(animIndex) + " hors [0,1)");
        return HEX_TILES_BASE_HEX_WATER_HITBOXES[static_cast<size_t>(animIndex)];
    case 4083267152654018353ULL: // hex/tiles/coast/hex_coast_A.gltf
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("hex/tiles/coast/hex_coast_A.gltf: anim " + std::to_string(animIndex) + " hors [0,1)");
        return HEX_TILES_COAST_HEX_COAST_A_HITBOXES[static_cast<size_t>(animIndex)];
    case 13390253482545698810ULL: // hex/tiles/coast/hex_coast_B.gltf
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("hex/tiles/coast/hex_coast_B.gltf: anim " + std::to_string(animIndex) + " hors [0,1)");
        return HEX_TILES_COAST_HEX_COAST_B_HITBOXES[static_cast<size_t>(animIndex)];
    case 3755428247880425859ULL: // hex/tiles/coast/hex_coast_C.gltf
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("hex/tiles/coast/hex_coast_C.gltf: anim " + std::to_string(animIndex) + " hors [0,1)");
        return HEX_TILES_COAST_HEX_COAST_C_HITBOXES[static_cast<size_t>(animIndex)];
    case 3763816795703175852ULL: // hex/tiles/coast/hex_coast_D.gltf
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("hex/tiles/coast/hex_coast_D.gltf: anim " + std::to_string(animIndex) + " hors [0,1)");
        return HEX_TILES_COAST_HEX_COAST_D_HITBOXES[static_cast<size_t>(animIndex)];
    case 3258958639509178349ULL: // hex/tiles/coast/hex_coast_E.gltf
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("hex/tiles/coast/hex_coast_E.gltf: anim " + std::to_string(animIndex) + " hors [0,1)");
        return HEX_TILES_COAST_HEX_COAST_E_HITBOXES[static_cast<size_t>(animIndex)];
    case 1822592103067048396ULL: // hex/tiles/rivers/hex_river_A.gltf
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("hex/tiles/rivers/hex_river_A.gltf: anim " + std::to_string(animIndex) + " hors [0,1)");
        return HEX_TILES_RIVERS_HEX_RIVER_A_HITBOXES[static_cast<size_t>(animIndex)];
    case 1013302194034540383ULL: // hex/tiles/rivers/hex_river_B.gltf
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("hex/tiles/rivers/hex_river_B.gltf: anim " + std::to_string(animIndex) + " hors [0,1)");
        return HEX_TILES_RIVERS_HEX_RIVER_B_HITBOXES[static_cast<size_t>(animIndex)];
    case 2142323934994712913ULL: // hex/tiles/rivers/hex_river_D.gltf
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("hex/tiles/rivers/hex_river_D.gltf: anim " + std::to_string(animIndex) + " hors [0,1)");
        return HEX_TILES_RIVERS_HEX_RIVER_D_HITBOXES[static_cast<size_t>(animIndex)];
    case 13354218580295162672ULL: // hex/tiles/rivers/hex_river_E.gltf
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("hex/tiles/rivers/hex_river_E.gltf: anim " + std::to_string(animIndex) + " hors [0,1)");
        return HEX_TILES_RIVERS_HEX_RIVER_E_HITBOXES[static_cast<size_t>(animIndex)];
    case 14204849408738347043ULL: // hex/tiles/rivers/hex_river_F.gltf
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("hex/tiles/rivers/hex_river_F.gltf: anim " + std::to_string(animIndex) + " hors [0,1)");
        return HEX_TILES_RIVERS_HEX_RIVER_F_HITBOXES[static_cast<size_t>(animIndex)];
    case 16816419176568324373ULL: // hex/tiles/rivers/hex_river_crossing_A.gltf
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("hex/tiles/rivers/hex_river_crossing_A.gltf: anim " + std::to_string(animIndex) + " hors [0,1)");
        return HEX_TILES_RIVERS_HEX_RIVER_CROSSING_A_HITBOXES[static_cast<size_t>(animIndex)];
    case 12454953189944775342ULL: // hex/tiles/rivers/hex_river_crossing_B.gltf
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("hex/tiles/rivers/hex_river_crossing_B.gltf: anim " + std::to_string(animIndex) + " hors [0,1)");
        return HEX_TILES_RIVERS_HEX_RIVER_CROSSING_B_HITBOXES[static_cast<size_t>(animIndex)];
    case 1818442041895955924ULL: // hex/tiles/roads/hex_road_A.gltf
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("hex/tiles/roads/hex_road_A.gltf: anim " + std::to_string(animIndex) + " hors [0,1)");
        return HEX_TILES_ROADS_HEX_ROAD_A_HITBOXES[static_cast<size_t>(animIndex)];
    case 8569385954112912839ULL: // hex/tiles/roads/hex_road_B.gltf
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("hex/tiles/roads/hex_road_B.gltf: anim " + std::to_string(animIndex) + " hors [0,1)");
        return HEX_TILES_ROADS_HEX_ROAD_B_HITBOXES[static_cast<size_t>(animIndex)];
    case 15817261891306146777ULL: // hex/tiles/roads/hex_road_D.gltf
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("hex/tiles/roads/hex_road_D.gltf: anim " + std::to_string(animIndex) + " hors [0,1)");
        return HEX_TILES_ROADS_HEX_ROAD_D_HITBOXES[static_cast<size_t>(animIndex)];
    case 11968107532137112600ULL: // hex/tiles/roads/hex_road_E.gltf
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("hex/tiles/roads/hex_road_E.gltf: anim " + std::to_string(animIndex) + " hors [0,1)");
        return HEX_TILES_ROADS_HEX_ROAD_E_HITBOXES[static_cast<size_t>(animIndex)];
    case 17100454562878069323ULL: // hex/tiles/roads/hex_road_F.gltf
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("hex/tiles/roads/hex_road_F.gltf: anim " + std::to_string(animIndex) + " hors [0,1)");
        return HEX_TILES_ROADS_HEX_ROAD_F_HITBOXES[static_cast<size_t>(animIndex)];
    case 8277534137487124288ULL: // hex/tiles/roads/hex_road_M.gltf
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("hex/tiles/roads/hex_road_M.gltf: anim " + std::to_string(animIndex) + " hors [0,1)");
        return HEX_TILES_ROADS_HEX_ROAD_M_HITBOXES[static_cast<size_t>(animIndex)];
    case 15733926869291618907ULL: // lamp1.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("lamp1.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return LAMP1_HITBOXES[static_cast<size_t>(animIndex)];
    case 5232240785970275505ULL: // lamp3.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("lamp3.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return LAMP3_HITBOXES[static_cast<size_t>(animIndex)];
    case 8934321839873033763ULL: // tulip 3.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("tulip 3.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return TULIP_3_HITBOXES[static_cast<size_t>(animIndex)];
    case 70421980059792954ULL: // Adventurer.glb
        if (animIndex < 0 || animIndex >= 24)
            throw std::out_of_range("Adventurer.glb: anim " + std::to_string(animIndex) + " hors [0,24)");
        return ADVENTURER_HITBOXES[static_cast<size_t>(animIndex)];
    case 14981570191949562030ULL: // Adventurer_1.glb
        if (animIndex < 0 || animIndex >= 24)
            throw std::out_of_range("Adventurer_1.glb: anim " + std::to_string(animIndex) + " hors [0,24)");
        return ADVENTURER_1_HITBOXES[static_cast<size_t>(animIndex)];
    case 154052075518800069ULL: // Anchor.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Anchor.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return ANCHOR_HITBOXES[static_cast<size_t>(animIndex)];
    case 15957144457019503953ULL: // Anglerfish.glb
        if (animIndex < 0 || animIndex >= 6)
            throw std::out_of_range("Anglerfish.glb: anim " + std::to_string(animIndex) + " hors [0,6)");
        return ANGLERFISH_HITBOXES[static_cast<size_t>(animIndex)];
    case 14034074950011348202ULL: // Backpack.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Backpack.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return BACKPACK_HITBOXES[static_cast<size_t>(animIndex)];
    case 9249821881040409038ULL: // BlueFlowers.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("BlueFlowers.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return BLUEFLOWERS_HITBOXES[static_cast<size_t>(animIndex)];
    case 7651116248817995945ULL: // Bridge.glb
        if (animIndex < 0 || animIndex >= 3)
            throw std::out_of_range("Bridge.glb: anim " + std::to_string(animIndex) + " hors [0,3)");
        return BRIDGE_HITBOXES[static_cast<size_t>(animIndex)];
    case 2754721165960137867ULL: // Butterfly Fish.glb
        if (animIndex < 0 || animIndex >= 6)
            throw std::out_of_range("Butterfly Fish.glb: anim " + std::to_string(animIndex) + " hors [0,6)");
        return BUTTERFLY_FISH_HITBOXES[static_cast<size_t>(animIndex)];
    case 4731818234827877961ULL: // Camp fire.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Camp fire.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return CAMP_FIRE_HITBOXES[static_cast<size_t>(animIndex)];
    case 637937634354650961ULL: // Campfire.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Campfire.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return CAMPFIRE_HITBOXES[static_cast<size_t>(animIndex)];
    case 7225557690936425073ULL: // Crayfish.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Crayfish.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return CRAYFISH_HITBOXES[static_cast<size_t>(animIndex)];
    case 16150172520408447273ULL: // Dock (1).glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Dock (1).glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return DOCK__1__HITBOXES[static_cast<size_t>(animIndex)];
    case 15856592852128501569ULL: // Dock Long.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Dock Long.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return DOCK_LONG_HITBOXES[static_cast<size_t>(animIndex)];
    case 6004004050644646793ULL: // Dock Stairs.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Dock Stairs.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return DOCK_STAIRS_HITBOXES[static_cast<size_t>(animIndex)];
    case 14781551027983491380ULL: // Dock Wide.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Dock Wide.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return DOCK_WIDE_HITBOXES[static_cast<size_t>(animIndex)];
    case 7176079910383400111ULL: // Dock.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Dock.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return DOCK_HITBOXES[static_cast<size_t>(animIndex)];
    case 8766458835412031946ULL: // Docks.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Docks.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return DOCKS_HITBOXES[static_cast<size_t>(animIndex)];
    case 1695562482223520834ULL: // Fish.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Fish.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return FISH_HITBOXES[static_cast<size_t>(animIndex)];
    case 2954256898900626366ULL: // Grass (1).glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Grass (1).glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return GRASS__1__HITBOXES[static_cast<size_t>(animIndex)];
    case 10824608860027201394ULL: // Grass Wispy.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Grass Wispy.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return GRASS_WISPY_HITBOXES[static_cast<size_t>(animIndex)];
    case 6452968715648760688ULL: // Grass.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Grass.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return GRASS_HITBOXES[static_cast<size_t>(animIndex)];
    case 11937820436570625027ULL: // Horse.glb
        if (animIndex < 0 || animIndex >= 26)
            throw std::out_of_range("Horse.glb: anim " + std::to_string(animIndex) + " hors [0,26)");
        return HORSE_HITBOXES[static_cast<size_t>(animIndex)];
    case 7231203654715857944ULL: // House (1).glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("House (1).glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return HOUSE__1__HITBOXES[static_cast<size_t>(animIndex)];
    case 3471085803169825111ULL: // Iceberg.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Iceberg.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return ICEBERG_HITBOXES[static_cast<size_t>(animIndex)];
    case 10230089478122303549ULL: // Island.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Island.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return ISLAND_HITBOXES[static_cast<size_t>(animIndex)];
    case 1822743093126528920ULL: // Ladybug.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Ladybug.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return LADYBUG_HITBOXES[static_cast<size_t>(animIndex)];
    case 1965660324318311028ULL: // Landing Pad.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Landing Pad.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return LANDING_PAD_HITBOXES[static_cast<size_t>(animIndex)];
    case 14298625907834911464ULL: // Lionfish.glb
        if (animIndex < 0 || animIndex >= 6)
            throw std::out_of_range("Lionfish.glb: anim " + std::to_string(animIndex) + " hors [0,6)");
        return LIONFISH_HITBOXES[static_cast<size_t>(animIndex)];
    case 12054782361133582374ULL: // medieval/blue/building_archeryrange_blue.gltf
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("medieval/blue/building_archeryrange_blue.gltf: anim " + std::to_string(animIndex) + " hors [0,1)");
        return MEDIEVAL_BLUE_BUILDING_ARCHERYRANGE_BLUE_HITBOXES[static_cast<size_t>(animIndex)];
    case 4228970138577257654ULL: // medieval/blue/building_barracks_blue.gltf
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("medieval/blue/building_barracks_blue.gltf: anim " + std::to_string(animIndex) + " hors [0,1)");
        return MEDIEVAL_BLUE_BUILDING_BARRACKS_BLUE_HITBOXES[static_cast<size_t>(animIndex)];
    case 9515464141528426015ULL: // medieval/blue/building_blacksmith_blue.gltf
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("medieval/blue/building_blacksmith_blue.gltf: anim " + std::to_string(animIndex) + " hors [0,1)");
        return MEDIEVAL_BLUE_BUILDING_BLACKSMITH_BLUE_HITBOXES[static_cast<size_t>(animIndex)];
    case 7318887849542550421ULL: // medieval/blue/building_castle_blue.gltf
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("medieval/blue/building_castle_blue.gltf: anim " + std::to_string(animIndex) + " hors [0,1)");
        return MEDIEVAL_BLUE_BUILDING_CASTLE_BLUE_HITBOXES[static_cast<size_t>(animIndex)];
    case 12603888741420809730ULL: // medieval/blue/building_church_blue.gltf
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("medieval/blue/building_church_blue.gltf: anim " + std::to_string(animIndex) + " hors [0,1)");
        return MEDIEVAL_BLUE_BUILDING_CHURCH_BLUE_HITBOXES[static_cast<size_t>(animIndex)];
    case 8391475607108489470ULL: // medieval/blue/building_home_A_blue.gltf
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("medieval/blue/building_home_A_blue.gltf: anim " + std::to_string(animIndex) + " hors [0,1)");
        return MEDIEVAL_BLUE_BUILDING_HOME_A_BLUE_HITBOXES[static_cast<size_t>(animIndex)];
    case 15497383772808363859ULL: // medieval/blue/building_home_B_blue.gltf
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("medieval/blue/building_home_B_blue.gltf: anim " + std::to_string(animIndex) + " hors [0,1)");
        return MEDIEVAL_BLUE_BUILDING_HOME_B_BLUE_HITBOXES[static_cast<size_t>(animIndex)];
    case 58523959669117796ULL: // medieval/blue/building_lumbermill_blue.gltf
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("medieval/blue/building_lumbermill_blue.gltf: anim " + std::to_string(animIndex) + " hors [0,1)");
        return MEDIEVAL_BLUE_BUILDING_LUMBERMILL_BLUE_HITBOXES[static_cast<size_t>(animIndex)];
    case 6069474261684278637ULL: // medieval/blue/building_market_blue.gltf
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("medieval/blue/building_market_blue.gltf: anim " + std::to_string(animIndex) + " hors [0,1)");
        return MEDIEVAL_BLUE_BUILDING_MARKET_BLUE_HITBOXES[static_cast<size_t>(animIndex)];
    case 8099098384195222510ULL: // medieval/blue/building_mine_blue.gltf
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("medieval/blue/building_mine_blue.gltf: anim " + std::to_string(animIndex) + " hors [0,1)");
        return MEDIEVAL_BLUE_BUILDING_MINE_BLUE_HITBOXES[static_cast<size_t>(animIndex)];
    case 18431262927144858635ULL: // medieval/blue/building_tavern_blue.gltf
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("medieval/blue/building_tavern_blue.gltf: anim " + std::to_string(animIndex) + " hors [0,1)");
        return MEDIEVAL_BLUE_BUILDING_TAVERN_BLUE_HITBOXES[static_cast<size_t>(animIndex)];
    case 18235040442489940722ULL: // medieval/blue/building_tower_A_blue.gltf
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("medieval/blue/building_tower_A_blue.gltf: anim " + std::to_string(animIndex) + " hors [0,1)");
        return MEDIEVAL_BLUE_BUILDING_TOWER_A_BLUE_HITBOXES[static_cast<size_t>(animIndex)];
    case 1891706447131345098ULL: // medieval/blue/building_tower_base_blue.gltf
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("medieval/blue/building_tower_base_blue.gltf: anim " + std::to_string(animIndex) + " hors [0,1)");
        return MEDIEVAL_BLUE_BUILDING_TOWER_BASE_BLUE_HITBOXES[static_cast<size_t>(animIndex)];
    case 2384709427320576327ULL: // medieval/blue/building_tower_B_blue.gltf
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("medieval/blue/building_tower_B_blue.gltf: anim " + std::to_string(animIndex) + " hors [0,1)");
        return MEDIEVAL_BLUE_BUILDING_TOWER_B_BLUE_HITBOXES[static_cast<size_t>(animIndex)];
    case 18366836503537448711ULL: // medieval/blue/building_tower_catapult_blue.gltf
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("medieval/blue/building_tower_catapult_blue.gltf: anim " + std::to_string(animIndex) + " hors [0,1)");
        return MEDIEVAL_BLUE_BUILDING_TOWER_CATAPULT_BLUE_HITBOXES[static_cast<size_t>(animIndex)];
    case 18224832688755508218ULL: // medieval/blue/building_watermill_blue.gltf
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("medieval/blue/building_watermill_blue.gltf: anim " + std::to_string(animIndex) + " hors [0,1)");
        return MEDIEVAL_BLUE_BUILDING_WATERMILL_BLUE_HITBOXES[static_cast<size_t>(animIndex)];
    case 17543205843938472741ULL: // medieval/blue/building_well_blue.gltf
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("medieval/blue/building_well_blue.gltf: anim " + std::to_string(animIndex) + " hors [0,1)");
        return MEDIEVAL_BLUE_BUILDING_WELL_BLUE_HITBOXES[static_cast<size_t>(animIndex)];
    case 8429893634256937033ULL: // medieval/blue/building_windmill_blue.gltf
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("medieval/blue/building_windmill_blue.gltf: anim " + std::to_string(animIndex) + " hors [0,1)");
        return MEDIEVAL_BLUE_BUILDING_WINDMILL_BLUE_HITBOXES[static_cast<size_t>(animIndex)];
    case 9471915392319300902ULL: // medieval/green/building_archeryrange_green.gltf
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("medieval/green/building_archeryrange_green.gltf: anim " + std::to_string(animIndex) + " hors [0,1)");
        return MEDIEVAL_GREEN_BUILDING_ARCHERYRANGE_GREEN_HITBOXES[static_cast<size_t>(animIndex)];
    case 10093604405242000258ULL: // medieval/green/building_barracks_green.gltf
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("medieval/green/building_barracks_green.gltf: anim " + std::to_string(animIndex) + " hors [0,1)");
        return MEDIEVAL_GREEN_BUILDING_BARRACKS_GREEN_HITBOXES[static_cast<size_t>(animIndex)];
    case 9849759961901612169ULL: // medieval/green/building_blacksmith_green.gltf
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("medieval/green/building_blacksmith_green.gltf: anim " + std::to_string(animIndex) + " hors [0,1)");
        return MEDIEVAL_GREEN_BUILDING_BLACKSMITH_GREEN_HITBOXES[static_cast<size_t>(animIndex)];
    case 5745324488360861367ULL: // medieval/green/building_castle_green.gltf
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("medieval/green/building_castle_green.gltf: anim " + std::to_string(animIndex) + " hors [0,1)");
        return MEDIEVAL_GREEN_BUILDING_CASTLE_GREEN_HITBOXES[static_cast<size_t>(animIndex)];
    case 11527945149476644522ULL: // medieval/green/building_church_green.gltf
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("medieval/green/building_church_green.gltf: anim " + std::to_string(animIndex) + " hors [0,1)");
        return MEDIEVAL_GREEN_BUILDING_CHURCH_GREEN_HITBOXES[static_cast<size_t>(animIndex)];
    case 17436602372412771578ULL: // medieval/green/building_home_A_green.gltf
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("medieval/green/building_home_A_green.gltf: anim " + std::to_string(animIndex) + " hors [0,1)");
        return MEDIEVAL_GREEN_BUILDING_HOME_A_GREEN_HITBOXES[static_cast<size_t>(animIndex)];
    case 11253415757129320649ULL: // medieval/green/building_home_B_green.gltf
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("medieval/green/building_home_B_green.gltf: anim " + std::to_string(animIndex) + " hors [0,1)");
        return MEDIEVAL_GREEN_BUILDING_HOME_B_GREEN_HITBOXES[static_cast<size_t>(animIndex)];
    case 170562545171307100ULL: // medieval/green/building_lumbermill_green.gltf
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("medieval/green/building_lumbermill_green.gltf: anim " + std::to_string(animIndex) + " hors [0,1)");
        return MEDIEVAL_GREEN_BUILDING_LUMBERMILL_GREEN_HITBOXES[static_cast<size_t>(animIndex)];
    case 17326160239322763331ULL: // medieval/green/building_market_green.gltf
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("medieval/green/building_market_green.gltf: anim " + std::to_string(animIndex) + " hors [0,1)");
        return MEDIEVAL_GREEN_BUILDING_MARKET_GREEN_HITBOXES[static_cast<size_t>(animIndex)];
    case 16545216243022084210ULL: // medieval/green/building_mine_green.gltf
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("medieval/green/building_mine_green.gltf: anim " + std::to_string(animIndex) + " hors [0,1)");
        return MEDIEVAL_GREEN_BUILDING_MINE_GREEN_HITBOXES[static_cast<size_t>(animIndex)];
    case 5359787333322856077ULL: // medieval/green/building_tavern_green.gltf
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("medieval/green/building_tavern_green.gltf: anim " + std::to_string(animIndex) + " hors [0,1)");
        return MEDIEVAL_GREEN_BUILDING_TAVERN_GREEN_HITBOXES[static_cast<size_t>(animIndex)];
    case 4081673851248309836ULL: // medieval/green/building_tower_A_green.gltf
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("medieval/green/building_tower_A_green.gltf: anim " + std::to_string(animIndex) + " hors [0,1)");
        return MEDIEVAL_GREEN_BUILDING_TOWER_A_GREEN_HITBOXES[static_cast<size_t>(animIndex)];
    case 9290656558386605498ULL: // medieval/green/building_tower_base_green.gltf
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("medieval/green/building_tower_base_green.gltf: anim " + std::to_string(animIndex) + " hors [0,1)");
        return MEDIEVAL_GREEN_BUILDING_TOWER_BASE_GREEN_HITBOXES[static_cast<size_t>(animIndex)];
    case 7163628866990092759ULL: // medieval/green/building_tower_B_green.gltf
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("medieval/green/building_tower_B_green.gltf: anim " + std::to_string(animIndex) + " hors [0,1)");
        return MEDIEVAL_GREEN_BUILDING_TOWER_B_GREEN_HITBOXES[static_cast<size_t>(animIndex)];
    case 3433463499713349477ULL: // medieval/green/building_tower_catapult_green.gltf
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("medieval/green/building_tower_catapult_green.gltf: anim " + std::to_string(animIndex) + " hors [0,1)");
        return MEDIEVAL_GREEN_BUILDING_TOWER_CATAPULT_GREEN_HITBOXES[static_cast<size_t>(animIndex)];
    case 8065758807057274284ULL: // medieval/green/building_watermill_green.gltf
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("medieval/green/building_watermill_green.gltf: anim " + std::to_string(animIndex) + " hors [0,1)");
        return MEDIEVAL_GREEN_BUILDING_WATERMILL_GREEN_HITBOXES[static_cast<size_t>(animIndex)];
    case 6964181786863576219ULL: // medieval/green/building_well_green.gltf
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("medieval/green/building_well_green.gltf: anim " + std::to_string(animIndex) + " hors [0,1)");
        return MEDIEVAL_GREEN_BUILDING_WELL_GREEN_HITBOXES[static_cast<size_t>(animIndex)];
    case 4519176752356860923ULL: // medieval/green/building_windmill_green.gltf
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("medieval/green/building_windmill_green.gltf: anim " + std::to_string(animIndex) + " hors [0,1)");
        return MEDIEVAL_GREEN_BUILDING_WINDMILL_GREEN_HITBOXES[static_cast<size_t>(animIndex)];
    case 13643726863205292056ULL: // medieval/neutral/building_bridge_A.gltf
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("medieval/neutral/building_bridge_A.gltf: anim " + std::to_string(animIndex) + " hors [0,1)");
        return MEDIEVAL_NEUTRAL_BUILDING_BRIDGE_A_HITBOXES[static_cast<size_t>(animIndex)];
    case 329329820236697163ULL: // medieval/neutral/building_bridge_B.gltf
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("medieval/neutral/building_bridge_B.gltf: anim " + std::to_string(animIndex) + " hors [0,1)");
        return MEDIEVAL_NEUTRAL_BUILDING_BRIDGE_B_HITBOXES[static_cast<size_t>(animIndex)];
    case 6047735889082919742ULL: // medieval/neutral/building_destroyed.gltf
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("medieval/neutral/building_destroyed.gltf: anim " + std::to_string(animIndex) + " hors [0,1)");
        return MEDIEVAL_NEUTRAL_BUILDING_DESTROYED_HITBOXES[static_cast<size_t>(animIndex)];
    case 5145087061856801092ULL: // medieval/neutral/building_dirt.gltf
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("medieval/neutral/building_dirt.gltf: anim " + std::to_string(animIndex) + " hors [0,1)");
        return MEDIEVAL_NEUTRAL_BUILDING_DIRT_HITBOXES[static_cast<size_t>(animIndex)];
    case 2399626657700229958ULL: // medieval/neutral/building_grain.gltf
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("medieval/neutral/building_grain.gltf: anim " + std::to_string(animIndex) + " hors [0,1)");
        return MEDIEVAL_NEUTRAL_BUILDING_GRAIN_HITBOXES[static_cast<size_t>(animIndex)];
    case 8790929133434624057ULL: // medieval/neutral/building_scaffolding.gltf
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("medieval/neutral/building_scaffolding.gltf: anim " + std::to_string(animIndex) + " hors [0,1)");
        return MEDIEVAL_NEUTRAL_BUILDING_SCAFFOLDING_HITBOXES[static_cast<size_t>(animIndex)];
    case 12417163812102740029ULL: // medieval/neutral/building_stage_A.gltf
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("medieval/neutral/building_stage_A.gltf: anim " + std::to_string(animIndex) + " hors [0,1)");
        return MEDIEVAL_NEUTRAL_BUILDING_STAGE_A_HITBOXES[static_cast<size_t>(animIndex)];
    case 9589148752965550806ULL: // medieval/neutral/building_stage_B.gltf
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("medieval/neutral/building_stage_B.gltf: anim " + std::to_string(animIndex) + " hors [0,1)");
        return MEDIEVAL_NEUTRAL_BUILDING_STAGE_B_HITBOXES[static_cast<size_t>(animIndex)];
    case 6416867914008397327ULL: // medieval/neutral/building_stage_C.gltf
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("medieval/neutral/building_stage_C.gltf: anim " + std::to_string(animIndex) + " hors [0,1)");
        return MEDIEVAL_NEUTRAL_BUILDING_STAGE_C_HITBOXES[static_cast<size_t>(animIndex)];
    case 6461762939492446996ULL: // medieval/neutral/fence_stone_straight.gltf
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("medieval/neutral/fence_stone_straight.gltf: anim " + std::to_string(animIndex) + " hors [0,1)");
        return MEDIEVAL_NEUTRAL_FENCE_STONE_STRAIGHT_HITBOXES[static_cast<size_t>(animIndex)];
    case 8528626262160192816ULL: // medieval/neutral/fence_stone_straight_gate.gltf
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("medieval/neutral/fence_stone_straight_gate.gltf: anim " + std::to_string(animIndex) + " hors [0,1)");
        return MEDIEVAL_NEUTRAL_FENCE_STONE_STRAIGHT_GATE_HITBOXES[static_cast<size_t>(animIndex)];
    case 16923336500382105350ULL: // medieval/neutral/fence_wood_straight.gltf
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("medieval/neutral/fence_wood_straight.gltf: anim " + std::to_string(animIndex) + " hors [0,1)");
        return MEDIEVAL_NEUTRAL_FENCE_WOOD_STRAIGHT_HITBOXES[static_cast<size_t>(animIndex)];
    case 12838560007991950478ULL: // medieval/neutral/fence_wood_straight_gate.gltf
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("medieval/neutral/fence_wood_straight_gate.gltf: anim " + std::to_string(animIndex) + " hors [0,1)");
        return MEDIEVAL_NEUTRAL_FENCE_WOOD_STRAIGHT_GATE_HITBOXES[static_cast<size_t>(animIndex)];
    case 4532527997296646748ULL: // medieval/neutral/projectile_catapult.gltf
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("medieval/neutral/projectile_catapult.gltf: anim " + std::to_string(animIndex) + " hors [0,1)");
        return MEDIEVAL_NEUTRAL_PROJECTILE_CATAPULT_HITBOXES[static_cast<size_t>(animIndex)];
    case 14715144536756920964ULL: // medieval/neutral/wall_corner_A_gate.gltf
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("medieval/neutral/wall_corner_A_gate.gltf: anim " + std::to_string(animIndex) + " hors [0,1)");
        return MEDIEVAL_NEUTRAL_WALL_CORNER_A_GATE_HITBOXES[static_cast<size_t>(animIndex)];
    case 2602790483923947297ULL: // medieval/neutral/wall_corner_A_inside.gltf
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("medieval/neutral/wall_corner_A_inside.gltf: anim " + std::to_string(animIndex) + " hors [0,1)");
        return MEDIEVAL_NEUTRAL_WALL_CORNER_A_INSIDE_HITBOXES[static_cast<size_t>(animIndex)];
    case 1144186673161418524ULL: // medieval/neutral/wall_corner_A_outside.gltf
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("medieval/neutral/wall_corner_A_outside.gltf: anim " + std::to_string(animIndex) + " hors [0,1)");
        return MEDIEVAL_NEUTRAL_WALL_CORNER_A_OUTSIDE_HITBOXES[static_cast<size_t>(animIndex)];
    case 11971344565366354172ULL: // medieval/neutral/wall_corner_B_inside.gltf
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("medieval/neutral/wall_corner_B_inside.gltf: anim " + std::to_string(animIndex) + " hors [0,1)");
        return MEDIEVAL_NEUTRAL_WALL_CORNER_B_INSIDE_HITBOXES[static_cast<size_t>(animIndex)];
    case 1355477200031502111ULL: // medieval/neutral/wall_corner_B_outside.gltf
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("medieval/neutral/wall_corner_B_outside.gltf: anim " + std::to_string(animIndex) + " hors [0,1)");
        return MEDIEVAL_NEUTRAL_WALL_CORNER_B_OUTSIDE_HITBOXES[static_cast<size_t>(animIndex)];
    case 10170820853467317005ULL: // medieval/neutral/wall_straight.gltf
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("medieval/neutral/wall_straight.gltf: anim " + std::to_string(animIndex) + " hors [0,1)");
        return MEDIEVAL_NEUTRAL_WALL_STRAIGHT_HITBOXES[static_cast<size_t>(animIndex)];
    case 11695323738313462355ULL: // medieval/neutral/wall_straight_gate.gltf
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("medieval/neutral/wall_straight_gate.gltf: anim " + std::to_string(animIndex) + " hors [0,1)");
        return MEDIEVAL_NEUTRAL_WALL_STRAIGHT_GATE_HITBOXES[static_cast<size_t>(animIndex)];
    case 13409936733056615658ULL: // medieval/red/building_archeryrange_red.gltf
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("medieval/red/building_archeryrange_red.gltf: anim " + std::to_string(animIndex) + " hors [0,1)");
        return MEDIEVAL_RED_BUILDING_ARCHERYRANGE_RED_HITBOXES[static_cast<size_t>(animIndex)];
    case 7221546021248812806ULL: // medieval/red/building_barracks_red.gltf
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("medieval/red/building_barracks_red.gltf: anim " + std::to_string(animIndex) + " hors [0,1)");
        return MEDIEVAL_RED_BUILDING_BARRACKS_RED_HITBOXES[static_cast<size_t>(animIndex)];
    case 14551541061484013369ULL: // medieval/red/building_blacksmith_red.gltf
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("medieval/red/building_blacksmith_red.gltf: anim " + std::to_string(animIndex) + " hors [0,1)");
        return MEDIEVAL_RED_BUILDING_BLACKSMITH_RED_HITBOXES[static_cast<size_t>(animIndex)];
    case 5765875668324517031ULL: // medieval/red/building_castle_red.gltf
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("medieval/red/building_castle_red.gltf: anim " + std::to_string(animIndex) + " hors [0,1)");
        return MEDIEVAL_RED_BUILDING_CASTLE_RED_HITBOXES[static_cast<size_t>(animIndex)];
    case 16373588576285406366ULL: // medieval/red/building_church_red.gltf
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("medieval/red/building_church_red.gltf: anim " + std::to_string(animIndex) + " hors [0,1)");
        return MEDIEVAL_RED_BUILDING_CHURCH_RED_HITBOXES[static_cast<size_t>(animIndex)];
    case 11136352695725965902ULL: // medieval/red/building_home_A_red.gltf
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("medieval/red/building_home_A_red.gltf: anim " + std::to_string(animIndex) + " hors [0,1)");
        return MEDIEVAL_RED_BUILDING_HOME_A_RED_HITBOXES[static_cast<size_t>(animIndex)];
    case 9122996863513927577ULL: // medieval/red/building_home_B_red.gltf
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("medieval/red/building_home_B_red.gltf: anim " + std::to_string(animIndex) + " hors [0,1)");
        return MEDIEVAL_RED_BUILDING_HOME_B_RED_HITBOXES[static_cast<size_t>(animIndex)];
    case 2372299351796326728ULL: // medieval/red/building_lumbermill_red.gltf
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("medieval/red/building_lumbermill_red.gltf: anim " + std::to_string(animIndex) + " hors [0,1)");
        return MEDIEVAL_RED_BUILDING_LUMBERMILL_RED_HITBOXES[static_cast<size_t>(animIndex)];
    case 9971614924050988739ULL: // medieval/red/building_market_red.gltf
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("medieval/red/building_market_red.gltf: anim " + std::to_string(animIndex) + " hors [0,1)");
        return MEDIEVAL_RED_BUILDING_MARKET_RED_HITBOXES[static_cast<size_t>(animIndex)];
    case 837993616272257942ULL: // medieval/red/building_mine_red.gltf
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("medieval/red/building_mine_red.gltf: anim " + std::to_string(animIndex) + " hors [0,1)");
        return MEDIEVAL_RED_BUILDING_MINE_RED_HITBOXES[static_cast<size_t>(animIndex)];
    case 9662749729515932109ULL: // medieval/red/building_tavern_red.gltf
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("medieval/red/building_tavern_red.gltf: anim " + std::to_string(animIndex) + " hors [0,1)");
        return MEDIEVAL_RED_BUILDING_TAVERN_RED_HITBOXES[static_cast<size_t>(animIndex)];
    case 18140205639384396376ULL: // medieval/red/building_tower_A_red.gltf
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("medieval/red/building_tower_A_red.gltf: anim " + std::to_string(animIndex) + " hors [0,1)");
        return MEDIEVAL_RED_BUILDING_TOWER_A_RED_HITBOXES[static_cast<size_t>(animIndex)];
    case 10770104040552322574ULL: // medieval/red/building_tower_base_red.gltf
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("medieval/red/building_tower_base_red.gltf: anim " + std::to_string(animIndex) + " hors [0,1)");
        return MEDIEVAL_RED_BUILDING_TOWER_BASE_RED_HITBOXES[static_cast<size_t>(animIndex)];
    case 12564195254365270631ULL: // medieval/red/building_tower_B_red.gltf
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("medieval/red/building_tower_B_red.gltf: anim " + std::to_string(animIndex) + " hors [0,1)");
        return MEDIEVAL_RED_BUILDING_TOWER_B_RED_HITBOXES[static_cast<size_t>(animIndex)];
    case 3982737736338783605ULL: // medieval/red/building_tower_catapult_red.gltf
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("medieval/red/building_tower_catapult_red.gltf: anim " + std::to_string(animIndex) + " hors [0,1)");
        return MEDIEVAL_RED_BUILDING_TOWER_CATAPULT_RED_HITBOXES[static_cast<size_t>(animIndex)];
    case 7049573039199910360ULL: // medieval/red/building_watermill_red.gltf
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("medieval/red/building_watermill_red.gltf: anim " + std::to_string(animIndex) + " hors [0,1)");
        return MEDIEVAL_RED_BUILDING_WATERMILL_RED_HITBOXES[static_cast<size_t>(animIndex)];
    case 16739073886419346379ULL: // medieval/red/building_well_red.gltf
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("medieval/red/building_well_red.gltf: anim " + std::to_string(animIndex) + " hors [0,1)");
        return MEDIEVAL_RED_BUILDING_WELL_RED_HITBOXES[static_cast<size_t>(animIndex)];
    case 18285854463384110635ULL: // medieval/red/building_windmill_red.gltf
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("medieval/red/building_windmill_red.gltf: anim " + std::to_string(animIndex) + " hors [0,1)");
        return MEDIEVAL_RED_BUILDING_WINDMILL_RED_HITBOXES[static_cast<size_t>(animIndex)];
    case 2898063725652343766ULL: // medieval/yellow/building_archeryrange_yellow.gltf
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("medieval/yellow/building_archeryrange_yellow.gltf: anim " + std::to_string(animIndex) + " hors [0,1)");
        return MEDIEVAL_YELLOW_BUILDING_ARCHERYRANGE_YELLOW_HITBOXES[static_cast<size_t>(animIndex)];
    case 16791879674261896422ULL: // medieval/yellow/building_barracks_yellow.gltf
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("medieval/yellow/building_barracks_yellow.gltf: anim " + std::to_string(animIndex) + " hors [0,1)");
        return MEDIEVAL_YELLOW_BUILDING_BARRACKS_YELLOW_HITBOXES[static_cast<size_t>(animIndex)];
    case 12404006346108090619ULL: // medieval/yellow/building_blacksmith_yellow.gltf
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("medieval/yellow/building_blacksmith_yellow.gltf: anim " + std::to_string(animIndex) + " hors [0,1)");
        return MEDIEVAL_YELLOW_BUILDING_BLACKSMITH_YELLOW_HITBOXES[static_cast<size_t>(animIndex)];
    case 11876118945947769541ULL: // medieval/yellow/building_castle_yellow.gltf
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("medieval/yellow/building_castle_yellow.gltf: anim " + std::to_string(animIndex) + " hors [0,1)");
        return MEDIEVAL_YELLOW_BUILDING_CASTLE_YELLOW_HITBOXES[static_cast<size_t>(animIndex)];
    case 166503831815093234ULL: // medieval/yellow/building_church_yellow.gltf
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("medieval/yellow/building_church_yellow.gltf: anim " + std::to_string(animIndex) + " hors [0,1)");
        return MEDIEVAL_YELLOW_BUILDING_CHURCH_YELLOW_HITBOXES[static_cast<size_t>(animIndex)];
    case 2013439651338241598ULL: // medieval/yellow/building_home_A_yellow.gltf
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("medieval/yellow/building_home_A_yellow.gltf: anim " + std::to_string(animIndex) + " hors [0,1)");
        return MEDIEVAL_YELLOW_BUILDING_HOME_A_YELLOW_HITBOXES[static_cast<size_t>(animIndex)];
    case 7033455137637745519ULL: // medieval/yellow/building_home_B_yellow.gltf
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("medieval/yellow/building_home_B_yellow.gltf: anim " + std::to_string(animIndex) + " hors [0,1)");
        return MEDIEVAL_YELLOW_BUILDING_HOME_B_YELLOW_HITBOXES[static_cast<size_t>(animIndex)];
    case 5370747057257772896ULL: // medieval/yellow/building_lumbermill_yellow.gltf
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("medieval/yellow/building_lumbermill_yellow.gltf: anim " + std::to_string(animIndex) + " hors [0,1)");
        return MEDIEVAL_YELLOW_BUILDING_LUMBERMILL_YELLOW_HITBOXES[static_cast<size_t>(animIndex)];
    case 13664601087156944557ULL: // medieval/yellow/building_market_yellow.gltf
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("medieval/yellow/building_market_yellow.gltf: anim " + std::to_string(animIndex) + " hors [0,1)");
        return MEDIEVAL_YELLOW_BUILDING_MARKET_YELLOW_HITBOXES[static_cast<size_t>(animIndex)];
    case 1022250923328896302ULL: // medieval/yellow/building_mine_yellow.gltf
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("medieval/yellow/building_mine_yellow.gltf: anim " + std::to_string(animIndex) + " hors [0,1)");
        return MEDIEVAL_YELLOW_BUILDING_MINE_YELLOW_HITBOXES[static_cast<size_t>(animIndex)];
    case 11777811559107544951ULL: // medieval/yellow/building_tavern_yellow.gltf
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("medieval/yellow/building_tavern_yellow.gltf: anim " + std::to_string(animIndex) + " hors [0,1)");
        return MEDIEVAL_YELLOW_BUILDING_TAVERN_YELLOW_HITBOXES[static_cast<size_t>(animIndex)];
    case 2026817172207426210ULL: // medieval/yellow/building_tower_A_yellow.gltf
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("medieval/yellow/building_tower_A_yellow.gltf: anim " + std::to_string(animIndex) + " hors [0,1)");
        return MEDIEVAL_YELLOW_BUILDING_TOWER_A_YELLOW_HITBOXES[static_cast<size_t>(animIndex)];
    case 10948873912489969194ULL: // medieval/yellow/building_tower_base_yellow.gltf
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("medieval/yellow/building_tower_base_yellow.gltf: anim " + std::to_string(animIndex) + " hors [0,1)");
        return MEDIEVAL_YELLOW_BUILDING_TOWER_BASE_YELLOW_HITBOXES[static_cast<size_t>(animIndex)];
    case 2433845725788281715ULL: // medieval/yellow/building_tower_B_yellow.gltf
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("medieval/yellow/building_tower_B_yellow.gltf: anim " + std::to_string(animIndex) + " hors [0,1)");
        return MEDIEVAL_YELLOW_BUILDING_TOWER_B_YELLOW_HITBOXES[static_cast<size_t>(animIndex)];
    case 1449433502151698707ULL: // medieval/yellow/building_tower_catapult_yellow.gltf
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("medieval/yellow/building_tower_catapult_yellow.gltf: anim " + std::to_string(animIndex) + " hors [0,1)");
        return MEDIEVAL_YELLOW_BUILDING_TOWER_CATAPULT_YELLOW_HITBOXES[static_cast<size_t>(animIndex)];
    case 14997055709866575578ULL: // medieval/yellow/building_watermill_yellow.gltf
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("medieval/yellow/building_watermill_yellow.gltf: anim " + std::to_string(animIndex) + " hors [0,1)");
        return MEDIEVAL_YELLOW_BUILDING_WATERMILL_YELLOW_HITBOXES[static_cast<size_t>(animIndex)];
    case 1810774515799754325ULL: // medieval/yellow/building_well_yellow.gltf
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("medieval/yellow/building_well_yellow.gltf: anim " + std::to_string(animIndex) + " hors [0,1)");
        return MEDIEVAL_YELLOW_BUILDING_WELL_YELLOW_HITBOXES[static_cast<size_t>(animIndex)];
    case 6928610269353276377ULL: // medieval/yellow/building_windmill_yellow.gltf
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("medieval/yellow/building_windmill_yellow.gltf: anim " + std::to_string(animIndex) + " hors [0,1)");
        return MEDIEVAL_YELLOW_BUILDING_WINDMILL_YELLOW_HITBOXES[static_cast<size_t>(animIndex)];
    case 17911073408290782020ULL: // Mountain Group.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Mountain Group.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return MOUNTAIN_GROUP_HITBOXES[static_cast<size_t>(animIndex)];
    case 9684138843708784935ULL: // Mushroom (2).glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Mushroom (2).glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return MUSHROOM__2__HITBOXES[static_cast<size_t>(animIndex)];
    case 17479957156828173790ULL: // Mushroom.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Mushroom.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return MUSHROOM_HITBOXES[static_cast<size_t>(animIndex)];
    case 12807748951401100636ULL: // Ocean.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Ocean.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return OCEAN_HITBOXES[static_cast<size_t>(animIndex)];
    case 2885578318508328772ULL: // Pickup Health.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Pickup Health.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return PICKUP_HEALTH_HITBOXES[static_cast<size_t>(animIndex)];
    case 2026454879081462857ULL: // PinkFlowerCorail.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("PinkFlowerCorail.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return PINKFLOWERCORAIL_HITBOXES[static_cast<size_t>(animIndex)];
    case 18103946786311007557ULL: // Pirate Captain.glb
        if (animIndex < 0 || animIndex >= 14)
            throw std::out_of_range("Pirate Captain.glb: anim " + std::to_string(animIndex) + " hors [0,14)");
        return PIRATE_CAPTAIN_HITBOXES[static_cast<size_t>(animIndex)];
    case 15424217816323110908ULL: // Rock Flat Grass.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Rock Flat Grass.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return ROCK_FLAT_GRASS_HITBOXES[static_cast<size_t>(animIndex)];
    case 6122222889171771714ULL: // Rock Flat.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Rock Flat.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return ROCK_FLAT_HITBOXES[static_cast<size_t>(animIndex)];
    case 13957425371832152840ULL: // Rock Large (1).glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Rock Large (1).glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return ROCK_LARGE__1__HITBOXES[static_cast<size_t>(animIndex)];
    case 13359888248456575786ULL: // Rock Large.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Rock Large.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return ROCK_LARGE_HITBOXES[static_cast<size_t>(animIndex)];
    case 3580017232486551045ULL: // Rock.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Rock.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return ROCK_HITBOXES[static_cast<size_t>(animIndex)];
    case 10827245987864850418ULL: // Shack.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Shack.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return SHACK_HITBOXES[static_cast<size_t>(animIndex)];
    case 9961350252296877671ULL: // Shark.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Shark.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return SHARK_HITBOXES[static_cast<size_t>(animIndex)];
    case 95593630171508555ULL: // Small Ship.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Small Ship.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return SMALL_SHIP_HITBOXES[static_cast<size_t>(animIndex)];
    case 8197066040711029833ULL: // Structure Roof.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Structure Roof.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return STRUCTURE_ROOF_HITBOXES[static_cast<size_t>(animIndex)];
    case 6720941866888112724ULL: // Tent Half.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Tent Half.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return TENT_HALF_HITBOXES[static_cast<size_t>(animIndex)];
    case 4635638561910339848ULL: // Trout.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Trout.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return TROUT_HITBOXES[static_cast<size_t>(animIndex)];
    case 6219967251864365395ULL: // Whale.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Whale.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return WHALE_HITBOXES[static_cast<size_t>(animIndex)];
    case 5194337183944859859ULL: // WIzard Gnome.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("WIzard Gnome.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return WIZARD_GNOME_HITBOXES[static_cast<size_t>(animIndex)];
    case 11120902032246009447ULL: // Wizardus Maximus.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Wizardus Maximus.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return WIZARDUS_MAXIMUS_HITBOXES[static_cast<size_t>(animIndex)];
    case 10110257696652777951ULL: // Wood Log.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Wood Log.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return WOOD_LOG_HITBOXES[static_cast<size_t>(animIndex)];
    case 11098435794772261801ULL: // Wooden Sign.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Wooden Sign.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return WOODEN_SIGN_HITBOXES[static_cast<size_t>(animIndex)];
    case 13580141915670370141ULL: // Workbench Anvil.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Workbench Anvil.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return WORKBENCH_ANVIL_HITBOXES[static_cast<size_t>(animIndex)];
    case 1325286598435014939ULL: // Workbench.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Workbench.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return WORKBENCH_HITBOXES[static_cast<size_t>(animIndex)];
    default:
        throw std::invalid_argument("modèle inconnu: " + std::string(model));
    }
}

inline int getHitboxAnimCount(std::string_view model) {
    switch (fnv1a(model)) {
    case 13323386684649918935ULL: return 1;
    case 13747435391983770550ULL: return 1;
    case 3407091459781849812ULL: return 1;
    case 2093399511356210242ULL: return 1;
    case 17898453477861611922ULL: return 1;
    case 9031825582398086307ULL: return 1;
    case 457567707408776810ULL: return 1;
    case 11717132625817397306ULL: return 1;
    case 4636040087264954805ULL: return 1;
    case 12966874984239815146ULL: return 1;
    case 7279715770639237723ULL: return 1;
    case 12038926067459308407ULL: return 1;
    case 10498676486675296533ULL: return 1;
    case 8822414920946356881ULL: return 1;
    case 43419266104238807ULL: return 1;
    case 5979762319687431613ULL: return 1;
    case 18079797742962376216ULL: return 1;
    case 7053112347016484374ULL: return 1;
    case 6629345114659454775ULL: return 1;
    case 17495832583409923127ULL: return 1;
    case 7407215899548112872ULL: return 1;
    case 3520871305215156134ULL: return 1;
    case 13947614281649818433ULL: return 1;
    case 14544058116184766911ULL: return 1;
    case 13207337996222417557ULL: return 1;
    case 17320238456074668299ULL: return 1;
    case 18166710756325657996ULL: return 1;
    case 864523141503077518ULL: return 1;
    case 2848530780496432154ULL: return 1;
    case 3232718747939097547ULL: return 1;
    case 11702455964545905293ULL: return 1;
    case 8817760224752098136ULL: return 1;
    case 15409070629996595453ULL: return 1;
    case 7415739989164475097ULL: return 1;
    case 6822118105900621426ULL: return 1;
    case 9015210398630484871ULL: return 1;
    case 13924559614124968925ULL: return 1;
    case 884537951710922359ULL: return 1;
    case 1063703429258061654ULL: return 1;
    case 14988124268172234445ULL: return 1;
    case 8978142219829905140ULL: return 1;
    case 1946821391568760115ULL: return 1;
    case 10942079288083472072ULL: return 1;
    case 2009275260010462445ULL: return 1;
    case 542092486500329846ULL: return 1;
    case 1617453274723637715ULL: return 1;
    case 250052382293743817ULL: return 1;
    case 7530046063096430575ULL: return 1;
    case 187959226264539514ULL: return 1;
    case 1844866235664024225ULL: return 25;
    case 8387734073344821293ULL: return 1;
    case 15960740074572332928ULL: return 7;
    case 13683767441989082290ULL: return 11;
    case 7832564906406683116ULL: return 9;
    case 8020184341969453917ULL: return 10;
    case 8216839779464237993ULL: return 25;
    case 6444916044806432551ULL: return 1;
    case 16312408099592648602ULL: return 1;
    case 6045209746444430026ULL: return 1;
    case 14844259648179026488ULL: return 1;
    case 16252354172546207299ULL: return 1;
    case 2617917510919641318ULL: return 1;
    case 11351344699302903423ULL: return 1;
    case 4699922845773287247ULL: return 26;
    case 7191331878406336633ULL: return 1;
    case 11263048223207963976ULL: return 1;
    case 12921946068856857088ULL: return 1;
    case 568761450058500468ULL: return 1;
    case 3964210619807687674ULL: return 1;
    case 51773278944354729ULL: return 1;
    case 11252507745631995863ULL: return 1;
    case 9797506130834305841ULL: return 1;
    case 4083267152654018353ULL: return 1;
    case 13390253482545698810ULL: return 1;
    case 3755428247880425859ULL: return 1;
    case 3763816795703175852ULL: return 1;
    case 3258958639509178349ULL: return 1;
    case 1822592103067048396ULL: return 1;
    case 1013302194034540383ULL: return 1;
    case 2142323934994712913ULL: return 1;
    case 13354218580295162672ULL: return 1;
    case 14204849408738347043ULL: return 1;
    case 16816419176568324373ULL: return 1;
    case 12454953189944775342ULL: return 1;
    case 1818442041895955924ULL: return 1;
    case 8569385954112912839ULL: return 1;
    case 15817261891306146777ULL: return 1;
    case 11968107532137112600ULL: return 1;
    case 17100454562878069323ULL: return 1;
    case 8277534137487124288ULL: return 1;
    case 15733926869291618907ULL: return 1;
    case 5232240785970275505ULL: return 1;
    case 8934321839873033763ULL: return 1;
    case 70421980059792954ULL: return 24;
    case 14981570191949562030ULL: return 24;
    case 154052075518800069ULL: return 1;
    case 15957144457019503953ULL: return 6;
    case 14034074950011348202ULL: return 1;
    case 9249821881040409038ULL: return 1;
    case 7651116248817995945ULL: return 3;
    case 2754721165960137867ULL: return 6;
    case 4731818234827877961ULL: return 1;
    case 637937634354650961ULL: return 1;
    case 7225557690936425073ULL: return 1;
    case 16150172520408447273ULL: return 1;
    case 15856592852128501569ULL: return 1;
    case 6004004050644646793ULL: return 1;
    case 14781551027983491380ULL: return 1;
    case 7176079910383400111ULL: return 1;
    case 8766458835412031946ULL: return 1;
    case 1695562482223520834ULL: return 1;
    case 2954256898900626366ULL: return 1;
    case 10824608860027201394ULL: return 1;
    case 6452968715648760688ULL: return 1;
    case 11937820436570625027ULL: return 26;
    case 7231203654715857944ULL: return 1;
    case 3471085803169825111ULL: return 1;
    case 10230089478122303549ULL: return 1;
    case 1822743093126528920ULL: return 1;
    case 1965660324318311028ULL: return 1;
    case 14298625907834911464ULL: return 6;
    case 12054782361133582374ULL: return 1;
    case 4228970138577257654ULL: return 1;
    case 9515464141528426015ULL: return 1;
    case 7318887849542550421ULL: return 1;
    case 12603888741420809730ULL: return 1;
    case 8391475607108489470ULL: return 1;
    case 15497383772808363859ULL: return 1;
    case 58523959669117796ULL: return 1;
    case 6069474261684278637ULL: return 1;
    case 8099098384195222510ULL: return 1;
    case 18431262927144858635ULL: return 1;
    case 18235040442489940722ULL: return 1;
    case 1891706447131345098ULL: return 1;
    case 2384709427320576327ULL: return 1;
    case 18366836503537448711ULL: return 1;
    case 18224832688755508218ULL: return 1;
    case 17543205843938472741ULL: return 1;
    case 8429893634256937033ULL: return 1;
    case 9471915392319300902ULL: return 1;
    case 10093604405242000258ULL: return 1;
    case 9849759961901612169ULL: return 1;
    case 5745324488360861367ULL: return 1;
    case 11527945149476644522ULL: return 1;
    case 17436602372412771578ULL: return 1;
    case 11253415757129320649ULL: return 1;
    case 170562545171307100ULL: return 1;
    case 17326160239322763331ULL: return 1;
    case 16545216243022084210ULL: return 1;
    case 5359787333322856077ULL: return 1;
    case 4081673851248309836ULL: return 1;
    case 9290656558386605498ULL: return 1;
    case 7163628866990092759ULL: return 1;
    case 3433463499713349477ULL: return 1;
    case 8065758807057274284ULL: return 1;
    case 6964181786863576219ULL: return 1;
    case 4519176752356860923ULL: return 1;
    case 13643726863205292056ULL: return 1;
    case 329329820236697163ULL: return 1;
    case 6047735889082919742ULL: return 1;
    case 5145087061856801092ULL: return 1;
    case 2399626657700229958ULL: return 1;
    case 8790929133434624057ULL: return 1;
    case 12417163812102740029ULL: return 1;
    case 9589148752965550806ULL: return 1;
    case 6416867914008397327ULL: return 1;
    case 6461762939492446996ULL: return 1;
    case 8528626262160192816ULL: return 1;
    case 16923336500382105350ULL: return 1;
    case 12838560007991950478ULL: return 1;
    case 4532527997296646748ULL: return 1;
    case 14715144536756920964ULL: return 1;
    case 2602790483923947297ULL: return 1;
    case 1144186673161418524ULL: return 1;
    case 11971344565366354172ULL: return 1;
    case 1355477200031502111ULL: return 1;
    case 10170820853467317005ULL: return 1;
    case 11695323738313462355ULL: return 1;
    case 13409936733056615658ULL: return 1;
    case 7221546021248812806ULL: return 1;
    case 14551541061484013369ULL: return 1;
    case 5765875668324517031ULL: return 1;
    case 16373588576285406366ULL: return 1;
    case 11136352695725965902ULL: return 1;
    case 9122996863513927577ULL: return 1;
    case 2372299351796326728ULL: return 1;
    case 9971614924050988739ULL: return 1;
    case 837993616272257942ULL: return 1;
    case 9662749729515932109ULL: return 1;
    case 18140205639384396376ULL: return 1;
    case 10770104040552322574ULL: return 1;
    case 12564195254365270631ULL: return 1;
    case 3982737736338783605ULL: return 1;
    case 7049573039199910360ULL: return 1;
    case 16739073886419346379ULL: return 1;
    case 18285854463384110635ULL: return 1;
    case 2898063725652343766ULL: return 1;
    case 16791879674261896422ULL: return 1;
    case 12404006346108090619ULL: return 1;
    case 11876118945947769541ULL: return 1;
    case 166503831815093234ULL: return 1;
    case 2013439651338241598ULL: return 1;
    case 7033455137637745519ULL: return 1;
    case 5370747057257772896ULL: return 1;
    case 13664601087156944557ULL: return 1;
    case 1022250923328896302ULL: return 1;
    case 11777811559107544951ULL: return 1;
    case 2026817172207426210ULL: return 1;
    case 10948873912489969194ULL: return 1;
    case 2433845725788281715ULL: return 1;
    case 1449433502151698707ULL: return 1;
    case 14997055709866575578ULL: return 1;
    case 1810774515799754325ULL: return 1;
    case 6928610269353276377ULL: return 1;
    case 17911073408290782020ULL: return 1;
    case 9684138843708784935ULL: return 1;
    case 17479957156828173790ULL: return 1;
    case 12807748951401100636ULL: return 1;
    case 2885578318508328772ULL: return 1;
    case 2026454879081462857ULL: return 1;
    case 18103946786311007557ULL: return 14;
    case 15424217816323110908ULL: return 1;
    case 6122222889171771714ULL: return 1;
    case 13957425371832152840ULL: return 1;
    case 13359888248456575786ULL: return 1;
    case 3580017232486551045ULL: return 1;
    case 10827245987864850418ULL: return 1;
    case 9961350252296877671ULL: return 1;
    case 95593630171508555ULL: return 1;
    case 8197066040711029833ULL: return 1;
    case 6720941866888112724ULL: return 1;
    case 4635638561910339848ULL: return 1;
    case 6219967251864365395ULL: return 1;
    case 5194337183944859859ULL: return 1;
    case 11120902032246009447ULL: return 1;
    case 10110257696652777951ULL: return 1;
    case 11098435794772261801ULL: return 1;
    case 13580141915670370141ULL: return 1;
    case 1325286598435014939ULL: return 1;
    default:
        throw std::invalid_argument("modèle inconnu: " + std::string(model));
    }
}

#endif
