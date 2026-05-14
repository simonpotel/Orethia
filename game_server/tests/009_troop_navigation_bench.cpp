// 009_troop_navigation_bench.cpp
// Benchmark : 50 troupes qui bougent en meme temps.
// Mesure findTroopNavigationPath, resolveTroopStaticCollisions, queryNearbyTroops.

#include <gtest/gtest.h>
#include <chrono>
#include <cmath>
#include <iostream>
#include <map>
#include <memory>
#include <string>
#include <vector>

#include "../includes/game/utils/TroopGameUtils.hpp"
#include "../includes/game/entities/troops/Viking.hpp"
#include "../includes/net/Message.hpp"

static std::vector<PacketMapTile> buildFlatMap(int radius) {
    std::vector<PacketMapTile> tiles;
    for (int q = -radius; q <= radius; ++q) {
        int r1 = std::max(-radius, -q - radius);
        int r2 = std::min( radius, -q + radius);
        for (int r = r1; r <= r2; ++r) {
            PacketMapTile t{};
            t.q     = static_cast<int16_t>(q);
            t.r     = static_cast<int16_t>(r);
            t.level = 0;
            std::strncpy(t.mesh, "HexTile_Grass", sizeof(t.mesh) - 1);
            tiles.push_back(t);
        }
    }
    return tiles;
}

static game::troop_utils::EntityStorage buildTroopStorage(int n, float circleRadius = 3.0f) {
    game::troop_utils::EntityStorage storage;
    for (int i = 0; i < n; ++i) {
        const float angle = static_cast<float>(i) * (6.2831853f / static_cast<float>(n));
        const float x = std::cos(angle) * circleRadius;
        const float z = std::sin(angle) * circleRadius;
        auto troop = std::make_unique<Viking>(i + 1, x, 0.0f, z);
        troop->setOwnerId(i % 2 == 0 ? 1 : 2);
        storage[troop->getId()] = std::move(troop);
    }
    return storage;
}

using Clock = std::chrono::high_resolution_clock;
static double elapsed_us(Clock::time_point a, Clock::time_point b) {
    return std::chrono::duration<double, std::micro>(b - a).count();
}

static constexpr int N_TROOPS    = 50;
static constexpr int MAP_RADIUS  = 10;
static constexpr int BENCH_ITERS = 5;

TEST(TroopNavBench, PathfindingAll50Troops) {
    const auto tiles   = buildFlatMap(MAP_RADIUS);
    const auto storage = buildTroopStorage(N_TROOPS, 2.0f);

    const float destX = 12.0f;
    const float destZ =  0.0f;

    double totalUs = 0.0;

    for (int iter = 0; iter < BENCH_ITERS; ++iter) {
        const auto t0 = Clock::now();

        int found = 0;
        for (const auto& pair : storage) {
            const EntityState st = pair.second->getState();
            game::troop_utils::NavigationPath path;
            if (game::troop_utils::findTroopNavigationPath(
                    storage, tiles, st.x, st.z, destX, destZ, path, 0.55f)) {
                ++found;
            }
        }

        const auto t1 = Clock::now();
        totalUs += elapsed_us(t0, t1);

        EXPECT_GE(found, N_TROOPS / 2)
            << "iter " << iter << ": seulement " << found << "/" << N_TROOPS << " chemins trouves";
    }

    const double avgUs    = totalUs / BENCH_ITERS;
    const double perTroop = avgUs / N_TROOPS;

    std::cout << "\n[BENCH] findTroopNavigationPath x" << N_TROOPS << " troupes\n"
              << "  iterations  : " << BENCH_ITERS << "\n"
              << "  total moyen : " << avgUs    << " us  (" << avgUs / 1000.0 << " ms)\n"
              << "  par troupe  : " << perTroop << " us\n"
              << "  budget 60fps: 16667 us\n";

    EXPECT_LT(avgUs, 16667.0) << "50 pathfindings depassent le budget d'un tick 60 FPS";
}

