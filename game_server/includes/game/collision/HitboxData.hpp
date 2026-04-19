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

// humanoid characters — half-extents at scale 1.0
constexpr std::array<AnimHitbox, 1> ARCHER_HITBOXES      = {{ { 0.30f, 0.85f, 0.30f } }};
constexpr std::array<AnimHitbox, 1> VIKING_HITBOXES       = {{ { 0.32f, 0.88f, 0.32f } }};
constexpr std::array<AnimHitbox, 1> HEALER_HITBOXES       = {{ { 0.28f, 0.82f, 0.28f } }};
constexpr std::array<AnimHitbox, 1> SUPPORT_HITBOXES      = {{ { 0.30f, 0.84f, 0.30f } }};
constexpr float MORTER_GLTF_BOUNDING_HEIGHT = 18.1213f;
constexpr std::array<AnimHitbox, 1> MORTER_HITBOXES = {{
    {
        VIKING_HITBOXES[0].halfX * (MORTER_GLTF_BOUNDING_HEIGHT / 2.0f),
        VIKING_HITBOXES[0].halfY * (MORTER_GLTF_BOUNDING_HEIGHT / 2.0f),
        VIKING_HITBOXES[0].halfZ * (MORTER_GLTF_BOUNDING_HEIGHT / 2.0f),
    },
}};
constexpr std::array<AnimHitbox, 1> TANK_HITBOXES         = {{ { 0.38f, 0.92f, 0.38f } }};
constexpr std::array<AnimHitbox, 1> ANTI_ARMOR_HITBOXES   = {{ { 0.30f, 0.85f, 0.30f } }};

constexpr std::array<AnimHitbox, 1> DESTROYER_BOAT_HITBOXES = {{
    { 0.9530332386493683f, 0.7123287916183472f, 0.322896271944046f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> FRIGATES_BOAT_HITBOXES = {{
    { 0.9530332386493683f, 0.7436399459838867f, 0.32681015133857727f }, // 0: static
}};

constexpr std::array<AnimHitbox, 1> TRANSPORTS_BOAT_HITBOXES = {{
    { 0.9530329704284668f, 0.6379650831222534f, 0.5342470407485962f }, // 0: static
}};

inline const AnimHitbox& getHitbox(std::string_view model, int animIndex) {
    switch (fnv1a(model)) {
    case 15960740074572332928ULL: // Characters/Archer.glb
        if (animIndex < 0 || animIndex >= 1) throw std::out_of_range("Archer.glb: anim hors [0,1)");
        return ARCHER_HITBOXES[static_cast<size_t>(animIndex)];
    case 8020184341969453917ULL: // Characters/Viking.glb
        if (animIndex < 0 || animIndex >= 1) throw std::out_of_range("Viking.glb: anim hors [0,1)");
        return VIKING_HITBOXES[static_cast<size_t>(animIndex)];
    case 13683767441989082290ULL: // Characters/Healer.glb
        if (animIndex < 0 || animIndex >= 1) throw std::out_of_range("Healer.glb: anim hors [0,1)");
        return HEALER_HITBOXES[static_cast<size_t>(animIndex)];
    case 7832564906406683116ULL: // Characters/Support.glb
        if (animIndex < 0 || animIndex >= 1) throw std::out_of_range("Support.glb: anim hors [0,1)");
        return SUPPORT_HITBOXES[static_cast<size_t>(animIndex)];
    case 11546089206839106022ULL: // Characters/morter.glb
        if (animIndex < 0 || animIndex >= 1) throw std::out_of_range("morter.glb: anim hors [0,1)");
        return MORTER_HITBOXES[static_cast<size_t>(animIndex)];
    case 16713627203485378447ULL: // Characters/tank.glb
        if (animIndex < 0 || animIndex >= 1) throw std::out_of_range("tank.glb: anim hors [0,1)");
        return TANK_HITBOXES[static_cast<size_t>(animIndex)];
    case 10038837496291664265ULL: // Characters/anti-armor.glb
        if (animIndex < 0 || animIndex >= 1) throw std::out_of_range("anti-armor.glb: anim hors [0,1)");
        return ANTI_ARMOR_HITBOXES[static_cast<size_t>(animIndex)];
    case 10396200418834158596ULL: // destroyer_boat.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("destroyer_boat.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return DESTROYER_BOAT_HITBOXES[static_cast<size_t>(animIndex)];
    case 18158330749560639422ULL: // frigates_boat.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("frigates_boat.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return FRIGATES_BOAT_HITBOXES[static_cast<size_t>(animIndex)];
    case 9498138546084837447ULL: // transports_boat.glb
        if (animIndex < 0 || animIndex >= 1)
            throw std::out_of_range("transports_boat.glb: anim " + std::to_string(animIndex) + " hors [0,1)");
        return TRANSPORTS_BOAT_HITBOXES[static_cast<size_t>(animIndex)];
    default:
        throw std::invalid_argument("modèle inconnu: " + std::string(model));
    }
}

inline int getHitboxAnimCount(std::string_view model) {
    switch (fnv1a(model)) {
    case 15960740074572332928ULL: return 1; // Characters/Archer.glb
    case 8020184341969453917ULL:  return 1; // Characters/Viking.glb
    case 13683767441989082290ULL: return 1; // Characters/Healer.glb
    case 7832564906406683116ULL:  return 1; // Characters/Support.glb
    case 11546089206839106022ULL: return 1; // Characters/morter.glb
    case 16713627203485378447ULL: return 1; // Characters/tank.glb
    case 10038837496291664265ULL: return 1; // Characters/anti-armor.glb
    case 10396200418834158596ULL: return 1; // destroyer_boat.glb
    case 18158330749560639422ULL: return 1; // frigates_boat.glb
    case 9498138546084837447ULL:  return 1; // transports_boat.glb
    default:
        throw std::invalid_argument("modèle inconnu: " + std::string(model));
    }
}

#endif
