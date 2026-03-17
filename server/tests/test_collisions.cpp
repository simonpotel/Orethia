#include <iostream>
#include <cassert>
#include "game/core/math/Geometry.hpp"
#include "game/core/Hitbox.hpp"

void testSphereSphere() {
    Geometry::Sphere s1{ {0, 0, 0}, 5.0f };
    Geometry::Sphere s2{ {8, 0, 0}, 5.0f }; // Intersects at 10.0 distance limit, here 8.0 < 10.0
    Geometry::Sphere s3{ {12, 0, 0}, 5.0f }; // 12.0 > 10.0, no intersection

    assert(s1.intersects(s2) == true);
    assert(s1.intersects(s3) == false);
    std::cout << "testSphereSphere passed!" << std::endl;
}

void testSphereCapsule() {
    Geometry::Capsule c{ {0, 0, 0}, {0, 10, 0}, 2.0f };
    Geometry::Sphere sSide{ {5, 5, 0}, 2.0f }; // Close to side, dist=5, radius sum=4 -> no hit
    Geometry::Sphere sSideHit{ {3, 5, 0}, 2.0f }; // dist=3, radius sum=4 -> hit
    Geometry::Sphere sTop{ {0, 13, 0}, 2.0f }; // dist from end=3, rad sum=4 -> hit
    
    assert(c.intersects(sSide) == false);
    assert(c.intersects(sSideHit) == true);
    assert(c.intersects(sTop) == true);
    std::cout << "testSphereCapsule passed!" << std::endl;
}

int main() {
    testSphereSphere();
    testSphereCapsule();
    std::cout << "All tests passed!" << std::endl;
    return 0;
}
