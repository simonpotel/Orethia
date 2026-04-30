#include "game/core/World.hpp"
#include "game/core/Game.hpp"
#include "game/core/terrain/Terrain.hpp"
#include "game/camps/types/Basic.hpp"
#include "game/camps/Region.hpp"
#include "game/world/BiomeDecorator.hpp"
#include <algorithm>
#include <array>
#include <cmath>
#include <random>
#include <string>
#include <unordered_map>
#include <vector>

namespace {
    constexpr float kHexSize = 1.12f;
    constexpr int kCampCount = 10;
    constexpr int kCampZoneRadiusHex = 2;
    constexpr float kTerrainBaseY = -1.0f;
    constexpr float kCampGroundYOffset = 0.06f;
    constexpr float kLobbyModelsGroupY = 0.2f;

    struct TileSurfaceInfo { bool isCampGround = false; bool isWaterLike = false; int level = 0; };

    inline bool isWaterLikeMesh(const char* mesh) {
        const std::string name = mesh ? mesh : "";
        return name.find("water") != std::string::npos || name.find("coast") != std::string::npos || name.find("river") != std::string::npos;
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

    int minDistanceToWater(int q, int r, const std::vector<AxialCell>& water) {
        int best = 9999;
        for (const auto& w : water) best = std::min(best, hexDist(q - w.q, r - w.r));
        return best;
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

    std::vector<AxialCell> pool;
    for (const auto& t : tiles) {
        int q = (int)t.q, r = (int)t.r;
        if (game.getMapRadius() - hexDist(q, r) >= 3 && isHexDiscCampGround(q, r, kCampZoneRadiusHex, surfaceByCell, false)) pool.push_back({q, r});
    }
    std::shuffle(pool.begin(), pool.end(), rng);

    std::vector<AxialCell> selected;
    while (selected.size() < kCampCount && !pool.empty()) {
        int bestD = -1; AxialCell bestC = pool[0];
        for (const auto& c : pool) {
            int d = selected.empty() ? 9999 : 9999;
            for (const auto& s : selected) d = std::min(d, hexDist(c.q-s.q, c.r-s.r));
            if (d > bestD) { bestD = d; bestC = c; }
        }
        selected.push_back(bestC);
        pool.erase(std::remove_if(pool.begin(), pool.end(), [&](const auto& c){ return c.q == bestC.q && c.r == bestC.r; }), pool.end());
    }

    auto& mapTiles = game.getGeneratedMapTiles();
    auto getTilePath = [](const std::string& m) {
        std::string s = "base/";
        if (m.find("road") != std::string::npos) s = "roads/";
        else if (m.find("coast") != std::string::npos) s = "coast/";
        else if (m.find("river") != std::string::npos) s = "rivers/";
        return "KayKit_Medieval_Hexagon_Pack_1.0_EXTRA/Assets/gltf/tiles/" + s + m + "_camp.gltf";
    };

    for (const auto& c : selected) {
        const auto [x, z] = axialToWorld(c.q, c.r);
        uint8_t rot = 0, lvl = 0;
        auto it = std::find_if(mapTiles.begin(), mapTiles.end(), [&](const auto& t){ return t.q == c.q && t.r == c.r; });
        if (it != mapTiles.end()) { rot = it->rotation; lvl = it->level; }

        Basic* camp = game.addCampTyped<Basic>(x, kTerrainBaseY + lvl * 0.5f + kCampGroundYOffset - kLobbyModelsGroupY, z, rot);
        for (int dq = -kCampZoneRadiusHex; dq <= kCampZoneRadiusHex; dq++) {
            for (int dr = std::max(-kCampZoneRadiusHex, -dq-kCampZoneRadiusHex); dr <= std::min(kCampZoneRadiusHex, -dq+kCampZoneRadiusHex); dr++) {
                auto it = std::find_if(mapTiles.begin(), mapTiles.end(), [&](const auto& t){ return (int)t.q == c.q+dq && (int)t.r == c.r+dr; });
                if (it != mapTiles.end()) {
                    const auto t = *it; const auto [tx, tz] = axialToWorld(c.q+dq, c.r+dr);
                    camp->addEntity(game.createStaticEntity(tx, kTerrainBaseY + t.level * 0.5f, tz, 0, -(t.rotation * 3.14159f) / 3.0f, 0, 1.0f, -1, getTilePath(t.mesh)));
                    mapTiles.erase(it);
                }
            }
        }
    }

    std::vector<std::pair<int, int>> exclusions;
    for (const auto& c : selected) exclusions.emplace_back(c.q, c.r);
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
