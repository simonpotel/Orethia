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

constexpr std::array<AnimHitbox, 1> BOAT_HITBOXES = {{
    { 2.3343784734606743f, 1.004828975925275f, 4.505357313323389f }, // 0: static
}};

constexpr std::array<AnimHitbox, 7> CHARACTERS_ARCHER_HITBOXES = {{
    { 0.9383991099860752f, 1.20692882266786f, 0.82280993508606f }, // 0: idle
    { 0.9383991099860752f, 1.0938492719472444f, 2.0155791153926232f }, // 1: run
    { 0.9383991099860752f, 1.0938495049531913f, 0.7198190822311362f }, // 2: run_onplace
    { 0.9383991099860752f, 1.4706034705466062f, 0.9247824066776006f }, // 3: tir
    { 0.9383991099860752f, 1.3809066104210612f, 0.7919681422499466f }, // 4: vise
    { 0.9383991099860752f, 1.2118516275664073f, 1.406228172117614f }, // 5: walk
    { 0.9383991099860752f, 1.2118517913358027f, 0.8108713898955138f }, // 6: walk_onplace
}};

constexpr std::array<AnimHitbox, 11> CHARACTERS_HEALER_HITBOXES = {{
    { 0.9999999761621734f, 0.9671459221573262f, 0.4455856806952375f }, // 0: Armature.001_Idle.001
    { 0.9999999761621734f, 0.9671459221573262f, 0.4455856806952375f }, // 1: Armature.001_run.001
    { 0.9999999761621734f, 0.9671459221573262f, 0.4455856806952375f }, // 2: Armature.001_walk.001
    { 0.9999999761621734f, 0.9671459221573262f, 0.4455856806952375f }, // 3: die
    { 0.9999999761621734f, 0.9671459221573262f, 0.4455856806952375f }, // 4: heal
    { 0.9999999761621734f, 0.9671459221573262f, 0.4455856806952375f }, // 5: Idle.001
    { 0.9999999761621734f, 0.9671459221573262f, 0.4455856806952375f }, // 6: mixamo.com.001
    { 0.9999999761621734f, 0.9671459221573262f, 0.4455856806952375f }, // 7: run.001
    { 0.9999999761621734f, 0.9671459221573262f, 0.4455856806952375f }, // 8: run_onplace
    { 0.9999999761621734f, 0.9671459221573262f, 0.4455856806952375f }, // 9: walk.001
    { 0.9999999761621734f, 0.9671459221573262f, 0.4455856806952375f }, // 10: walk_onplace
}};

constexpr std::array<AnimHitbox, 9> CHARACTERS_SUPPORT_HITBOXES = {{
    { 1.4610259042919649f, 1.8369918357026571f, 1.5400357376233949f }, // 0: attaque_1
    { 1.5311737003795034f, 2.0336485334443353f, 1.497487442905327f }, // 1: attaque_2
    { 1.6839123389653088f, 1.4553843255403924f, 1.0869214187146103f }, // 2: die
    { 0.9383991059693659f, 1.218111490736551f, 0.6993007175749155f }, // 3: idle
    { 0.9864396887251817f, 1.2685645900303604f, 1.9815379273945233f }, // 4: run
    { 0.9864381601703873f, 1.2685637516972597f, 0.9910736157744638f }, // 5: run_onplace
    { 1.5311737003795034f, 2.0336485334443353f, 1.497487442905327f }, // 6: usele
    { 0.9383991059693659f, 1.2346052754547128f, 1.4340159878227645f }, // 7: walk
    { 0.9383991059693659f, 1.2346053490412148f, 1.1685491556681349f }, // 8: walk_onplace
}};

constexpr std::array<AnimHitbox, 10> CHARACTERS_VIKING_HITBOXES = {{
    { 1.3976895443253685f, 1.194186920674638f, 0.8066983479518322f }, // 0: die
    { 0.958088702358009f, 1.5237261920695673f, 1.7684182880359458f }, // 1: fast_run_viking
    { 0.8316229209036692f, 1.0000001318903193f, 0.5162675797046578f }, // 2: idle_viking
    { 0.8488345067657677f, 1.0000001318903193f, 0.7149247434142985f }, // 3: mixamo.com.001
    { 0.848834383098467f, 1.0000001318903193f, 1.4087609899275422f }, // 4: run
    { 0.8488345067657677f, 1.0000001318903193f, 0.7149247434142985f }, // 5: run_onplace
    { 1.3224074250681905f, 1.738094589413656f, 1.2840834701910144f }, // 6: standing_melee_combo_attack_v2_viking
    { 0.9286981365221952f, 1.0000001318903193f, 1.170849835723227f }, // 7: standing_walk_forward_viking
    { 0.8316229209036692f, 1.0000001318903193f, 0.8824421895988769f }, // 8: walk_onplace
    { 0.8316229209036692f, 1.0000001318903193f, 1.0107229755363967f }, // 9: walking_viking
}};

