#include "game/utils/WaterUtils.hpp"

#include "game/utils/CoordsUtils.hpp"
#include "game/utils/ModelUtils.hpp"

#include <algorithm>
#include <cmath>
#include <queue>
#include <string>
#include <unordered_map>

namespace coord_utils = game::coords;
namespace model_utils = game::model;

namespace game::water {

bool isWaterTile(const PacketMapTile& tile) {
    const std::string name = tile.mesh;
    return name == "hex_water" || name.find("river") != std::string::npos;
}

bool nearestWaterCell(const std::vector<PacketMapTile>& tiles, float x, float z, AxialCell& out) {
    bool found = false;
    float best = 0.0f;
    for (const auto& tile : tiles) {
        if (!isWaterTile(tile)) continue;
        float wx;
        float wz;
        coord_utils::axialToWorldPosition(tile.q, tile.r, wx, wz);
        const float dx = wx - x;
        const float dz = wz - z;
        const float distSq = dx * dx + dz * dz;
        if (!found || distSq < best) {
            found = true;
            best = distSq;
            out = { tile.q, tile.r };
        }
    }
    return found;
}

std::vector<std::pair<float, float>> findWaterRoute(
    const std::vector<PacketMapTile>& tiles,
    float startX, float startZ,
    float endX, float endZ
) {
    AxialCell start{};
    AxialCell end{};
    if (!nearestWaterCell(tiles, startX, startZ, start) ||
        !nearestWaterCell(tiles, endX, endZ, end)) {
        return {};
    }

    std::vector<AxialCell> cells;
    cells.reserve(tiles.size());
    std::unordered_map<uint64_t, int> indexByCell;
    indexByCell.reserve(tiles.size());
    for (const auto& tile : tiles) {
        if (!isWaterTile(tile)) continue;
        const int index = static_cast<int>(cells.size());
        cells.push_back({ tile.q, tile.r });
        indexByCell[coord_utils::axialKey(tile.q, tile.r)] = index;
    }

    auto startIt = indexByCell.find(coord_utils::axialKey(start.q, start.r));
    auto endIt = indexByCell.find(coord_utils::axialKey(end.q, end.r));
    if (startIt == indexByCell.end() || endIt == indexByCell.end()) return {};

    std::vector<int> parent(cells.size(), -1);
    std::queue<int> q;
    q.push(startIt->second);
    parent[startIt->second] = startIt->second;

    while (!q.empty()) {
        const int current = q.front();
        q.pop();
        if (current == endIt->second) break;

        const AxialCell cell = cells[current];
        for (const auto& dir : kAxialDirs) {
            auto nextIt = indexByCell.find(coord_utils::axialKey(cell.q + dir.q, cell.r + dir.r));
            if (nextIt == indexByCell.end()) continue;
            const int next = nextIt->second;
            if (parent[next] != -1) continue;
            parent[next] = current;
            q.push(next);
        }
    }

    if (parent[endIt->second] == -1) return {};

    std::vector<int> reversed;
    for (int at = endIt->second; at != parent[at]; at = parent[at]) {
        reversed.push_back(at);
    }
    reversed.push_back(startIt->second);
    std::reverse(reversed.begin(), reversed.end());

    std::vector<std::pair<float, float>> route;
    route.reserve(reversed.size());
    for (size_t i = 0; i < reversed.size(); ++i) {
        // garde le départ, l'arrivée et un waypoint sur 3 pour limiter la taille du paquet
        if (i != 0 && i + 1 != reversed.size() && (i % 3) != 0) continue;
        const AxialCell cell = cells[reversed[i]];
        float wx;
        float wz;
        coord_utils::axialToWorldPosition(cell.q, cell.r, wx, wz);
        route.push_back({ wx, wz });
    }
    return route;
}

bool isPositionWater(const std::vector<PacketMapTile>& tiles, const EntityStorage& entities, float x, float z) {
    int q = 0;
    int r = 0;
    coord_utils::worldToAxialRounded(x, z, q, r);

    for (const auto& t : tiles) {
        if (t.q == q && t.r == r) {
            std::string name = t.mesh;
            return model_utils::modelIsWaterLike(name);
        }
    }

    // les tuiles de camp sont retirées de tiles et recréées comme entités statiques.
    // elles doivent quand même compter comme terrain valide.
    constexpr float kStaticTileRadiusSq = 1.35f * 1.35f;
    for (const auto& pair : entities) {
        const Entity* entity = pair.second.get();
        if (!entity) continue;

        EntityState state = entity->getState();
        if (!model_utils::isTerrainTileModel(state.modelPath)) continue;

        const float dx = x - state.x;
        const float dz = z - state.z;
        if (dx * dx + dz * dz <= kStaticTileRadiusSq) {
            return model_utils::modelIsWaterLike(state.modelPath);
        }
    }

    return true;
}

void snapPositionToLand(const std::vector<PacketMapTile>& tiles, const EntityStorage& entities, float& x, float& z) {
    if (!isPositionWater(tiles, entities, x, z)) return;
    bool found = false;
    for (float radius = 1.0f; radius <= 5.0f && !found; radius += 1.0f) {
        for (float angle = 0.0f; angle < 6.28f && !found; angle += 0.78f) {
            float tx = x + std::cos(angle) * radius;
            float tz = z + std::sin(angle) * radius;
            if (!isPositionWater(tiles, entities, tx, tz)) {
                x = tx;
                z = tz;
                found = true;
            }
        }
    }
}

bool findNearestWaterPosition(const std::vector<PacketMapTile>& tiles, float x, float z, float& outX, float& outZ) {
    AxialCell waterCell{};
    if (!nearestWaterCell(tiles, x, z, waterCell)) return false;
    coord_utils::axialToWorldPosition(waterCell.q, waterCell.r, outX, outZ);
    return true;
}

}
