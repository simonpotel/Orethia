#include "game/utils/TroopGameUtils.hpp"

#include "game/core/Game.hpp"
#include "game/core/terrain/Types.hpp"
#include "game/entities/Troop.hpp"
#include "game/utils/CoordsUtils.hpp"
#include "game/utils/ModelUtils.hpp"

#include <algorithm>
#include <cmath>
#include <limits>

namespace coord_utils = game::coords;
namespace model_utils = game::model;

namespace game::troop_utils {

void resolveTroopStaticCollisions(Troop* troop, const EntityStorage& entities) {
    if (!troop || !troop->isAlive()) return;

    EntityState st = troop->getState();
    float x = st.x;
    float z = st.z;
    bool collided = false;
    const float troopHalfX = std::max(st.bbHalfX, 0.45f);
    const float troopHalfZ = std::max(st.bbHalfZ, 0.45f);

    for (int pass = 0; pass < 3; ++pass) {
        bool passCollided = false;

        for (const auto& pair : entities) {
            Entity* otherEntity = pair.second.get();
            if (!otherEntity || otherEntity == troop) continue;
            if (dynamic_cast<Troop*>(otherEntity)) continue;

            EntityState other = otherEntity->getState();
            if (model_utils::isTerrainTileModel(other.modelPath)) continue;
            if (!other.collision || other.bbHalfX <= 0.0f || other.bbHalfZ <= 0.0f) continue;

            const float diffX = x - other.x;
            const float diffZ = z - other.z;
            const float overlapX = (troopHalfX + other.bbHalfX) - std::abs(diffX);
            const float overlapZ = (troopHalfZ + other.bbHalfZ) - std::abs(diffZ);
            if (overlapX <= 0.0f || overlapZ <= 0.0f) continue;

            if (overlapX < overlapZ) {
                x += (diffX < 0.0f ? -overlapX : overlapX);
            } else {
                z += (diffZ < 0.0f ? -overlapZ : overlapZ);
            }
            passCollided = true;
            collided = true;
        }

        if (!passCollided) break;
    }

    if (collided) {
        troop->freezeAt(x, st.y, z);
    }
}

bool isTroopSpawnPositionClear(const Game& game, const EntityStorage& entities, float x, float z, float radius) {
    if (game.isPositionWater(x, z)) return false;

    for (const auto& pair : entities) {
        const Entity* entity = pair.second.get();
        if (!entity) continue;
        if (dynamic_cast<const Troop*>(entity)) continue;

        EntityState other = entity->getState();
        if (model_utils::isTerrainTileModel(other.modelPath)) continue;
        if (!other.collision || other.bbHalfX <= 0.0f || other.bbHalfZ <= 0.0f) continue;

        const float dx = std::abs(x - other.x);
        const float dz = std::abs(z - other.z);
        if (dx < radius + other.bbHalfX && dz < radius + other.bbHalfZ) {
            return false;
        }
    }

    return true;
}

static TerrainInfo sampleTerrain(const EntityStorage& entities, const std::vector<PacketMapTile>& generatedMapTiles, float x, float z) {
    TerrainInfo info;
    int q = 0;
    int r = 0;
    coord_utils::worldToAxialRounded(x, z, q, r);

    for (const auto& t : generatedMapTiles) {
        if (t.q == q && t.r == r) {
            const std::string name = t.mesh;
            info.found = true;
            info.water = model_utils::modelIsWaterLike(name);
            info.sloped = model_utils::modelIsSlopeLike(name);
            info.level = static_cast<int>(t.level);
            return info;
        }
    }

    constexpr float kStaticTileRadiusSq = 1.35f * 1.35f;
    for (const auto& pair : entities) {
        const Entity* entity = pair.second.get();
        if (!entity) continue;

        EntityState state = entity->getState();
        if (!model_utils::isTerrainTileModel(state.modelPath)) continue;

        const float dx = x - state.x;
        const float dz = z - state.z;
        if (dx * dx + dz * dz <= kStaticTileRadiusSq) {
            info.found = true;
            info.water = model_utils::modelIsWaterLike(state.modelPath);
            info.sloped = model_utils::modelIsSlopeLike(state.modelPath);
            info.level = static_cast<int>(std::round((state.y + 1.0f) / 0.5f));
            return info;
        }
    }

    return info;
}

bool isTroopTerrainStepBlocked(const EntityStorage& entities, const std::vector<PacketMapTile>& generatedMapTiles, float fromX, float fromZ, float toX, float toZ) {
    const TerrainInfo from = sampleTerrain(entities, generatedMapTiles, fromX, fromZ);
    const TerrainInfo to = sampleTerrain(entities, generatedMapTiles, toX, toZ);
    if (!from.found || !to.found || from.water || to.water) return true;

    const int levelDelta = std::abs(to.level - from.level);
    if (levelDelta == 0) return false;

    return !(from.sloped || to.sloped);
}

bool isTroopMoveSegmentClear(const Game& game, const EntityStorage& entities, const std::vector<PacketMapTile>& generatedMapTiles, float fromX, float fromZ, float toX, float toZ, float radius) {
    const float dx = toX - fromX;
    const float dz = toZ - fromZ;
    const float dist = std::sqrt(dx * dx + dz * dz);
    const int steps = std::max(1, static_cast<int>(std::ceil(dist / 0.45f)));

    float prevX = fromX;
    float prevZ = fromZ;
    for (int i = 1; i <= steps; ++i) {
        const float t = static_cast<float>(i) / static_cast<float>(steps);
        const float x = fromX + dx * t;
        const float z = fromZ + dz * t;

        if (isTroopTerrainStepBlocked(entities, generatedMapTiles, prevX, prevZ, x, z)) return false;
        if (!isTroopSpawnPositionClear(game, entities, x, z, radius)) return false;

        prevX = x;
        prevZ = z;
    }

    return true;
}

bool findTroopNavigationTarget(const Game& game, const EntityStorage& entities, const std::vector<PacketMapTile>& generatedMapTiles, float fromX, float fromZ, float destX, float destZ, float& outX, float& outZ, float radius) {
    const float dx = destX - fromX;
    const float dz = destZ - fromZ;
    const float dist = std::sqrt(dx * dx + dz * dz);
    if (dist < 0.2f) {
        outX = destX;
        outZ = destZ;
        return true;
    }

    if (isTroopMoveSegmentClear(game, entities, generatedMapTiles, fromX, fromZ, destX, destZ, radius)) {
        outX = destX;
        outZ = destZ;
        return true;
    }

    std::unordered_map<uint64_t, NavCell> cells;
    cells.reserve(generatedMapTiles.size() + 64);

    for (const auto& t : generatedMapTiles) {
        NavCell cell;
        cell.q = static_cast<int>(t.q);
        cell.r = static_cast<int>(t.r);
        cell.level = static_cast<int>(t.level);
        const std::string name = t.mesh;
        cell.water = model_utils::modelIsWaterLike(name);
        cell.slope = model_utils::modelIsSlopeLike(name);
        coord_utils::axialToWorldPosition(cell.q, cell.r, cell.x, cell.z);
        cells[coord_utils::axialKey(cell.q, cell.r)] = cell;
    }

    for (const auto& pair : entities) {
        const Entity* entity = pair.second.get();
        if (!entity) continue;

        EntityState state = entity->getState();
        if (!model_utils::isTerrainTileModel(state.modelPath)) continue;

        NavCell cell;
        coord_utils::worldToAxialRounded(state.x, state.z, cell.q, cell.r);
        cell.level = static_cast<int>(std::round((state.y + 1.0f) / 0.5f));
        cell.water = model_utils::modelIsWaterLike(state.modelPath);
        cell.slope = model_utils::modelIsSlopeLike(state.modelPath);
        cell.x = state.x;
        cell.z = state.z;
        cells[coord_utils::axialKey(cell.q, cell.r)] = cell;
    }

    int startQ = 0;
    int startR = 0;
    int goalQ = 0;
    int goalR = 0;
    coord_utils::worldToAxialRounded(fromX, fromZ, startQ, startR);
    coord_utils::worldToAxialRounded(destX, destZ, goalQ, goalR);

    const uint64_t startKey = coord_utils::axialKey(startQ, startR);
    uint64_t goalKey = coord_utils::axialKey(goalQ, goalR);
    if (cells.find(startKey) == cells.end()) return false;

    auto isCellWalkable = [&](int q, int r, bool allowEndpoint) {
        auto it = cells.find(coord_utils::axialKey(q, r));
        if (it == cells.end()) return false;
        const NavCell& cell = it->second;
        if (cell.water) return false;
        if (allowEndpoint) return true;
        return isTroopSpawnPositionClear(game, entities, cell.x, cell.z, radius);
    };

    if (!isCellWalkable(goalQ, goalR, false)) {
        int bestQ = goalQ;
        int bestR = goalR;
        int bestDist = std::numeric_limits<int>::max();
        bool foundGoal = false;
        for (int rq = -8; rq <= 8; ++rq) {
            for (int rr = std::max(-8, -rq - 8); rr <= std::min(8, -rq + 8); ++rr) {
                const int q = goalQ + rq;
                const int r = goalR + rr;
                if (!isCellWalkable(q, r, false)) continue;
                const int d = hexDist(q - startQ, r - startR);
                if (d < bestDist) {
                    bestDist = d;
                    bestQ = q;
                    bestR = r;
                    foundGoal = true;
                }
            }
        }
        if (!foundGoal) return false;
        goalQ = bestQ;
        goalR = bestR;
        goalKey = coord_utils::axialKey(goalQ, goalR);
    }

    auto canStep = [&](const NavCell& from, const NavCell& to) {
        if (to.water) return false;
        const int levelDelta = std::abs(to.level - from.level);
        if (levelDelta == 0) return true;
        return from.slope || to.slope;
    };

    std::priority_queue<OpenNode, std::vector<OpenNode>, WorseOpenNode> open;
    std::unordered_map<uint64_t, uint64_t> cameFrom;
    std::unordered_map<uint64_t, float> gScore;
    cameFrom.reserve(1024);
    gScore.reserve(1024);

    const float startHeuristic = static_cast<float>(hexDist(startQ - goalQ, startR - goalR));
    open.push({startQ, startR, startHeuristic, 0.0f});
    gScore[startKey] = 0.0f;

    bool foundPath = false;
    int iterations = 0;
    constexpr int kMaxPathIterations = 9000;
    while (!open.empty() && iterations++ < kMaxPathIterations) {
        const OpenNode current = open.top();
        open.pop();
        const uint64_t currentKey = coord_utils::axialKey(current.q, current.r);

        auto currentScoreIt = gScore.find(currentKey);
        if (currentScoreIt != gScore.end() && current.g > currentScoreIt->second + 0.001f) continue;

        if (currentKey == goalKey) {
            foundPath = true;
            break;
        }

        auto currentCellIt = cells.find(currentKey);
        if (currentCellIt == cells.end()) continue;
        const NavCell& currentCell = currentCellIt->second;

        for (const AxialCell& dir : kAxialDirs) {
            const int nq = current.q + dir.q;
            const int nr = current.r + dir.r;
            const uint64_t nk = coord_utils::axialKey(nq, nr);
            auto nextCellIt = cells.find(nk);
            if (nextCellIt == cells.end()) continue;
            const NavCell& nextCell = nextCellIt->second;

            if (!canStep(currentCell, nextCell)) continue;
            if (!isTroopSpawnPositionClear(game, entities, nextCell.x, nextCell.z, radius)) continue;

            const float stepCost = 1.0f + (nextCell.slope ? 0.35f : 0.0f) + (std::abs(nextCell.level - currentCell.level) * 0.4f);
            const float tentativeG = current.g + stepCost;
            auto oldScore = gScore.find(nk);
            if (oldScore != gScore.end() && tentativeG >= oldScore->second) continue;

            cameFrom[nk] = currentKey;
            gScore[nk] = tentativeG;
            const float h = static_cast<float>(hexDist(nq - goalQ, nr - goalR));
            open.push({nq, nr, tentativeG + h, tentativeG});
        }
    }

    if (!foundPath) return false;

    std::vector<uint64_t> path;
    uint64_t cursor = goalKey;
    path.push_back(cursor);
    while (cursor != startKey) {
        auto it = cameFrom.find(cursor);
        if (it == cameFrom.end()) return false;
        cursor = it->second;
        path.push_back(cursor);
    }
    std::reverse(path.begin(), path.end());

    if (path.size() <= 1) {
        outX = destX;
        outZ = destZ;
        return true;
    }

    size_t bestIndex = 1;
    const size_t maxLookAhead = std::min(path.size() - 1, static_cast<size_t>(5));
    for (size_t i = 1; i <= maxLookAhead; ++i) {
        auto cellIt = cells.find(path[i]);
        if (cellIt == cells.end()) break;
        if (!isTroopMoveSegmentClear(game, entities, generatedMapTiles, fromX, fromZ, cellIt->second.x, cellIt->second.z, radius)) break;
        bestIndex = i;
    }

    const NavCell& next = cells[path[bestIndex]];
    outX = next.x;
    outZ = next.z;
    return true;
}

} // namespace game::troop_utils
