#include "game/core/World.hpp"
#include "game/core/Game.hpp"
#include "game/core/Terrain.hpp"
#include "game/camps/types/Basic.hpp"
#include <cmath>
#include <random>
#include <algorithm>
#include <string>
#include <unordered_map>
#include <vector>

namespace {
    constexpr float kHexSize = 1.12f;
    constexpr int kCampCount = 5;
    constexpr float kCampY = 0.2f;

    struct TileSurfaceInfo {
        bool isCampGround = false;
        bool isWaterLike = false;
        int level = 0;
    };

    inline uint64_t axialKey(int q, int r) {
        return (static_cast<uint64_t>(static_cast<uint32_t>(q)) << 32) |
               static_cast<uint32_t>(r);
    }

    inline bool isCampGroundMesh(const char* mesh) {
        const std::string name = mesh ? mesh : "";
        return name.find("water") == std::string::npos &&
               name.find("coast") == std::string::npos &&
               name.find("river") == std::string::npos &&
               name.find("sloped") == std::string::npos;
    }

    inline bool isWaterLikeMesh(const char* mesh) {
        const std::string name = mesh ? mesh : "";
        return name.find("water") != std::string::npos ||
               name.find("coast") != std::string::npos ||
               name.find("river") != std::string::npos;
    }

    inline std::pair<float, float> axialToWorld(int q, int r) {
        const float x = kHexSize * std::sqrt(3.0f) * (static_cast<float>(q) + static_cast<float>(r) * 0.5f);
        const float z = kHexSize * 1.5f * static_cast<float>(r);
        return { x, z };
    }

    bool isHexDiscCampGround(
        int q,
        int r,
        int radius,
        const std::unordered_map<uint64_t, TileSurfaceInfo>& surfaceByCell
    ) {
        const uint64_t center = axialKey(q, r);
        auto itCenter = surfaceByCell.find(center);
        if (itCenter == surfaceByCell.end() || !itCenter->second.isCampGround) return false;

        const int expectedLevel = itCenter->second.level;

        for (int dq = -radius; dq <= radius; dq++) {
            const int drMin = std::max(-radius, -dq - radius);
            const int drMax = std::min(radius, -dq + radius);
            for (int dr = drMin; dr <= drMax; dr++) {
                const uint64_t nk = axialKey(q + dq, r + dr);
                auto it = surfaceByCell.find(nk);
                if (it == surfaceByCell.end() ||
                    !it->second.isCampGround ||
                    it->second.level != expectedLevel) return false;
            }
        }
        return true;
    }

    bool respectsMinDistance(const AxialCell& candidate, const std::vector<AxialCell>& selected, int minDist) {
        for (const auto& c : selected) {
            if (hexDist(candidate.q - c.q, candidate.r - c.r) < minDist) {
                return false;
            }
        }
        return true;
    }

    int minDistanceToWaterLike(int q, int r, const std::vector<AxialCell>& waterTiles) {
        if (waterTiles.empty()) return 9999;
        int best = 9999;
        for (const auto& w : waterTiles) {
            const int d = hexDist(q - w.q, r - w.r);
            if (d < best) best = d;
        }
        return best;
    }
}

void World::loadDefault(Game& game) {
    // Camps générés procéduralement sur 7 hexagones, uniquement sur terre.
    std::mt19937 rng(static_cast<uint32_t>(game.getMapSeed()));

    const auto& tiles = game.getGeneratedMapTiles();
    std::unordered_map<uint64_t, TileSurfaceInfo> surfaceByCell;
    surfaceByCell.reserve(tiles.size());

    for (const auto& t : tiles) {
        surfaceByCell[axialKey(static_cast<int>(t.q), static_cast<int>(t.r))] = {
            isCampGroundMesh(t.mesh),
            isWaterLikeMesh(t.mesh),
            static_cast<int>(t.level)
        };
    }

    std::vector<AxialCell> waterLikeTiles;
    waterLikeTiles.reserve(tiles.size());
    for (const auto& t : tiles) {
        const uint64_t key = axialKey(static_cast<int>(t.q), static_cast<int>(t.r));
        auto it = surfaceByCell.find(key);
        if (it != surfaceByCell.end() && it->second.isWaterLike) {
            waterLikeTiles.push_back({ static_cast<int>(t.q), static_cast<int>(t.r) });
        }
    }

    std::vector<AxialCell> strictCandidates;
    std::vector<AxialCell> relaxedCandidates;
    strictCandidates.reserve(tiles.size());
    relaxedCandidates.reserve(tiles.size());
    for (const auto& t : tiles) {
        const int q = static_cast<int>(t.q);
        const int r = static_cast<int>(t.r);
        const int distToWater = minDistanceToWaterLike(q, r, waterLikeTiles);
        if (isHexDiscCampGround(q, r, 2, surfaceByCell) && distToWater >= 4) {
            strictCandidates.push_back({ q, r });
        }
        if (isHexDiscCampGround(q, r, 1, surfaceByCell) && distToWater >= 2) {
            relaxedCandidates.push_back({ q, r });
        }
    }

    std::shuffle(strictCandidates.begin(), strictCandidates.end(), rng);
    std::shuffle(relaxedCandidates.begin(), relaxedCandidates.end(), rng);

    std::vector<AxialCell> selected;
    selected.reserve(kCampCount);

    for (const auto& c : strictCandidates) {
        if ((int)selected.size() >= kCampCount) break;
        if (respectsMinDistance(c, selected, 6)) {
            selected.push_back(c);
        }
    }

    if ((int)selected.size() < kCampCount) {
        for (const auto& c : strictCandidates) {
            if ((int)selected.size() >= kCampCount) break;
            if (respectsMinDistance(c, selected, 3)) {
                selected.push_back(c);
            }
        }
    }

    if ((int)selected.size() < kCampCount) {
        for (const auto& c : relaxedCandidates) {
            if ((int)selected.size() >= kCampCount) break;
            const bool alreadyUsed = std::any_of(selected.begin(), selected.end(), [&](const AxialCell& s) {
                return s.q == c.q && s.r == c.r;
            });
            if (!alreadyUsed) selected.push_back(c);
        }
    }

    if (selected.empty()) {
        int bestDist = -1;
        AxialCell bestCell{0, 0};
        for (const auto& t : tiles) {
            const int q = static_cast<int>(t.q);
            const int r = static_cast<int>(t.r);
            const uint64_t key = axialKey(q, r);
            auto it = surfaceByCell.find(key);
            if (it != surfaceByCell.end() && it->second.isCampGround) {
                const int distToWater = minDistanceToWaterLike(q, r, waterLikeTiles);
                if (distToWater > bestDist) {
                    bestDist = distToWater;
                    bestCell = { q, r };
                }
            }
        }
        selected.push_back(bestCell);
    }

    for (size_t i = 0; i < selected.size(); i++) {
        const auto [x, z] = axialToWorld(selected[i].q, selected[i].r);
        game.addCampTyped<Basic>(x, kCampY, z);
    }
}

void World::loadFromFile(Game& game, const std::string& path) {
    (void)path;
    loadDefault(game);
}

