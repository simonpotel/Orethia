#include "game/core/terrain/Zonemap.hpp"
#include "game/core/terrain/Noise.hpp"
#include <cmath>
#include <algorithm>

#ifndef M_PI
#define M_PI 3.14159265358979323846f
#endif

namespace terrain {

// snap d'une position cartésienne flottante vers l'hexagone axial le plus proche
// implémente l'arrondi classique pour grille hexagonale (cube rounding)
static AxialCell roundHex(float q, float r) {
    float cubeY = -q - r;
    int rq = (int)std::round(q), ry = (int)std::round(cubeY), rr = (int)std::round(r);
    float dq = std::abs(rq - q), dy = std::abs(ry - cubeY), dr = std::abs(rr - r);
    
    // correction pour garantir q+r+s = 0
    if (dq > dy && dq > dr) rq = -ry - rr;
    else if (dy > dr)       ry = -rq - rr;
    return { rq, rr };
}

// génère la carte des zones sémantiques : land ou ocean.
std::vector<ZoneType> ZonemapModule::compute(std::mt19937& rng) const {
    const int cellCount   = (int)m_ctx.coords.size();
    const int innerRadius = m_ctx.radius - 2; // zone intérieure hors anneau océanique

    std::vector<ZoneType> zones(cellCount, ZoneType::OCEAN);
    NoiseModule noiseGen(m_ctx.seed);
    std::uniform_real_distribution<float> dist01(0.0f, 1.0f);

    // fréquence fbm proportionnelle au radius - même taille de "blobs" à tout radius
    const float freq = 1.6f / (float)std::max(1, m_ctx.radius);

    // île principale : gradient radial centré + fbm 2 octaves pour des côtes organiques
    for (int i = 0; i < cellCount; i++) {
        int d = hexDist(m_ctx.coords[i].q, m_ctx.coords[i].r);
        if (d >= innerRadius) continue; // on laisse une bordure d'eau pure

        float dNorm = (float)d / (float)std::max(1, m_ctx.radius);
        float noise = noiseGen.fbm(m_ctx.coords[i].q * freq + 3.7f, m_ctx.coords[i].r * freq + 2.1f, 2);

        // équation de la forme : décroissance radiale + perturbation par le bruit
        if ((0.52f - dNorm) * 3.2f + (noise - 0.5f) * 0.9f > 0.0f)
            zones[i] = ZoneType::LAND;
    }

    // petites îles satellites : plusieurs masses côtières dispersées pour les ports
    // sert pour les bases avancées ou camps secondaires
    const int   islandCount  = (m_ctx.radius >= 30) ? (2 + (int)(rng() % 3)) : (1 + (int)(rng() % 2));
    const int   islandRadius = std::max(2, m_ctx.radius / 7);    // légèrement plus grandes pour un camp
    const float freqS        = 3.2f / (float)std::max(1, m_ctx.radius);

    for (int k = 0; k < islandCount; k++) {
        // angle équidistant autour de la carte + perturbation aléatoire
        float angle = ((float)k * 2.0f * (float)M_PI / (float)std::max(1, islandCount)) + dist01(rng) * 0.8f - 0.4f;
        float dist  = (float)innerRadius * (0.72f + dist01(rng) * 0.12f); // distance accrue par rapport au centre pour éviter la collision avec l'île principale

        AxialCell center = roundHex(dist * std::cos(angle), dist * std::sin(angle));
        if (m_ctx.getCoordIndex(center.q, center.r) < 0) continue; // hors limites

        for (int i = 0; i < cellCount; i++) {
            // on ne dépasse jamais le rayon limite de la map
            if (hexDist(m_ctx.coords[i].q, m_ctx.coords[i].r) >= innerRadius) continue;

            int   di     = hexDist(m_ctx.coords[i].q - center.q, m_ctx.coords[i].r - center.r);
            if (di >= islandRadius) continue;

            float dNorm2 = (float)di / (float)std::max(1, islandRadius);
            float noise2 = noiseGen.fbm(m_ctx.coords[i].q * freqS + (float)k * 13.7f,
                                         m_ctx.coords[i].r * freqS + (float)k *  7.3f, 2);

            // même logique de seuillage pour les satellites
            if ((0.6f - dNorm2) * 2.5f + (noise2 - 0.5f) * 0.9f > 0.0f)
                zones[i] = ZoneType::LAND;
        }
    }

    return zones;
}

} // namespace terrain
