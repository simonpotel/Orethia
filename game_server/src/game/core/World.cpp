#include "game/core/World.hpp"
#include "game/core/Game.hpp"
#include "game/core/terrain/Terrain.hpp"
#include "game/camps/types/Basic.hpp"
#include "game/camps/Region.hpp"
#include "game/camps/types/Port.hpp"
#include "game/world/BiomeDecorator.hpp"
#include <algorithm>
#include <array>
#include <cmath>
#include <queue>
#include <random>
#include <string>
#include <unordered_map>
#include <unordered_set>
#include <vector>

namespace {
    constexpr float kHexSize = 1.12f;
    constexpr int kCampCount = 10;
    constexpr int kCampZoneRadiusHex = 2;
    constexpr float kTerrainBaseY = -1.0f;
    constexpr float kCampGroundYOffset = 0.06f;
    constexpr float kLobbyModelsGroupY = 0.2f;
    constexpr float kPortShoreOffset = 0.56f;
    constexpr int kPortCampClearanceHex = 9;

    struct PortCandidate {
        AxialCell land;
        AxialCell water;
        uint8_t rotation = 0;
        int waterRun = 0;
    };

    struct TileSurfaceInfo { bool isCampGround = false; bool isWaterLike = false; int level = 0; };

    inline bool isWaterLikeMesh(const char* mesh) {
        const std::string name = mesh ? mesh : "";
        return name.find("water") != std::string::npos || name.find("coast") != std::string::npos || name.find("river") != std::string::npos;
    }

    inline bool isDeepWaterMesh(const char* mesh) {
        const std::string name = mesh ? mesh : "";
        return name == "hex_water";
    }

    inline std::pair<float, float> axialToWorld(int q, int r) {
        return { kHexSize * std::sqrt(3.0f) * (static_cast<float>(q) + (r * 0.5f)), kHexSize * 1.5f * r };
    }

    bool isHexDiscCampGround(int q, int r, int radius, const std::unordered_map<uint64_t, TileSurfaceInfo>& surfaceByCell, bool sameLvl) {
        auto itC = surfaceByCell.find(((uint64_t)q << 32) | (uint32_t)r);
        if (itC == surfaceByCell.end() || !itC->second.isCampGround) return false;
        int lvl = itC->second.level;
        for (int dq = -radius; dq <= radius; dq++) {
            for (int dr = std::max(-radius, -dq-radius); dr <= std::min(radius, -dq+radius); dr++) {
                auto it = surfaceByCell.find(((uint64_t)(q+dq) << 32) | (uint32_t)(r+dr));
                if (it == surfaceByCell.end() || !it->second.isCampGround || (sameLvl && it->second.level != lvl)) return false;
            }
        }
        return true;
    }

    bool isLandCell(int q, int r, const std::unordered_map<uint64_t, TileSurfaceInfo>& surfaceByCell) {
        auto it = surfaceByCell.find(((uint64_t)q << 32) | (uint32_t)r);
        return it != surfaceByCell.end() && it->second.isCampGround;
    }

    std::vector<std::unordered_set<uint64_t>> computeLandComponents(const std::unordered_map<uint64_t, TileSurfaceInfo>& surfaceByCell) {
        std::unordered_set<uint64_t> visited;
        std::vector<std::unordered_set<uint64_t>> components;

        for (const auto& kv : surfaceByCell) {
            if (!kv.second.isCampGround) continue;
            if (visited.count(kv.first)) continue;

            std::unordered_set<uint64_t> component;
            std::queue<std::pair<int,int>> bfs;
            const int startQ = (int)(kv.first >> 32);
            const int startR = (int)(uint32_t)kv.first;
            bfs.push({startQ, startR});
            visited.insert(kv.first);
            component.insert(kv.first);

            while (!bfs.empty()) {
                auto [cq, cr] = bfs.front(); bfs.pop();
                for (int d = 0; d < 6; ++d) {
                    const int nq = cq + kAxialDirs[d].q;
                    const int nr = cr + kAxialDirs[d].r;
                    const uint64_t key = ((uint64_t)nq << 32) | (uint32_t)nr;
                    if (visited.count(key)) continue;
                    auto it = surfaceByCell.find(key);
                    if (it == surfaceByCell.end() || !it->second.isCampGround) continue;
                    visited.insert(key);
                    component.insert(key);
                    bfs.push({nq, nr});
                }
            }

            components.push_back(std::move(component));
        }

        std::sort(components.begin(), components.end(), [](const auto& a, const auto& b) {
            return a.size() > b.size();
        });
        return components;
    }

