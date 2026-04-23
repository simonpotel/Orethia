#include "game/utils/CoordsUtils.hpp"
#include "game/core/terrain/Terrain.hpp"

#include <cmath>

namespace game::coords {

uint64_t axialKey(int q, int r) {
    return (static_cast<uint64_t>(static_cast<uint32_t>(q)) << 32) |
           static_cast<uint32_t>(r);
}

void axialToWorldPosition(int q, int r, float& x, float& z) {
    using namespace terrain::cst;

    x = kHexSize * std::sqrt(3.0f) * (static_cast<float>(q) + static_cast<float>(r) * 0.5f);
    z = kHexSize * 1.5f * static_cast<float>(r);
}

void worldToAxialRounded(float x, float z, int& q, int& r) {
    using namespace terrain::cst;

    const float r_f = z / (kHexSize * 1.5f);
    const float q_f = (x / (kHexSize * std::sqrt(3.0f))) - r_f * 0.5f;

    float x_c = q_f;
    float z_c = r_f;
    float y_c = -x_c - z_c;

    int rx = static_cast<int>(std::round(x_c));
    int ry = static_cast<int>(std::round(y_c));
    int rz = static_cast<int>(std::round(z_c));

    const float dx = std::abs(static_cast<float>(rx) - x_c);
    const float dy = std::abs(static_cast<float>(ry) - y_c);
    const float dz = std::abs(static_cast<float>(rz) - z_c);

    if (dx > dy && dx > dz) rx = -ry - rz;
    else if (dy > dz) ry = -rx - rz;
    else rz = -rx - ry;

    q = rx;
    r = rz;
}

}