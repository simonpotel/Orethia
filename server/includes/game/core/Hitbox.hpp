#ifndef HITBOX_HPP
#define HITBOX_HPP

#include "game/core/math/Geometry.hpp"
#include <vector>
#include <variant>
#include <string>

namespace Collision {

using CollisionShape = std::variant<Geometry::Sphere, Geometry::AABB, Geometry::Capsule>;

struct Hurtbox {
    int id;
    CollisionShape shape;
    Vector3 localOffset; // Offset relative to entity position
    float damageMultiplier = 1.0f;
    bool active = true;

    // Helper to get world-space shape
    CollisionShape getWorldShape(const Vector3& entityPos) const {
        return std::visit([&](auto&& s) -> CollisionShape {
            auto worldS = s;
            // Simple translation for now. For rotation, we'd need a full matrix or quaternion.
            // As Orethia seems to be a top-down or simple 3D game, translation might suffice 
            // for now, but we'll add basic 3D support.
            if constexpr (std::is_same_v<std::decay_t<decltype(s)>, Geometry::Sphere>) {
                worldS.center = entityPos + localOffset + s.center;
            } else if constexpr (std::is_same_v<std::decay_t<decltype(s)>, Geometry::AABB>) {
                worldS.min = entityPos + localOffset + s.min;
                worldS.max = entityPos + localOffset + s.max;
            } else if constexpr (std::is_same_v<std::decay_t<decltype(s)>, Geometry::Capsule>) {
                worldS.start = entityPos + localOffset + s.start;
                worldS.end = entityPos + localOffset + s.end;
            }
            return worldS;
        }, shape);
    }
};

struct Hitbox {
    int id;
    int ownerId;
    CollisionShape shape;
    Vector3 localOffset;
    int damage = 0;
    bool active = false;
    std::string tag;

    // Helper to get world-space shape
    CollisionShape getWorldShape(const Vector3& entityPos) const {
        return std::visit([&](auto&& s) -> CollisionShape {
            auto worldS = s;
            if constexpr (std::is_same_v<std::decay_t<decltype(s)>, Geometry::Sphere>) {
                worldS.center = entityPos + localOffset + s.center;
            } else if constexpr (std::is_same_v<std::decay_t<decltype(s)>, Geometry::AABB>) {
                worldS.min = entityPos + localOffset + s.min;
                worldS.max = entityPos + localOffset + s.max;
            } else if constexpr (std::is_same_v<std::decay_t<decltype(s)>, Geometry::Capsule>) {
                worldS.start = entityPos + localOffset + s.start;
                worldS.end = entityPos + localOffset + s.end;
            }
            return worldS;
        }, shape);
    }
};

// Global intersection helper
bool intersects(const CollisionShape& s1, const CollisionShape& s2);

} // namespace Collision

#endif