constexpr std::array<AnimHitbox, 5> CHARACTERS_ANTI_ARMOR_HITBOXES = {{
    { 0.909980033134661f, 1.0927140973452578f, 0.8585564588782161f }, // 0: die
    { 0.909980033134661f, 1.1557692456085045f, 0.5667303412574791f }, // 1: idle
    { 0.909980033134661f, 0.9848136074936586f, 0.6743086698411462f }, // 2: run
    { 0.909980033134661f, 1.0918727692175556f, 0.6586329530888471f }, // 3: shoot
    { 0.909980033134661f, 1.0552501949712396f, 0.6203382488525762f }, // 4: walk
}};

constexpr std::array<AnimHitbox, 5> CHARACTERS_MORTER_HITBOXES = {{
    { 10.743051660279423f, 13.019714126429806f, 9.795107258621446f }, // 0: die
    { 9.530329552993479f, 11.778170313331133f, 7.5146580253081385f }, // 1: idle
    { 9.530329552993479f, 12.517929323014373f, 9.366331084027085f }, // 2: run
    { 9.530329552993479f, 12.199284147272028f, 8.641918309485227f }, // 3: shoot
    { 9.676070992025284f, 11.777729958302032f, 22.570393569496805f }, // 4: walk
}};

constexpr std::array<AnimHitbox, 8> CHARACTERS_TANK_HITBOXES = {{
    { 1.143553041861853f, 1.3781914866357718f, 0.989987112748251f }, // 0: attack
    { 0.9530329054793153f, 0.8510608068986301f, 0.7752340552222055f }, // 1: defend
    { 0.9530329054793153f, 0.99127057944868f, 0.7756076693985934f }, // 2: defend_stand
    { 1.1346135384172504f, 0.9611626019375443f, 0.899111583636077f }, // 3: die
    { 0.9530329054793153f, 0.920042720661858f, 0.5024865323187713f }, // 4: idle
    { 0.9530329054793153f, 0.9820909462478542f, 0.5247535321469774f }, // 5: run
    { 0.9530329054793153f, 1.0068743739752761f, 0.5521289590775038f }, // 6: walk
    { 0.9530329054793153f, 0.9909508987225009f, 0.6284255418625441f }, // 7: walk2
}};

constexpr std::array<AnimHitbox, 1> SHIP_HITBOXES = {{
    { 7.71647822111845f, 5.7395159266889095f, 2.6502909138798714f }, // 0: static
}};

inline const AnimHitbox& getHitbox(std::string_view model, int animIndex) {
    switch (fnv1a(model)) {
    case 187959226264539514ULL: // Boat.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Boat.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return BOAT_HITBOXES[static_cast<size_t>(animIndex)];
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
    case 10038837496291664265ULL: // Characters/anti-armor.glb
        if (animIndex < 0 || animIndex >= 5)
            throw std::out_of_range("Characters/anti-armor.glb: anim " + std::to_string(animIndex) + " hors [0,5)");
        return CHARACTERS_ANTI_ARMOR_HITBOXES[static_cast<size_t>(animIndex)];
    case 11546089206839106022ULL: // Characters/morter.glb
        if (animIndex < 0 || animIndex >= 5)
            throw std::out_of_range("Characters/morter.glb: anim " + std::to_string(animIndex) + " hors [0,5)");
        return CHARACTERS_MORTER_HITBOXES[static_cast<size_t>(animIndex)];
    case 16713627203485378447ULL: // Characters/tank.glb
        if (animIndex < 0 || animIndex >= 8)
            throw std::out_of_range("Characters/tank.glb: anim " + std::to_string(animIndex) + " hors [0,8)");
        return CHARACTERS_TANK_HITBOXES[static_cast<size_t>(animIndex)];
    case 2617917510919641318ULL: // Ship.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("Ship.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return SHIP_HITBOXES[static_cast<size_t>(animIndex)];
    default:
        throw std::invalid_argument("modèle inconnu: " + std::string(model));
    }
}

inline int getHitboxAnimCount(std::string_view model) {
    switch (fnv1a(model)) {
    case 187959226264539514ULL: return 1;
    case 15960740074572332928ULL: return 7;
    case 13683767441989082290ULL: return 11;
    case 7832564906406683116ULL: return 9;
    case 8020184341969453917ULL: return 10;
    case 10038837496291664265ULL: return 5;
    case 11546089206839106022ULL: return 5;
    case 16713627203485378447ULL: return 8;
    case 2617917510919641318ULL: return 1;
    default:
        throw std::invalid_argument("modèle inconnu: " + std::string(model));
    }
}

#endif
