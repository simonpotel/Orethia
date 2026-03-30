#include <gtest/gtest.h>
#include <chrono>
#include <iostream>
#include <iomanip>
#include <unordered_set>
#include <cstring>
#include "game/core/Terrain.hpp"

// seeds de test
static const int TEST_SEEDS[] = { 42, 1337, 99991 };
// radius petit pour les tests unitaires (rapide même en debug)
static const int SMALL_RADIUS = 10;
static const int TEST_WATER = 10;

// vérifie que la génération produit le bon nombre de tiles
TEST(MapTilesTest, CorrectTileCount) {
    for (int seed : TEST_SEEDS) {
        terrain::TerrainGenerator gen(seed, SMALL_RADIUS, TEST_WATER);
        auto tiles = gen.generate();
        auto coords = makeAxialCoords(SMALL_RADIUS);
        EXPECT_EQ(tiles.size(), coords.size())
            << "seed=" << seed << " : nombre de tiles incorrect";
    }
}

// vérifie que chaque tile a un mesh non vide et des coordonnées valides
TEST(MapTilesTest, ValidTileData) {
    for (int seed : TEST_SEEDS) {
        terrain::TerrainGenerator gen(seed, SMALL_RADIUS, TEST_WATER);
        auto tiles = gen.generate();
        for (const auto& t : tiles) {
            EXPECT_TRUE(hexDist(t.q, t.r) <= SMALL_RADIUS)
                << "seed=" << seed << " tile (" << t.q << "," << t.r << ") hors du rayon";
            EXPECT_LT(t.rotation, 6)
                << "seed=" << seed << " rotation invalide: " << (int)t.rotation;
            EXPECT_GT(std::strlen(t.mesh), 0u)
                << "seed=" << seed << " mesh vide pour (" << t.q << "," << t.r << ")";
        }
    }
}

// vérifie que le centre est toujours de l'herbe (forcé par le wfc)
TEST(MapTilesTest, CenterIsGrass) {
    for (int seed : TEST_SEEDS) {
        terrain::TerrainGenerator gen(seed, SMALL_RADIUS, TEST_WATER);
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

// vérifie le déterminisme : même seed = même résultat
TEST(MapTilesTest, Deterministic) {
    for (int seed : TEST_SEEDS) {
        terrain::TerrainGenerator gen1(seed, SMALL_RADIUS, TEST_WATER);
        auto a = gen1.generate();
        terrain::TerrainGenerator gen2(seed, SMALL_RADIUS, TEST_WATER);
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

// vérifie que des seeds différentes produisent des maps différentes
TEST(MapTilesTest, DifferentSeedsDifferentMaps) {
    terrain::TerrainGenerator gen1(TEST_SEEDS[0], SMALL_RADIUS, TEST_WATER);
    auto a = gen1.generate();
    terrain::TerrainGenerator gen2(TEST_SEEDS[1], SMALL_RADIUS, TEST_WATER);
    auto b = gen2.generate();
    ASSERT_EQ(a.size(), b.size());
    int diffs = 0;
    for (size_t i = 0; i < a.size(); i++) {
        if (std::strcmp(a[i].mesh, b[i].mesh) != 0) diffs++;
    }
    EXPECT_GT(diffs, 0) << "deux seeds différentes ont produit la même map";
}

// vérifie qu'il n'y a pas de doublons de coordonnées
TEST(MapTilesTest, NoDuplicateCoords) {
    for (int seed : TEST_SEEDS) {
        terrain::TerrainGenerator gen(seed, SMALL_RADIUS, TEST_WATER);
        auto tiles = gen.generate();
        std::unordered_set<std::string> seen;
        for (const auto& t : tiles) {
            auto key = std::to_string(t.q) + "," + std::to_string(t.r);
            EXPECT_TRUE(seen.insert(key).second)
                << "seed=" << seed << " coordonnée dupliquée: " << key;
        }
    }
}

// benchmark : mesure le temps pour différents radius sur 3 seeds
// compile en release pour des résultats représentatifs :
//   cmake -DCMAKE_BUILD_TYPE=Release ..
TEST(MapTilesTest, Benchmark) {
    struct Config { int radius; double maxMs; };
    const Config configs[] = {
        { 10,  2000.0 },
        { 20,  5000.0 },
        { 35, 15000.0 },
        { 50, 15000.0 },
        { 100, 15000.0 },
    };

    for (const auto& cfg : configs) {
        auto expectedCount = makeAxialCoords(cfg.radius).size();
        std::cout << "\n=== radius=" << cfg.radius
                  << " (" << expectedCount << " tiles) ===" << std::endl;
        std::cout << std::left << std::setw(10) << "seed"
                  << std::setw(15) << "temps (ms)"
                  << std::setw(15) << "ram (KB)"
                  << std::endl;
        std::cout << std::string(40, '-') << std::endl;

        for (int seed : TEST_SEEDS) {
            auto start = std::chrono::high_resolution_clock::now();
            terrain::TerrainGenerator gen(seed, cfg.radius, TEST_WATER);
            auto tiles = gen.generate();
            auto end = std::chrono::high_resolution_clock::now();

            double ms = std::chrono::duration<double, std::milli>(end - start).count();
            double ramKB = (tiles.size() * sizeof(PacketMapTile)) / 1024.0;

            std::cout << std::left << std::setw(10) << seed
                      << std::setw(15) << std::fixed << std::setprecision(2) << ms
                      << std::setw(15) << std::fixed << std::setprecision(1) << ramKB
                      << std::endl;

            EXPECT_EQ(tiles.size(), expectedCount);
            EXPECT_LT(ms, cfg.maxMs)
                << "seed=" << seed << " radius=" << cfg.radius << " trop lent";
        }
    }
    std::cout << std::endl;
}
