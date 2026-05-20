#include <gtest/gtest.h>
#include <chrono>
#include <iostream>
#include <iomanip>
#include <unordered_set>
#include <cstring>
#include <algorithm>
#include <queue>
#include <string>
#include "game/core/terrain/Terrain.hpp"
#include "game/core/terrain/CustomTerrain.hpp"
#include "game/world/Biome.hpp"

// graines de test fixes pour assurer la reproductibilité des bugs
static const int TEST_SEEDS[] = { 42, 1337, 99991 };
// rayon réduit pour que les tests tournent en quelques millisecondes
static const int SMALL_RADIUS = 10;

static std::string coordKey(int q, int r) {
    return std::to_string(q) + "," + std::to_string(r);
}

static bool isWaterTile(const PacketMapTile& tile) {
    return std::strstr(tile.mesh, "water") != nullptr;
}

static int countLandComponents(const std::vector<PacketMapTile>& tiles) {
    std::unordered_set<std::string> land;
    for (const auto& tile : tiles) {
        if (!isWaterTile(tile)) {
            land.insert(coordKey(tile.q, tile.r));
        }
    }

    std::unordered_set<std::string> visited;
    int components = 0;

    for (const auto& start : land) {
        if (visited.count(start) > 0) continue;
        components++;

        std::queue<std::string> queue;
        queue.push(start);
        visited.insert(start);

        while (!queue.empty()) {
            const std::string current = queue.front();
            queue.pop();

            const size_t comma = current.find(',');
            const int q = std::stoi(current.substr(0, comma));
            const int r = std::stoi(current.substr(comma + 1));

            for (const auto& dir : kAxialDirs) {
                const std::string next = coordKey(q + dir.q, r + dir.r);
                if (land.count(next) == 0 || visited.count(next) > 0) continue;
                visited.insert(next);
                queue.push(next);
            }
        }
    }

    return components;
}

// test 1 : vérifie la cohérence du nombre de tuiles générées (rayon -> aire hex)
TEST(TerrainTest, CorrectTileCount) {
    for (int seed : TEST_SEEDS) {
        terrain::TerrainGenerator gen(seed, SMALL_RADIUS);
        auto tiles = gen.generate();
        auto coords = makeAxialCoords(SMALL_RADIUS);
        EXPECT_EQ(tiles.size(), coords.size())
            << "seed=" << seed << " : nombre de tiles incorrect";
    }
}

// test 2 : valide que les données critiques de chaque tuile sont présentes et saines
TEST(TerrainTest, ValidTileData) {
    for (int seed : TEST_SEEDS) {
        terrain::TerrainGenerator gen(seed, SMALL_RADIUS);
        auto tiles = gen.generate();
        for (const auto& t : tiles) {
            // distance max ne doit pas dépasser le rayon
            EXPECT_TRUE(hexDist(t.q, t.r) <= SMALL_RADIUS)
                << "seed=" << seed << " tile (" << t.q << "," << t.r << ") hors du rayon";
            // rotation hexagone doit être entre 0 et 5
            EXPECT_LT(t.rotation, 6)
                << "seed=" << seed << " rotation invalide: " << (int)t.rotation;
            // chaque tuile doit avoir un modèle assigné
            EXPECT_GT(std::strlen(t.mesh), 0u)
                << "seed=" << seed << " mesh vide pour (" << t.q << "," << t.r << ")";
        }
    }
}

// test 3 : vérifie le contrat de stabilité (0,0) == herbe plate
TEST(TerrainTest, CenterIsGrass) {
    for (int seed : TEST_SEEDS) {
        terrain::TerrainGenerator gen(seed, SMALL_RADIUS);
        auto tiles = gen.generate();
        bool found = false;
        for (const auto& t : tiles) {
            if (t.q == 0 && t.r == 0) {
                EXPECT_STREQ(t.mesh, "hex_grass")
                    << "seed=" << seed << " : le centre devrait être de l'herbe";
                found = true;
                break;
            }
        }
        EXPECT_TRUE(found) << "seed=" << seed << " : tile (0,0) introuvable";
    }
}

// test 4 : garantie absolue du déterminisme (même seed -> même monde bit-à-bit)
TEST(TerrainTest, Deterministic) {
    for (int seed : TEST_SEEDS) {
        terrain::TerrainGenerator gen1(seed, SMALL_RADIUS);
        auto a = gen1.generate();
        terrain::TerrainGenerator gen2(seed, SMALL_RADIUS);
        auto b = gen2.generate();
        ASSERT_EQ(a.size(), b.size()) << "seed=" << seed;
        for (size_t i = 0; i < a.size(); i++) {
            EXPECT_EQ(a[i].q, b[i].q);
            EXPECT_EQ(a[i].r, b[i].r);
            EXPECT_EQ(a[i].rotation, b[i].rotation);
            EXPECT_EQ(a[i].level, b[i].level);
            EXPECT_STREQ(a[i].mesh, b[i].mesh)
                << "seed=" << seed << " tile " << i << " mesh différent";
        }
    }
}

