#include "game/core/Hitbox.hpp"

namespace Collision {

bool intersects(const CollisionShape& s1, const CollisionShape& s2) {
    return std::visit([&](auto&& a) {
        return std::visit([&](auto&& b) {
            // We need to handle all combinations: Sphere-Sphere, Sphere-Capsule, etc.
            using T1 = std::decay_t<decltype(a)>;
            using T2 = std::decay_t<decltype(b)>;

            if constexpr (std::is_same_v<T1, Geometry::Sphere> && std::is_same_v<T2, Geometry::Sphere>) {
                return a.intersects(b);
            } else if constexpr (std::is_same_v<T1, Geometry::Capsule> && std::is_same_v<T2, Geometry::Sphere>) {
                return a.intersects(b);
            } else if constexpr (std::is_same_v<T1, Geometry::Sphere> && std::is_same_v<T2, Geometry::Capsule>) {
                return b.intersects(a);
            } else if constexpr (std::is_same_v<T1, Geometry::AABB> && std::is_same_v<T2, Geometry::AABB>) {
                return a.intersects(b);
            } else if constexpr (std::is_same_v<T1, Geometry::Capsule> && std::is_same_v<T2, Geometry::Capsule>) {
                return a.intersects(b);
            }
            // Add more as needed. For now, we prioritze Sphere and Capsule.
            return false;
        }, s2);
    }, s1);
}

} // namespace Collision
