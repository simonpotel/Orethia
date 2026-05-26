// 009_troop_navigation_bench.cpp
// Benchmark : 50 troupes qui bougent en meme temps.
// Mesure findTroopNavigationPath, resolveTroopStaticCollisions, queryNearbyTroops.

#include <gtest/gtest.h>
#include <atomic>
#include <cstddef>
#include <cstdlib>
#include <chrono>
#include <ctime>
#include <cstring>
#include <cmath>
#include <iostream>
#include <map>
#include <memory>
#include <new>
#include <string>
#include <vector>

#include "../includes/game/utils/TroopGameUtils.hpp"
#include "../includes/game/entities/troops/Viking.hpp"
#include "../includes/net/Message.hpp"

namespace {
struct alignas(std::max_align_t) AllocationHeader {
    size_t size = 0;
};

std::atomic<bool> g_trackAllocations{false};
std::atomic<size_t> g_totalAllocatedBytes{0};
std::atomic<size_t> g_currentAllocatedBytes{0};
std::atomic<size_t> g_peakAllocatedBytes{0};

void updatePeakAllocation(size_t current) {
    size_t peak = g_peakAllocatedBytes.load(std::memory_order_relaxed);
    while (current > peak &&
           !g_peakAllocatedBytes.compare_exchange_weak(
               peak, current, std::memory_order_relaxed, std::memory_order_relaxed)) {
    }
}

void trackAllocation(size_t size) {
    if (!g_trackAllocations.load(std::memory_order_relaxed)) return;
    g_totalAllocatedBytes.fetch_add(size, std::memory_order_relaxed);
    const size_t current = g_currentAllocatedBytes.fetch_add(size, std::memory_order_relaxed) + size;
    updatePeakAllocation(current);
}

void trackFree(size_t size) {
    if (!g_trackAllocations.load(std::memory_order_relaxed)) return;
    g_currentAllocatedBytes.fetch_sub(size, std::memory_order_relaxed);
}

void* allocateTracked(std::size_t size) {
    const size_t totalSize = sizeof(AllocationHeader) + size;
    auto* header = static_cast<AllocationHeader*>(std::malloc(totalSize));
    if (!header) {
        throw std::bad_alloc();
    }

    header->size = size;
    trackAllocation(size);
    return static_cast<void*>(header + 1);
}

void freeTracked(void* ptr) noexcept {
    if (!ptr) return;
    auto* header = static_cast<AllocationHeader*>(ptr) - 1;
    trackFree(header->size);
    std::free(header);
}
}

void* operator new(std::size_t size) {
    return allocateTracked(size);
}

void* operator new[](std::size_t size) {
    return allocateTracked(size);
}

void* operator new(std::size_t size, const std::nothrow_t&) noexcept {
    try {
        return allocateTracked(size);
    } catch (...) {
        return nullptr;
    }
}

void* operator new[](std::size_t size, const std::nothrow_t&) noexcept {
    try {
        return allocateTracked(size);
    } catch (...) {
        return nullptr;
    }
}

void operator delete(void* ptr) noexcept {
    freeTracked(ptr);
}

void operator delete[](void* ptr) noexcept {
    freeTracked(ptr);
}

void operator delete(void* ptr, std::size_t size) noexcept {
    (void)size;
    freeTracked(ptr);
}

void operator delete[](void* ptr, std::size_t size) noexcept {
    (void)size;
    freeTracked(ptr);
}

void operator delete(void* ptr, const std::nothrow_t&) noexcept {
    freeTracked(ptr);
}

void operator delete[](void* ptr, const std::nothrow_t&) noexcept {
    freeTracked(ptr);
}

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

struct AllocationSnapshot {
    size_t totalBytes = 0;
    size_t peakBytes = 0;
};

class AllocationMeasure {
public:
    AllocationMeasure() {
        g_totalAllocatedBytes.store(0, std::memory_order_relaxed);
        g_currentAllocatedBytes.store(0, std::memory_order_relaxed);
        g_peakAllocatedBytes.store(0, std::memory_order_relaxed);
        g_trackAllocations.store(true, std::memory_order_relaxed);
    }

    ~AllocationMeasure() {
        stop();
    }

    AllocationSnapshot stop() {
        if (!stopped_) {
            g_trackAllocations.store(false, std::memory_order_relaxed);
            snapshot_.totalBytes = g_totalAllocatedBytes.load(std::memory_order_relaxed);
            snapshot_.peakBytes = g_peakAllocatedBytes.load(std::memory_order_relaxed);
            stopped_ = true;
        }
        return snapshot_;
    }

private:
    bool stopped_ = false;
    AllocationSnapshot snapshot_{};
};

