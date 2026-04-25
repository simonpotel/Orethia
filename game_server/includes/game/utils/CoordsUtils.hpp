#ifndef GAME_UTILS_COORDS_UTILS_HPP
#define GAME_UTILS_COORDS_UTILS_HPP

#include <cstdint>

namespace game::coords {

uint64_t axialKey(int q, int r);
void axialToWorldPosition(int q, int r, float& x, float& z);
void worldToAxialRounded(float x, float z, int& q, int& r);

}

#endif
