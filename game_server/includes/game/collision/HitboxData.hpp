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
    case 10396200418834158596ULL: return 1;
    case 18158330749560639422ULL: return 1;
    case 9498138546084837447ULL: return 1;
    default:
        throw std::invalid_argument("modèle inconnu: " + std::string(model));
    }
}

#endif