TEST(TroopNavBench, CollisionResolutionAll50Troops) {
    game::troop_utils::EntityStorage storage = buildTroopStorage(N_TROOPS, 2.0f);

    std::vector<Viking*> troopPtrs;
    for (auto& pair : storage) {
        troopPtrs.push_back(static_cast<Viking*>(pair.second.get()));
    }

    double totalUs = 0.0;

    for (int iter = 0; iter < BENCH_ITERS; ++iter) {
        const auto t0 = Clock::now();

        for (Viking* v : troopPtrs) {
            game::troop_utils::resolveTroopStaticCollisions(v, storage);
        }

        const auto t1 = Clock::now();
        totalUs += elapsed_us(t0, t1);
    }

    const double avgUs    = totalUs / BENCH_ITERS;
    const double perTroop = avgUs / N_TROOPS;

    std::cout << "\n[BENCH] resolveTroopStaticCollisions x" << N_TROOPS << " troupes\n"
              << "  total moyen : " << avgUs    << " us\n"
              << "  par troupe  : " << perTroop << " us\n"
              << "  complexite  : O(N * E) E=nb entites\n";

    EXPECT_LT(avgUs, 5000.0) << "Collision resolution depasse 5ms pour 50 troupes";
}

TEST(TroopNavBench, QueryNearbyTroopsAll50) {
    const auto storage = buildTroopStorage(N_TROOPS, 2.0f);

    std::vector<const Viking*> troopPtrs;
    for (const auto& pair : storage) {
        troopPtrs.push_back(static_cast<const Viking*>(pair.second.get()));
    }

    double totalUs      = 0.0;
    int    totalNeighbors = 0;

    for (int iter = 0; iter < BENCH_ITERS; ++iter) {
        const auto t0 = Clock::now();

        for (const Viking* v : troopPtrs) {
            std::vector<Troop*> allies, enemies;
            game::troop_utils::queryNearbyTroops(storage, *v, 5.0f, false, allies, enemies);
            totalNeighbors += static_cast<int>(allies.size() + enemies.size());
        }

        const auto t1 = Clock::now();
        totalUs += elapsed_us(t0, t1);
    }

    const double avgUs    = totalUs / BENCH_ITERS;
    const double perTroop = avgUs / N_TROOPS;
    const double avgNeigh = static_cast<double>(totalNeighbors) / (BENCH_ITERS * N_TROOPS);

    std::cout << "\n[BENCH] queryNearbyTroops x" << N_TROOPS << " troupes (radius=5)\n"
              << "  total moyen : " << avgUs    << " us\n"
              << "  par troupe  : " << perTroop << " us\n"
              << "  voisins moy : " << avgNeigh << " par troupe\n"
              << "  complexite  : O(N^2) pire cas\n";

    EXPECT_LT(avgUs, 2000.0) << "queryNearbyTroops depasse 2ms pour 50 troupes";
}

// Simule Game::onTick() : collision -> scan voisins -> pathfinding si pas d'ennemis
TEST(TroopNavBench, FullTickSimulation50Troops) {
    const auto tiles   = buildFlatMap(MAP_RADIUS);
    const auto storage = buildTroopStorage(N_TROOPS, 2.0f);

    std::vector<Viking*> troopPtrs;
    for (auto& pair : storage) {
        troopPtrs.push_back(static_cast<Viking*>(pair.second.get()));
    }

    const float destX = 10.0f;
    const float destZ =  5.0f;

    double totalUs = 0.0;

    for (int iter = 0; iter < BENCH_ITERS; ++iter) {
        const auto t0 = Clock::now();

        for (Viking* v : troopPtrs) {
            game::troop_utils::resolveTroopStaticCollisions(v, storage);

            std::vector<Troop*> allies, enemies;
            game::troop_utils::queryNearbyTroops(storage, *v, 5.0f, false, allies, enemies);

            if (enemies.empty()) {
                float outX = 0.0f, outZ = 0.0f;
                const EntityState st = v->getState();
                game::troop_utils::findTroopNavigationTarget(
                    storage, tiles, st.x, st.z, destX, destZ, outX, outZ, 0.55f);
            }
        }

        const auto t1 = Clock::now();
        totalUs += elapsed_us(t0, t1);
    }

    const double avgUs    = totalUs / BENCH_ITERS;
    const double perTroop = avgUs / N_TROOPS;

    std::cout << "\n[BENCH] Tick complet (3 phases) x" << N_TROOPS << " troupes\n"
              << "  total moyen : " << avgUs     << " us  (" << avgUs / 1000.0 << " ms)\n"
              << "  par troupe  : " << perTroop  << " us\n"
              << "  budget 60fps: 16667 us\n"
              << "  complexite  : O(N^2 + N*K*logK) K<=900\n";

    EXPECT_LT(avgUs, 16667.0) << "Tick complet de 50 troupes depasse le budget 60 FPS";
}
