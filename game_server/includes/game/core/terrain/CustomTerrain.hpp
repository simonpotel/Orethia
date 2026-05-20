#ifndef TERRAIN_CUSTOM_TERRAIN_HPP
#define TERRAIN_CUSTOM_TERRAIN_HPP

#include "net/Message.hpp"
#include <vector>

namespace terrain {

class CustomTerrainGenerator {
public:
    CustomTerrainGenerator(int seed, int radius, const std::vector<int>& biomePercents);

    std::vector<PacketMapTile> generate();

private:
    int m_seed;
    int m_radius;
    std::vector<int> m_biomePercents;
};

} // namespace terrain

#endif
