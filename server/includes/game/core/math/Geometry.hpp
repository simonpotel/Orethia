#ifndef GEOMETRY_HPP
#define GEOMETRY_HPP

#include "game/core/math/Vector3.hpp"
#include <algorithm>

namespace Geometry {

struct Sphere {
    Vector3 center;
    float radius;

    bool intersects(const Sphere& other) const {
        return Vector3::distanceSq(center, other.center) <= (radius + other.radius) * (radius + other.radius);
    }
};

struct AABB {
    Vector3 min;
    Vector3 max;

    bool intersects(const AABB& other) const {
        return (min.x <= other.max.x && max.x >= other.min.x) &&
               (min.y <= other.max.y && max.y >= other.min.y) &&
               (min.z <= other.max.z && max.z >= other.min.z);
    }
};

struct Capsule {
    Vector3 start;
    Vector3 end;
    float radius;

    // Closest point on segment to a point
    Vector3 closestPoint(const Vector3& p) const {
        Vector3 ab = end - start;
        float t = Vector3::dot(p - start, ab) / ab.lengthSq();
        t = std::max(0.0f, std::min(1.0f, t));
        return start + ab * t;
    }

    bool intersects(const Sphere& sphere) const {
        Vector3 cp = closestPoint(sphere.center);
        return Vector3::distanceSq(cp, sphere.center) <= (radius + sphere.radius) * (radius + sphere.radius);
    }
    
    // Simplification for character-character collision (vertical capsules)
    bool intersects(const Capsule& other) const {
        // This is a complex calculation in 3D. 
        // For Orethia, we might optimize by assuming vertical capsules for characters.
        // For a full implementation, we'd need the distance between two segments.
        // For now, let's implement segment-segment distance.
        Vector3 u = end - start;
        Vector3 v = other.end - other.start;
        Vector3 w = start - other.start;
        float a = Vector3::dot(u, u);
        float b = Vector3::dot(u, v);
        float c = Vector3::dot(v, v);
        float d = Vector3::dot(u, w);
        float e = Vector3::dot(v, w);
        float D = a * c - b * b;
        float sc, tc;

        if (D < 1e-8) {
            sc = 0.0f;
            tc = (b > c ? d / b : e / c);
        } else {
            sc = (b * e - c * d) / D;
            tc = (a * e - b * d) / D;
        }

        sc = std::max(0.0f, std::min(1.0f, sc));
        tc = std::max(0.0f, std::min(1.0f, tc));

        Vector3 dP = w + (u * sc) - (v * tc);
        return dP.lengthSq() <= (radius + other.radius) * (radius + other.radius);
    }
};

} // namespace Geometry

#endif
