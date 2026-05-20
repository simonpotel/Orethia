#include "game/core/terrain/CustomTerrain.hpp"
#include "game/core/terrain/Noise.hpp"
#include "game/core/terrain/Terrain.hpp"
#include "game/world/Biome.hpp"
#include <algorithm>
#include <cmath>
#include <cstdint>
#include <numeric>
#include <string>

namespace terrain {

namespace {

constexpr float kBiomeNoiseFrequency = 0.045f;
constexpr int kBiomeNoiseOctaves = 3;
constexpr int kCustomBiomeNoiseSalt = 0x5a17c3;
constexpr int kPercentTotal = 100;

struct ScoredTile {
    int index;
    float score;
    int q;
    int r;
};

bool isWaterMesh(const char* mesh) {
    if (!mesh) return true;
    return std::string(mesh).find("water") != std::string::npos;
}

std::vector<int> normalizePercentages(const std::vector<int>& input) {
    const int supportedBiomeCount = static_cast<int>(game::world::BiomeId::COUNT);
    const int count = std::min(static_cast<int>(input.size()), supportedBiomeCount);
    std::vector<int> out;
    out.reserve(count);

    int sum = 0;
    for (int i = 0; i < count; ++i) {
        const int clamped = std::max(0, std::min(kPercentTotal, input[i]));
        out.push_back(clamped);
        sum += clamped;
    }

    if (sum <= 0) return {};
    return out;
}

std::vector<int> computeTargetCounts(const std::vector<int>& percentages, int tileCount) {
    struct Remainder {
        int index;
        float value;
    };

    const int sum = std::accumulate(percentages.begin(), percentages.end(), 0);
    std::vector<int> counts(percentages.size(), 0);
    std::vector<Remainder> remainders;
    remainders.reserve(percentages.size());

    int assigned = 0;
    for (int i = 0; i < static_cast<int>(percentages.size()); ++i) {
        const float exact = static_cast<float>(tileCount * percentages[i]) / static_cast<float>(sum);
        const int whole = static_cast<int>(std::floor(exact));
        counts[i] = whole;
        assigned += whole;
        remainders.push_back({ i, exact - static_cast<float>(whole) });
    }

    std::sort(remainders.begin(), remainders.end(), [](const Remainder& a, const Remainder& b) {
        if (a.value == b.value) return a.index < b.index;
        return a.value > b.value;
    });

    for (int i = 0; assigned < tileCount && i < static_cast<int>(remainders.size()); ++i, ++assigned) {
        counts[remainders[i].index] += 1;
    }

    return counts;
}

void applyCustomBiomes(std::vector<PacketMapTile>& tiles, int seed, const std::vector<int>& percentages) {
    const std::vector<int> normalized = normalizePercentages(percentages);
    if (normalized.empty()) return;

    NoiseModule noise(seed ^ kCustomBiomeNoiseSalt);
    std::vector<ScoredTile> scoredTiles;
    scoredTiles.reserve(tiles.size());

    for (int i = 0; i < static_cast<int>(tiles.size()); ++i) {
        if (isWaterMesh(tiles[i].mesh)) continue;

        const float q = static_cast<float>(tiles[i].q);
        const float r = static_cast<float>(tiles[i].r);
        const float score = noise.fbm(q * kBiomeNoiseFrequency + 19.7f,
                                      r * kBiomeNoiseFrequency + 63.1f,
                                      kBiomeNoiseOctaves);
        scoredTiles.push_back({ i, score, tiles[i].q, tiles[i].r });
    }

    if (scoredTiles.empty()) return;

    std::sort(scoredTiles.begin(), scoredTiles.end(), [](const ScoredTile& a, const ScoredTile& b) {
        if (a.score != b.score) return a.score < b.score;
        if (a.q != b.q) return a.q < b.q;
        return a.r < b.r;
    });

    const std::vector<int> targetCounts = computeTargetCounts(normalized, static_cast<int>(scoredTiles.size()));
    int cursor = 0;
    for (int biome = 0; biome < static_cast<int>(targetCounts.size()); ++biome) {
        const int end = std::min(static_cast<int>(scoredTiles.size()), cursor + targetCounts[biome]);
        for (int i = cursor; i < end; ++i) {
            tiles[scoredTiles[i].index].biome = static_cast<uint8_t>(biome);
        }
        cursor = end;
    }
}

} // namespace

CustomTerrainGenerator::CustomTerrainGenerator(int seed, int radius, int satelliteIslandCount, const std::vector<int>& biomePercents)
    : m_seed(seed), m_radius(radius), m_satelliteIslandCount(satelliteIslandCount), m_biomePercents(biomePercents) {}

std::vector<PacketMapTile> CustomTerrainGenerator::generate() {
    TerrainGenerator baseGenerator(m_seed, m_radius, m_satelliteIslandCount);
    std::vector<PacketMapTile> tiles = baseGenerator.generate();
    applyCustomBiomes(tiles, m_seed, m_biomePercents);
    return tiles;
}

} // namespace terrain
