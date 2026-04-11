#ifndef TERRAIN_MASKS_HPP
#define TERRAIN_MASKS_HPP

#include "game/core/terrain/Types.hpp"
#include "game/core/terrain/Zonemap.hpp"
#include <vector>

namespace terrain {

// applique des contraintes géométriques avant le solveur
class MaskModule {
public:
    MaskModule(const GeneratorContext& ctx) : m_ctx(ctx) {}

    // applique les contraintes de relief et d'eau
    void applyRelief(const std::vector<ZoneType>& zones, std::vector<BitSet>& possible, std::vector<int>& counts) const;
    void applyWater(const std::vector<ZoneType>& zones, std::vector<BitSet>& possible, std::vector<int>& counts) const;

private:
    const GeneratorContext& m_ctx;
};

} // namespace terrain

#endif
