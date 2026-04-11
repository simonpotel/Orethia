#ifndef TERRAIN_NOISE_HPP
#define TERRAIN_NOISE_HPP

#include "game/core/terrain/Types.hpp"

namespace terrain {

// utilitaire de génération de bruit cohérent
class NoiseModule {
public:
    NoiseModule(int seed) : m_seed(seed) {}

    // accumulation d'octaves de bruit pour créer des formes naturelles
    float fbm(float x, float y, int octaves = 4) const;

private:
    int m_seed;
};

} // namespace terrain

#endif