    bool findPortWaterLane(int q, int r, const std::vector<PacketMapTile>& tiles, AxialCell& outWater, uint8_t& outRotation, int& outRun) {
        auto findTile = [&](int tq, int tr) -> const PacketMapTile* {
            auto it = std::find_if(tiles.begin(), tiles.end(), [&](const auto& t) {
                return (int)t.q == tq && (int)t.r == tr;
            });
            return it != tiles.end() ? &(*it) : nullptr;
        };

        int bestDir = -1;
        int bestRun = -1;
        AxialCell bestWater{};
        for (int d = 0; d < 6; ++d) {
            int run = 0;
            AxialCell firstDeep{};
            bool foundDeep = false;

            for (int step = 1; step <= 5; ++step) {
                const int tq = q + kAxialDirs[d].q * step;
                const int tr = r + kAxialDirs[d].r * step;
                const PacketMapTile* tile = findTile(tq, tr);
                if (!tile || !isWaterLikeMesh(tile->mesh)) break;

                run++;
                if (!foundDeep && isDeepWaterMesh(tile->mesh)) {
                    foundDeep = true;
                    firstDeep = { tq, tr };
                }
            }

            if (!foundDeep) continue;
            if (run > bestRun) {
                bestRun = run;
                bestDir = d;
                bestWater = firstDeep;
            }
        }

        if (bestDir < 0) return false;
        outWater = bestWater;
        outRotation = static_cast<uint8_t>(bestDir);
        outRun = bestRun;
        return true;
    }

    bool tooCloseToAny(const AxialCell& c, const std::vector<AxialCell>& cells, int minDistance) {
        for (const auto& other : cells) {
            if (hexDist(c.q - other.q, c.r - other.r) < minDistance) return true;
        }
        return false;
    }

    bool portFootprintTouchesCamp(
        const AxialCell& land,
        const AxialCell& water,
        uint8_t waterDir,
        const std::vector<AxialCell>& camps
    ) {
        std::array<AxialCell, 4> footprint = {
            land,
            water,
            AxialCell{ land.q - kAxialDirs[waterDir].q, land.r - kAxialDirs[waterDir].r },
            AxialCell{ water.q + kAxialDirs[waterDir].q, water.r + kAxialDirs[waterDir].r }
        };

        for (const auto& cell : footprint) {
            if (tooCloseToAny(cell, camps, kPortCampClearanceHex)) return true;
        }
        return false;
    }
}

