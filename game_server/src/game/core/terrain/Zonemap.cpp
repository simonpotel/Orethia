#include "game/core/terrain/Zonemap.hpp"
#include "game/core/terrain/Noise.hpp"
#include <cmath>
#include <algorithm>

#ifndef M_PI
#define M_PI 3.14159265358979323846f
#endif

namespace terrain {

namespace {
constexpr int kSmallMapDefaultIslandBase = 1;
constexpr int kSmallMapDefaultIslandVariance = 2;
constexpr int kLargeMapDefaultIslandBase = 2;
constexpr int kLargeMapDefaultIslandVariance = 3;
constexpr int kLargeMapRadiusThreshold = 30;
constexpr int kCustomIslandRadiusDivisor = 10;
constexpr int kDefaultIslandRadiusDivisor = 7;
constexpr int kIslandRingPadding = 2;
constexpr int kHexSideCount = 6;
constexpr int kLastHexSide = kHexSideCount - 1;
constexpr float kCustomIslandCoreRadiusRatio = 0.5f;
constexpr float kCustomIslandShapeThreshold = 0.68f;
constexpr float kCustomIslandShapeFalloff = 2.4f;
constexpr float kCustomIslandNoiseAmplitude = 0.75f;
constexpr float kSatelliteNoiseQOffset = 13.7f;
constexpr float kSatelliteNoiseROffset = 7.3f;
constexpr int kSatelliteNoiseOctaves = 2;
}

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

// place un point sur un anneau hexagonal sans sortir du rayon valide.
static AxialCell pointOnHexRing(int index, int count, int ringRadius) {
    if (count <= 0 || ringRadius <= 0) return { 0, 0 };

    const float position = (static_cast<float>(index) * static_cast<float>(kHexSideCount)) / static_cast<float>(count);
    const int side = std::min(kLastHexSide, static_cast<int>(std::floor(position)));
    const float t = position - static_cast<float>(side);

    const AxialCell& a = kAxialDirs[side];
    const AxialCell& b = kAxialDirs[(side + 1) % kHexSideCount];
    const float q = (static_cast<float>(a.q) + (static_cast<float>(b.q - a.q) * t)) * static_cast<float>(ringRadius);
    const float r = (static_cast<float>(a.r) + (static_cast<float>(b.r - a.r) * t)) * static_cast<float>(ringRadius);
    return roundHex(q, r);
}

static void paintSatelliteIsland(
    std::vector<ZoneType>& zones,
    const GeneratorContext& ctx,
    const AxialCell& center,
    int islandRadius,
    int islandIndex,
    NoiseModule& noiseGen,
    float noiseFrequency
) {
    const int cellCount = static_cast<int>(ctx.coords.size());
    const int coreRadius = std::max(1, static_cast<int>(static_cast<float>(islandRadius) * kCustomIslandCoreRadiusRatio));

    for (int i = 0; i < cellCount; i++) {
        const int di = hexDist(ctx.coords[i].q - center.q, ctx.coords[i].r - center.r);
        if (di > islandRadius) continue;

        if (di <= coreRadius) {
            zones[i] = ZoneType::LAND;
            continue;
        }

        const float dNorm = static_cast<float>(di) / static_cast<float>(std::max(1, islandRadius));
        const float noise = noiseGen.fbm(ctx.coords[i].q * noiseFrequency + static_cast<float>(islandIndex) * kSatelliteNoiseQOffset,
                                         ctx.coords[i].r * noiseFrequency + static_cast<float>(islandIndex) * kSatelliteNoiseROffset,
                                         kSatelliteNoiseOctaves);
        if ((kCustomIslandShapeThreshold - dNorm) * kCustomIslandShapeFalloff
            + (noise - 0.5f) * kCustomIslandNoiseAmplitude > 0.0f) {
            zones[i] = ZoneType::LAND;
        }
    }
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
    const int defaultIslandCount = (m_ctx.radius >= kLargeMapRadiusThreshold)
        ? (kLargeMapDefaultIslandBase + static_cast<int>(rng() % kLargeMapDefaultIslandVariance))
        : (kSmallMapDefaultIslandBase + static_cast<int>(rng() % kSmallMapDefaultIslandVariance));
    const bool customIslandCount = m_satelliteIslandCount != SATELLITE_ISLAND_COUNT_DISABLED;
    const int islandCount = customIslandCount
        ? std::min(m_satelliteIslandCount, SATELLITE_ISLAND_MAX_COUNT)
        : defaultIslandCount;
    const int   islandRadius = std::max(2, m_ctx.radius / (customIslandCount ? kCustomIslandRadiusDivisor : kDefaultIslandRadiusDivisor));
    const float freqS        = 3.2f / (float)std::max(1, m_ctx.radius);

    for (int k = 0; k < islandCount; k++) {
        AxialCell center{};
        if (customIslandCount) {
            const int ringRadius = std::max(1, innerRadius - islandRadius - kIslandRingPadding);
            center = pointOnHexRing(k, islandCount, ringRadius);
        } else {
            // angle équidistant autour de la carte + perturbation aléatoire
            float angle = ((float)k * 2.0f * (float)M_PI / (float)std::max(1, islandCount)) + dist01(rng) * 0.8f - 0.4f;
            float dist  = (float)innerRadius * (0.72f + dist01(rng) * 0.12f); // distance accrue par rapport au centre pour éviter la collision avec l'île principale
            center = roundHex(dist * std::cos(angle), dist * std::sin(angle));
        }
        if (m_ctx.getCoordIndex(center.q, center.r) < 0) continue; // hors limites

        if (customIslandCount) {
            paintSatelliteIsland(zones, m_ctx, center, islandRadius, k, noiseGen, freqS);
            continue;
        }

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
