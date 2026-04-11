#ifndef TERRAIN_BIOMES_HPP
#define TERRAIN_BIOMES_HPP

#include "game/core/terrain/Types.hpp"
#include <cstdint>

namespace terrain {

// gère la détermination des biomes visuels
class BiomeModule {
public:
    BiomeModule(const GeneratorContext& ctx) : m_ctx(ctx) {}

    // calcule le biome final d'une cellule
    uint8_t compute(int cellIdx, const StateInfo& s) const;

private:
    const GeneratorContext& m_ctx;
};

} // namespace terrain

#endif