void World::loadDefault(Game& game) {
    std::mt19937 rng(static_cast<uint32_t>(game.getMapSeed()));
    const auto& tiles = game.getGeneratedMapTiles();
    std::unordered_map<uint64_t, TileSurfaceInfo> surfaceByCell;
    std::vector<AxialCell> waterTiles;

    for (const auto& t : tiles) {
        bool water = isWaterLikeMesh(t.mesh);
        surfaceByCell[((uint64_t)t.q << 32) | (uint32_t)t.r] = {!water, water, (int)t.level};
        if (water) waterTiles.push_back({(int)t.q, (int)t.r});
    }

    const std::vector<std::unordered_set<uint64_t>> landComponents = computeLandComponents(surfaceByCell);
    const std::unordered_set<uint64_t> mainland = landComponents.empty()
        ? std::unordered_set<uint64_t>{}
        : landComponents.front();
    auto mainlandKey = [](int q, int r) {
        return ((uint64_t)q << 32) | (uint32_t)r;
    };
    auto isMainlandLandCell = [&](int q, int r) {
        const uint64_t key = mainlandKey(q, r);
        return isLandCell(q, r, surfaceByCell) && (mainland.empty() || mainland.count(key) > 0);
    };
    auto isIslandLandCell = [&](const std::unordered_set<uint64_t>& island, int q, int r) {
        if (!isLandCell(q, r, surfaceByCell)) return false;
        return island.empty() || island.count(mainlandKey(q, r)) > 0;
    };
    auto hasIslandPortLandApproach = [&](const std::unordered_set<uint64_t>& island, int q, int r, uint8_t waterDir) {
        const AxialCell& out = kAxialDirs[waterDir];
        const int inlandQ = q - out.q;
        const int inlandR = r - out.r;
        const int deepInlandQ = q - out.q * 2;
        const int deepInlandR = r - out.r * 2;

        if (!isIslandLandCell(island, q, r)) return false;
        if (!isIslandLandCell(island, inlandQ, inlandR)) return false;

        int approachCells = 0;
        const std::array<AxialCell, 5> approach = {
            AxialCell{ inlandQ, inlandR },
            AxialCell{ deepInlandQ, deepInlandR },
            AxialCell{ inlandQ + kAxialDirs[(waterDir + 1) % 6].q, inlandR + kAxialDirs[(waterDir + 1) % 6].r },
            AxialCell{ inlandQ + kAxialDirs[(waterDir + 5) % 6].q, inlandR + kAxialDirs[(waterDir + 5) % 6].r },
            AxialCell{ q + kAxialDirs[(waterDir + 3) % 6].q, r + kAxialDirs[(waterDir + 3) % 6].r }
        };
        for (const auto& cell : approach) {
            if (isIslandLandCell(island, cell.q, cell.r)) approachCells++;
        }

        return approachCells >= 3;
    };
    auto hasPortLandApproach = [&](int q, int r, uint8_t waterDir) {
        return hasIslandPortLandApproach(mainland, q, r, waterDir);
    };
    std::vector<AxialCell> pool;
    for (int rSearch = kCampZoneRadiusHex; rSearch >= 2; rSearch--) {
        for (const auto& t : tiles) {
            int q = (int)t.q, r = (int)t.r;
            const uint64_t key = ((uint64_t)q << 32) | (uint32_t)r;
            if (!mainland.empty() && !mainland.count(key)) continue; // jamais de camp sur une île
            if (game.getMapRadius() - hexDist(q, r) >= 3 && isHexDiscCampGround(q, r, rSearch, surfaceByCell, false)) {
                pool.push_back({q, r});
            }
        }
        if (pool.size() >= kCampCount) break; // Found enough candidates with this radius
    }
    std::shuffle(pool.begin(), pool.end(), rng);

    std::vector<AxialCell> selected;
    while (selected.size() < kCampCount && !pool.empty()) {
        int bestD = -1;
        int bestIdx = 0;
        // Optimization: check a subset of the pool if it's too large, but here we just pick the furthest
        for (int i = 0; i < (int)pool.size(); ++i) {
            const auto& c = pool[i];
            int d = selected.empty() ? 9999 : 9999;
            for (const auto& s : selected) d = std::min(d, hexDist(c.q-s.q, c.r-s.r));
            if (d > bestD) { bestD = d; bestIdx = i; }
        }
        selected.push_back(pool[bestIdx]);
        pool.erase(pool.begin() + bestIdx);
    }

    for (const auto& c : selected) {
        const auto [x, z] = axialToWorld(c.q, c.r);
        uint8_t rot = 0, lvl = 0;
        auto it = std::find_if(tiles.begin(), tiles.end(), [&](const auto& t){ return t.q == c.q && t.r == c.r; });
        if (it != tiles.end()) { rot = it->rotation; lvl = it->level; }

        game.addCampTyped<Basic>(x, kTerrainBaseY + lvl * 0.5f + kCampGroundYOffset - kLobbyModelsGroupY, z, rot);
    }

    std::vector<PortCandidate> portPool;
    for (const auto& t : tiles) {
        const int q = (int)t.q;
        const int r = (int)t.r;
        const uint64_t key = mainlandKey(q, r);
        if (!mainland.empty() && !mainland.count(key)) continue;
        if (game.getMapRadius() - hexDist(q, r) < 2) continue;
        if (!isMainlandLandCell(q, r)) continue;
        if (tooCloseToAny({ q, r }, selected, kCampZoneRadiusHex + 4)) continue;

        AxialCell water{};
        uint8_t waterDir = 0;
        int waterRun = 0;
        if (!findPortWaterLane(q, r, tiles, water, waterDir, waterRun)) continue;
        if (portFootprintTouchesCamp({ q, r }, water, waterDir, selected)) continue;

        if (!hasPortLandApproach(q, r, waterDir)) continue;

        portPool.push_back({ { q, r }, water, waterDir, waterRun });
    }

    std::vector<AxialCell> selectedPorts;
    const int desiredPortCount = std::max(2, std::min(4, game.getMapRadius() / 24));
    const int minPortDistance = std::max(8, game.getMapRadius() / 4);
    while ((int)selectedPorts.size() < desiredPortCount && !portPool.empty()) {
        int bestIndex = -1;
        int bestScore = -999999;
        for (int i = 0; i < (int)portPool.size(); ++i) {
            const auto& candidate = portPool[i];
            int minSelectedDist = selectedPorts.empty() ? game.getMapRadius() : 9999;
            for (const auto& p : selectedPorts) {
                minSelectedDist = std::min(minSelectedDist, hexDist(candidate.land.q - p.q, candidate.land.r - p.r));
            }
            if (!selectedPorts.empty() && minSelectedDist < minPortDistance && (int)portPool.size() > desiredPortCount) continue;

            const int edgeScore = hexDist(candidate.land.q, candidate.land.r);
            const int score = edgeScore * 10 + minSelectedDist * 4 + candidate.waterRun * 8 + (int)(rng() % 7);
            if (score > bestScore) {
                bestScore = score;
                bestIndex = i;
            }
        }

        if (bestIndex < 0) break;
        const PortCandidate candidate = portPool[bestIndex];
        selectedPorts.push_back(candidate.land);
        portPool.erase(portPool.begin() + bestIndex);

        const auto [x, z] = axialToWorld(candidate.land.q, candidate.land.r);
        const auto [waterCenterX, waterCenterZ] = axialToWorld(candidate.water.q, candidate.water.r);
        const float dx = waterCenterX - x;
        const float dz = waterCenterZ - z;
        const float dist = std::max(0.001f, std::sqrt(dx * dx + dz * dz));
        const float nx = dx / dist;
        const float nz = dz / dist;
        const float modelX = x + nx * kHexSize * kPortShoreOffset;
        const float modelZ = z + nz * kHexSize * kPortShoreOffset;
        const float berthX = waterCenterX;
        const float berthZ = waterCenterZ;
        uint8_t lvl = 0;
        auto it = std::find_if(tiles.begin(), tiles.end(), [&](const auto& t){ return t.q == candidate.land.q && t.r == candidate.land.r; });
        if (it != tiles.end()) lvl = it->level;

        const float dockRotY = std::atan2(nx, nz) - 1.57079633f;
        game.addCampTyped<Port>(
            x,
            kTerrainBaseY + lvl * 0.5f + kCampGroundYOffset,
            z,
            candidate.rotation,
            modelX,
            modelZ,
            berthX,
            berthZ,
            dockRotY
        );
    }

    // un port par île satellite : on garantit que chaque petite île dispose d'un accès maritime
    for (size_t isl = 1; isl < landComponents.size(); ++isl) {
        const auto& island = landComponents[isl];
        if (island.empty()) continue;

        std::vector<PortCandidate> satellitePool;
        for (const uint64_t key : island) {
            const int q = (int)(key >> 32);
            const int r = (int)(uint32_t)key;
            if (game.getMapRadius() - hexDist(q, r) < 1) continue;

            AxialCell water{};
            uint8_t waterDir = 0;
            int waterRun = 0;
            if (!findPortWaterLane(q, r, tiles, water, waterDir, waterRun)) continue;
            if (portFootprintTouchesCamp({ q, r }, water, waterDir, selected)) continue;
            if (portFootprintTouchesCamp({ q, r }, water, waterDir, selectedPorts)) continue;
            if (!hasIslandPortLandApproach(island, q, r, waterDir)) continue;

            satellitePool.push_back({ { q, r }, water, waterDir, waterRun });
        }

        if (satellitePool.empty()) continue;

        int bestIndex = 0;
        int bestScore = -999999;
        for (int i = 0; i < (int)satellitePool.size(); ++i) {
            const auto& candidate = satellitePool[i];
            const int edgeScore = hexDist(candidate.land.q, candidate.land.r);
            const int score = edgeScore * 6 + candidate.waterRun * 10 + (int)(rng() % 5);
            if (score > bestScore) {
                bestScore = score;
                bestIndex = i;
            }
        }

        const PortCandidate candidate = satellitePool[bestIndex];
        selectedPorts.push_back(candidate.land);

        const auto [x, z] = axialToWorld(candidate.land.q, candidate.land.r);
        const auto [waterCenterX, waterCenterZ] = axialToWorld(candidate.water.q, candidate.water.r);
        const float dx = waterCenterX - x;
        const float dz = waterCenterZ - z;
        const float dist = std::max(0.001f, std::sqrt(dx * dx + dz * dz));
        const float nx = dx / dist;
        const float nz = dz / dist;
        const float modelX = x + nx * kHexSize * kPortShoreOffset;
        const float modelZ = z + nz * kHexSize * kPortShoreOffset;
        const float berthX = waterCenterX;
        const float berthZ = waterCenterZ;
        uint8_t lvl = 0;
        auto it = std::find_if(tiles.begin(), tiles.end(), [&](const auto& t){ return t.q == candidate.land.q && t.r == candidate.land.r; });
        if (it != tiles.end()) lvl = it->level;

        const float dockRotY = std::atan2(nx, nz) - 1.57079633f;
        game.addCampTyped<Port>(
            x,
            kTerrainBaseY + lvl * 0.5f + kCampGroundYOffset,
            z,
            candidate.rotation,
            modelX,
            modelZ,
            berthX,
            berthZ,
            dockRotY
        );
    }

    std::vector<std::pair<int, int>> exclusions;
    for (const auto& c : selected) exclusions.emplace_back(c.q, c.r);
    for (const auto& c : selectedPorts) exclusions.emplace_back(c.q, c.r);
    game::world::BiomeDecorator::decorate(game, tiles, game.getMapRadius(), game.getMapSeed(), exclusions, kCampZoneRadiusHex + 1);

    // partition des camps en regions (territoires).
    // critère : tri angulaire autour du centre puis groupement par paquets de ~3 camps.
    // donne des regions visuellement contiguës dans la grande majorité des cartes
    // sans dépendre d'une heuristique de clustering plus lourde.
    auto& regions = game.getRegions();
    regions.clear();

    const size_t campCount = game.getCampCount();
    if (campCount == 0) return;

    struct CampRef { int campId; float angle; float x; float z; };
    std::vector<CampRef> refs;
    refs.reserve(campCount);
    for (size_t i = 0; i < campCount; ++i) {
        Camp* camp = game.getCamp(i);
        if (!camp) continue;
        const float cx = camp->getX();
        const float cz = camp->getZ();
        refs.push_back({ camp->getCampId(), std::atan2(cz, cx), cx, cz });
    }
    std::sort(refs.begin(), refs.end(), [](const CampRef& a, const CampRef& b) { return a.angle < b.angle; });

    // taille cible d'une region (bornée pour rester sous le plafond du packet réseau)
    constexpr int kCampsPerRegion = 3;
    constexpr int kMaxCampsPerRegion = 16;
    const int targetSize = std::min(kCampsPerRegion, kMaxCampsPerRegion);

    // palette stable couleur par region (HSV -> RGB simple). assure une cohérence
    // visuelle indépendante du seed.
    auto colorFromIndex = [](int idx, float& r, float& g, float& b) {
        const float h = std::fmod(static_cast<float>(idx) * 0.6180339887f, 1.0f); // golden ratio pour répartition
        const float s = 0.65f;
        const float v = 0.95f;
        const float c = v * s;
        const float hp = h * 6.0f;
        const float x = c * (1.0f - std::fabs(std::fmod(hp, 2.0f) - 1.0f));
        float rp = 0, gp = 0, bp = 0;
        if      (hp < 1.0f) { rp = c; gp = x; }
        else if (hp < 2.0f) { rp = x; gp = c; }
        else if (hp < 3.0f) { gp = c; bp = x; }
        else if (hp < 4.0f) { gp = x; bp = c; }
        else if (hp < 5.0f) { rp = x; bp = c; }
        else                { rp = c; bp = x; }
        const float m = v - c;
        r = rp + m; g = gp + m; b = bp + m;
    };

    int nextRegionId = 1;
    for (size_t start = 0; start < refs.size(); ) {
        const size_t end = std::min(start + static_cast<size_t>(targetSize), refs.size());
        Region region;
        region.id = nextRegionId++;
        region.name = "Region " + std::to_string(region.id);
        float sumX = 0.0f, sumZ = 0.0f;
        for (size_t i = start; i < end; ++i) {
            region.campIds.push_back(refs[i].campId);
            sumX += refs[i].x;
            sumZ += refs[i].z;
        }
        const float n = static_cast<float>(end - start);
        region.centerX = sumX / n;
        region.centerZ = sumZ / n;
        colorFromIndex(region.id, region.colorR, region.colorG, region.colorB);
        regions.push_back(std::move(region));
        start = end;
    }
}