struct BenchStats {
    double wallUs = 0.0;
    double cpuUs = 0.0;
    size_t allocatedBytes = 0;
    size_t peakBytes = 0;
};

static double bytesToKiB(double bytes) {
    return bytes / 1024.0;
}

static constexpr int N_TROOPS    = 50;
static constexpr int STRESS_TROOPS = 100;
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

TEST(TroopNavBench, PathfindingResourceUsageAll100Troops) {
    const auto tiles = buildFlatMap(14);
    const auto storage = buildTroopStorage(STRESS_TROOPS, 4.0f);

    std::vector<const Entity*> troops;
    troops.reserve(STRESS_TROOPS);
    for (const auto& pair : storage) {
        troops.push_back(pair.second.get());
    }

    BenchStats total{};
    int totalFound = 0;
    int totalWaypoints = 0;

    for (int iter = 0; iter < BENCH_ITERS; ++iter) {
        const auto wallStart = Clock::now();
        const std::clock_t cpuStart = std::clock();

        AllocationMeasure allocations;
        int found = 0;
        int waypoints = 0;
        for (int i = 0; i < STRESS_TROOPS; ++i) {
            const EntityState st = troops[static_cast<size_t>(i)]->getState();
            const float angle = static_cast<float>(i) * (6.2831853f / static_cast<float>(STRESS_TROOPS));
            const float destX = -std::cos(angle) * 18.0f;
            const float destZ = -std::sin(angle) * 18.0f;

            game::troop_utils::NavigationPath path;
            if (game::troop_utils::findTroopNavigationPath(
                    storage, tiles, st.x, st.z, destX, destZ, path, 0.55f)) {
                ++found;
                waypoints += static_cast<int>(path.size());
            }
        }
        const AllocationSnapshot snapshot = allocations.stop();

        const std::clock_t cpuEnd = std::clock();
        const auto wallEnd = Clock::now();

        total.wallUs += elapsed_us(wallStart, wallEnd);
        total.cpuUs += 1000000.0 * static_cast<double>(cpuEnd - cpuStart) / static_cast<double>(CLOCKS_PER_SEC);
        total.allocatedBytes += snapshot.totalBytes;
        total.peakBytes += snapshot.peakBytes;
        totalFound += found;
        totalWaypoints += waypoints;

        EXPECT_GE(found, STRESS_TROOPS * 9 / 10)
            << "iter " << iter << ": seulement " << found << "/" << STRESS_TROOPS << " chemins trouves";
    }

    const double avgWallUs = total.wallUs / BENCH_ITERS;
    const double avgCpuUs = total.cpuUs / BENCH_ITERS;
    const double avgAllocatedBytes = static_cast<double>(total.allocatedBytes) / BENCH_ITERS;
    const double avgPeakBytes = static_cast<double>(total.peakBytes) / BENCH_ITERS;
    const double perTroopWallUs = avgWallUs / STRESS_TROOPS;
    const double perTroopCpuUs = avgCpuUs / STRESS_TROOPS;
    const double cpuRatio = avgWallUs > 0.0 ? (avgCpuUs / avgWallUs) * 100.0 : 0.0;
    const double avgWaypoints = static_cast<double>(totalWaypoints) / static_cast<double>(totalFound);

    std::cout << "\n[BENCH] Ressources pathfinding x" << STRESS_TROOPS << " troupes\n"
              << "  iterations       : " << BENCH_ITERS << "\n"
              << "  chemins trouves  : " << totalFound << "/" << (BENCH_ITERS * STRESS_TROOPS) << "\n"
              << "  waypoints moyens : " << avgWaypoints << "\n"
              << "  wall moyen       : " << avgWallUs << " us  (" << avgWallUs / 1000.0 << " ms)\n"
              << "  CPU moyen        : " << avgCpuUs << " us  (" << cpuRatio << "% d'un coeur)\n"
              << "  wall par troupe  : " << perTroopWallUs << " us\n"
              << "  CPU par troupe   : " << perTroopCpuUs << " us\n"
              << "  alloc moyen      : " << bytesToKiB(avgAllocatedBytes) << " KiB\n"
              << "  pic temporaire   : " << bytesToKiB(avgPeakBytes) << " KiB\n"
              << "  budget 60fps     : 16667 us\n";

    EXPECT_LT(avgWallUs, 33334.0) << "100 pathfindings depassent deux ticks 60 FPS";
    EXPECT_GT(avgAllocatedBytes, 0.0) << "Le compteur d'allocation n'a rien mesure";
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