// test 5 : vérifie qu'une seed différente change bien la topologie
TEST(TerrainTest, DifferentSeedsDifferentMaps) {
    terrain::TerrainGenerator gen1(TEST_SEEDS[0], 25);
    auto a = gen1.generate();
    terrain::TerrainGenerator gen2(TEST_SEEDS[1], 25);
    auto b = gen2.generate();
    ASSERT_EQ(a.size(), b.size());
    int diffs = 0;
    for (size_t i = 0; i < a.size(); i++) {
        if (std::strcmp(a[i].mesh, b[i].mesh) != 0) diffs++;
    }
    EXPECT_GT(diffs, 0) << "deux seeds différentes ont produit la même map";
}

// test 6 : s'assure qu'aucune cellule n'est générée deux fois au même endroit
TEST(TerrainTest, NoDuplicateCoords) {
    for (int seed : TEST_SEEDS) {
        terrain::TerrainGenerator gen(seed, SMALL_RADIUS);
        auto tiles = gen.generate();
        std::unordered_set<std::string> seen;
        for (const auto& t : tiles) {
            auto key = std::to_string(t.q) + "," + std::to_string(t.r);
            EXPECT_TRUE(seen.insert(key).second)
                << "seed=" << seed << " coordonnée dupliquée: " << key;
        }
    }
}

TEST(TerrainTest, CustomBiomePercentagesAreAppliedToLandTiles) {
    constexpr int satelliteIslandCount = 3;
    const std::vector<int> requested = {10, 20, 30, 40};
    terrain::CustomTerrainGenerator gen(42, 14, satelliteIslandCount, requested);
    auto tiles = gen.generate();

    std::vector<int> counts(static_cast<size_t>(game::world::BiomeId::COUNT), 0);
    int landCount = 0;
    for (const auto& tile : tiles) {
        if (std::strstr(tile.mesh, "water") != nullptr) continue;
        landCount++;
        ASSERT_LT(tile.biome, static_cast<uint8_t>(game::world::BiomeId::COUNT));
        counts[tile.biome]++;
    }

    ASSERT_GT(landCount, 0);
    for (size_t i = 0; i < requested.size(); ++i) {
        const double actual = static_cast<double>(counts[i]) * 100.0 / static_cast<double>(landCount);
        EXPECT_NEAR(actual, requested[i], 1.0) << "biome=" << i;
    }
}

TEST(TerrainTest, CustomSatelliteIslandCountCreatesSeparateLandMasses) {
    constexpr int requestedIslands = 6;
    const std::vector<int> requestedBiomes = {25, 25, 25, 25};
    terrain::CustomTerrainGenerator gen(42, 50, requestedIslands, requestedBiomes);
    auto tiles = gen.generate();

    EXPECT_GE(countLandComponents(tiles), requestedIslands + 1);
}

// benchmark : évalue la performance de l'algorithme wfc sur de grands rayons
TEST(TerrainTest, Benchmark) {
    struct Config { int radius; double maxMs; };
    const Config configs[] = {
        { 10,  5000.0 }, // très petit
        { 20, 10000.0 },
        { 35, 20000.0 },
        { 50, 30000.0 },
        { 100, 240000.0 }, // environ 31k tiles
    };

    const std::vector<std::string> steps = {"Zonemap", "Masks", "WFC", "Biomes", "Total"};

    for (const auto& cfg : configs) {
        auto expectedCount = makeAxialCoords(cfg.radius).size();
        std::cout << "\n=== RADIUS=" << cfg.radius << " (" << expectedCount << " tiles) ===" << std::endl;
        
        // stockage pour stats : étape -> liste des temps
        std::map<std::string, std::vector<float>> stats;

        std::cout << std::left << std::setw(10) << "Seed";
        for (const auto& step : steps) std::cout << std::setw(12) << step;
        std::cout << std::endl << std::string(70, '-') << std::endl;

        for (int seed : TEST_SEEDS) {
            terrain::TerrainGenerator gen(seed, cfg.radius);
            auto report = gen.generateWithReport();

            std::cout << std::left << std::setw(10) << seed;
            for (const auto& step : steps) {
                float ms = report.stepMs[step];
                std::cout << std::setw(12) << std::fixed << std::setprecision(1) << ms;
                stats[step].push_back(ms);
            }
            std::cout << std::endl;

            EXPECT_EQ(report.tiles.size(), expectedCount);
            EXPECT_LT(report.stepMs["Total"], cfg.maxMs);
        }

        // affichage des agrégats (min/max/avg)
        std::cout << std::string(70, '-') << std::endl;
        for (const auto& type : {"Min", "Max", "Avg"}) {
            std::cout << std::left << std::setw(10) << type;
            for (const auto& step : steps) {
                const auto& v = stats[step];
                float val = 0;
                if (std::string(type) == "Min") val = *std::min_element(v.begin(), v.end());
                else if (std::string(type) == "Max") val = *std::max_element(v.begin(), v.end());
                else {
                    float sum = 0;
                    for (float x : v) sum += x;
                    val = sum / (float)v.size();
                }
                std::cout << std::setw(12) << std::fixed << std::setprecision(1) << val;
            }
            std::cout << std::endl;
        }
    }
    std::cout << std::endl;
}
