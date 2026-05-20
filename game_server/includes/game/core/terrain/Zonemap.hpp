#ifndef TERRAIN_ZONEMAP_HPP
#define TERRAIN_ZONEMAP_HPP

#include "game/core/terrain/Types.hpp"
#include <vector>
#include <random>

namespace terrain {

constexpr int SATELLITE_ISLAND_COUNT_DISABLED = -1;
constexpr int SATELLITE_ISLAND_MAX_COUNT = 6;

// segmentation sémantique pour guider la génération avant le wfc
enum class ZoneType : uint8_t {
    LAND,   // terre ferme (jouable)
    OCEAN,  // océan (bordure ou mer ouverte)
};

// gère la forme globale de la carte (land/ocean)
class ZonemapModule {
public:
    ZonemapModule(const GeneratorContext& ctx, int satelliteIslandCount = SATELLITE_ISLAND_COUNT_DISABLED)
        : m_ctx(ctx), m_satelliteIslandCount(satelliteIslandCount) {}

    // génère la segmentation sémantique du monde
    std::vector<ZoneType> compute(std::mt19937& rng) const;

private:
    const GeneratorContext& m_ctx;
    int m_satelliteIslandCount;
};

} // namespace terrain

#endif
