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

struct TerrainInfo {
    bool found = false;
    bool water = true;
    bool sloped = false;
    int level = 0;
};

void resolveTroopStaticCollisions(Troop* troop, const EntityStorage& entities) {
    if (!troop || !troop->isAlive()) return;
    // troupe en forçage : elle traverse les obstacles, on saute la résolution.
    if (troop->isNavForceThrough()) return;

    EntityState st = troop->getState();
    float x = st.x;
    float z = st.z;
    bool collided = false;
    const float troopRadius = std::max(st.bbHalfX, 0.45f);
    const float troopHalfX = troopRadius;
    const float troopHalfZ = troopRadius;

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
        const float correctionDx = x - st.x;
        const float correctionDz = z - st.z;
        const bool correctedPosition = correctionDx * correctionDx + correctionDz * correctionDz > 0.0001f * 0.0001f;
        if (correctedPosition) {
            troop->setPosition(x, st.y, z);
        }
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

bool findTroopNavigationPath(const EntityStorage& entities, const std::vector<PacketMapTile>& generatedMapTiles, float fromX, float fromZ, float destX, float destZ, NavigationPath& outPath, float radius) {
    outPath.clear();

    const float dx = destX - fromX;
    const float dz = destZ - fromZ;
    const float dist = std::sqrt(dx * dx + dz * dz);
    if (dist < 0.2f) {
        outPath.push_back({destX, destZ});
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

    struct StaticObstacle {
        float x = 0.0f;
        float z = 0.0f;
        float halfX = 0.0f;
        float halfZ = 0.0f;
    };
    std::vector<StaticObstacle> obstacles;
    obstacles.reserve(entities.size());

    for (const auto& pair : entities) {
        const Entity* entity = pair.second.get();
        if (!entity) continue;

        EntityState state = entity->getState();
        if (!model_utils::isTerrainTileModel(state.modelPath)) {
            if (dynamic_cast<const Troop*>(entity)) continue;
            if (!state.collision || state.bbHalfX <= 0.0f || state.bbHalfZ <= 0.0f) continue;
            obstacles.push_back({state.x, state.z, state.bbHalfX, state.bbHalfZ});
            continue;
        }

        NavCell cell;
        coord_utils::worldToAxialRounded(state.x, state.z, cell.q, cell.r);
        cell.level = static_cast<int>(std::round((state.y + 1.0f) / 0.5f));
        cell.water = model_utils::modelIsWaterLike(state.modelPath);
        cell.slope = model_utils::modelIsSlopeLike(state.modelPath);
        cell.x = state.x;
        cell.z = state.z;
        cells[coord_utils::axialKey(cell.q, cell.r)] = cell;
    }

    auto terrainAt = [&](float x, float z) -> const NavCell* {
        int q = 0;
        int r = 0;
        coord_utils::worldToAxialRounded(x, z, q, r);
        auto it = cells.find(coord_utils::axialKey(q, r));
        return it == cells.end() ? nullptr : &it->second;
    };

    auto isTerrainClear = [&](float x, float z) {
        const NavCell* center = terrainAt(x, z);
        if (!center || center->water) return false;

        const float margin = std::max(radius, 0.72f);
        for (int i = 0; i < 6; ++i) {
            const float angle = static_cast<float>(i) * 1.04719755f;
            const NavCell* sample = terrainAt(x + std::cos(angle) * margin, z + std::sin(angle) * margin);
            if (!sample || sample->water) return false;
        }

        return true;
    };

    std::vector<size_t> startOverlapObstacles;
    startOverlapObstacles.reserve(4);
    for (size_t i = 0; i < obstacles.size(); ++i) {
        const StaticObstacle& obstacle = obstacles[i];
        const float ox = std::abs(fromX - obstacle.x);
        const float oz = std::abs(fromZ - obstacle.z);
        if (ox < radius + obstacle.halfX && oz < radius + obstacle.halfZ) {
            startOverlapObstacles.push_back(i);
        }
    }

    auto isIgnoredObstacle = [](size_t index, const std::vector<size_t>* ignored) {
        if (!ignored) return false;
        return std::find(ignored->begin(), ignored->end(), index) != ignored->end();
    };

    auto isObstacleClearWithIgnored = [&](float x, float z, const std::vector<size_t>* ignored) {
        for (size_t i = 0; i < obstacles.size(); ++i) {
            if (isIgnoredObstacle(i, ignored)) continue;
            const StaticObstacle& obstacle = obstacles[i];
            const float ox = std::abs(x - obstacle.x);
            const float oz = std::abs(z - obstacle.z);
            if (ox < radius + obstacle.halfX && oz < radius + obstacle.halfZ) {
                return false;
            }
        }
        return true;
    };

    auto isObstacleClear = [&](float x, float z) {
        return isObstacleClearWithIgnored(x, z, nullptr);
    };

    auto isTerrainStepBlockedFast = [&](float stepFromX, float stepFromZ, float stepToX, float stepToZ) {
        const NavCell* from = terrainAt(stepFromX, stepFromZ);
        const NavCell* to = terrainAt(stepToX, stepToZ);
        if (!from || !to || from->water || to->water) return true;
        if (!isTerrainClear(stepToX, stepToZ)) return true;

        return false;
    };

    auto isMoveSegmentClearFast = [&](float stepFromX, float stepFromZ, float stepToX, float stepToZ, const std::vector<size_t>* ignoredObstacles = nullptr) {
        const float segmentDx = stepToX - stepFromX;
        const float segmentDz = stepToZ - stepFromZ;
        const float segmentDist = std::sqrt(segmentDx * segmentDx + segmentDz * segmentDz);
        const int steps = std::max(1, static_cast<int>(std::ceil(segmentDist / 0.75f)));

        float prevX = stepFromX;
        float prevZ = stepFromZ;
        for (int i = 1; i <= steps; ++i) {
            const float t = static_cast<float>(i) / static_cast<float>(steps);
            const float x = stepFromX + segmentDx * t;
            const float z = stepFromZ + segmentDz * t;

            if (isTerrainStepBlockedFast(prevX, prevZ, x, z)) return false;
            if (!isObstacleClearWithIgnored(x, z, ignoredObstacles)) return false;

            prevX = x;
            prevZ = z;
        }

        return true;
    };

    auto findLocalEscapeWaypoint = [&](float& outX, float& outZ) {
        constexpr float kGoldenAngle = 2.39996323f;
        bool found = false;
        float bestScore = std::numeric_limits<float>::max();

        for (int ring = 0; ring < 4; ++ring) {
            const float sampleRadius = 1.2f + static_cast<float>(ring) * 0.9f;
            const int samples = 12 + ring * 6;
            for (int i = 0; i < samples; ++i) {
                const float angle = static_cast<float>(i) * kGoldenAngle;
                const float candidateX = fromX + std::cos(angle) * sampleRadius;
                const float candidateZ = fromZ + std::sin(angle) * sampleRadius;

                if (!isTerrainClear(candidateX, candidateZ)) continue;
                if (!isObstacleClear(candidateX, candidateZ)) continue;

                const std::vector<size_t>* ignored = startOverlapObstacles.empty() ? nullptr : &startOverlapObstacles;
                if (!isMoveSegmentClearFast(fromX, fromZ, candidateX, candidateZ, ignored)) continue;

                const float goalDx = destX - candidateX;
                const float goalDz = destZ - candidateZ;
                const float startDx = candidateX - fromX;
                const float startDz = candidateZ - fromZ;
                const float score = goalDx * goalDx + goalDz * goalDz + 0.15f * (startDx * startDx + startDz * startDz);
                if (!found || score < bestScore) {
                    found = true;
                    bestScore = score;
                    outX = candidateX;
                    outZ = candidateZ;
                }
            }
        }

        return found;
    };

    if (isMoveSegmentClearFast(fromX, fromZ, destX, destZ)) {
        constexpr float kMaxDirectStep = 8.0f;
        const int segments = std::max(1, static_cast<int>(std::ceil(dist / kMaxDirectStep)));
        outPath.reserve(static_cast<size_t>(segments));
        for (int i = 1; i <= segments; ++i) {
            const float t = static_cast<float>(i) / static_cast<float>(segments);
            outPath.push_back({fromX + dx * t, fromZ + dz * t});
        }
        return true;
    }

    int startQ = 0;
    int startR = 0;
    int goalQ = 0;
    int goalR = 0;
    coord_utils::worldToAxialRounded(fromX, fromZ, startQ, startR);
    coord_utils::worldToAxialRounded(destX, destZ, goalQ, goalR);

    const uint64_t startKey = coord_utils::axialKey(startQ, startR);
    uint64_t goalKey = coord_utils::axialKey(goalQ, goalR);
    if (cells.find(startKey) == cells.end()) {
        return false;
    }

    auto isCellWalkable = [&](int q, int r, bool allowEndpoint) {
        auto it = cells.find(coord_utils::axialKey(q, r));
        if (it == cells.end()) return false;
        const NavCell& cell = it->second;
        if (cell.water) return false;
        if (!isTerrainClear(cell.x, cell.z)) return false;
        if (allowEndpoint) return true;
        return isObstacleClear(cell.x, cell.z);
    };

    const int directHexDistance = hexDist(startQ - goalQ, startR - goalR);

    if (!isCellWalkable(goalQ, goalR, false)) {
        int bestQ = goalQ;
        int bestR = goalR;
        int bestDist = std::numeric_limits<int>::max();
        bool foundGoal = false;
        const int searchR = std::max(16, directHexDistance / 2);
        for (int rq = -searchR; rq <= searchR; ++rq) {
            for (int rr = std::max(-searchR, -rq - searchR); rr <= std::min(searchR, -rq + searchR); ++rr) {
                const int q = goalQ + rq;
                const int r = goalR + rr;
                if (!isCellWalkable(q, r, false)) continue;
                const int d = hexDist(q - goalQ, r - goalR);
                if (d < bestDist) {
                    bestDist = d;
                    bestQ = q;
                    bestR = r;
                    foundGoal = true;
                }
            }
        }
        if (!foundGoal) {
            return false;
        }
        goalQ = bestQ;
        goalR = bestR;
        goalKey = coord_utils::axialKey(goalQ, goalR);
    }

    auto canStep = [&](const NavCell& from, const NavCell& to) {
        (void)from;
        return !to.water;
    };

    std::priority_queue<OpenNode, std::vector<OpenNode>, WorseOpenNode> open;
    std::unordered_map<uint64_t, uint64_t> cameFrom;
    std::unordered_map<uint64_t, float> gScore;
    const size_t searchReserve = std::min(cells.size(), static_cast<size_t>(2048));
    cameFrom.reserve(searchReserve);
    gScore.reserve(searchReserve);

    const float startHeuristic = static_cast<float>(hexDist(startQ - goalQ, startR - goalR));
    open.push({startQ, startR, startHeuristic, 0.0f});
    gScore[startKey] = 0.0f;

    bool foundPath = false;
    uint64_t bestKey = startKey;
    int bestHeuristic = directHexDistance;
    int iterations = 0;
    // borne dure indépendante de la taille de carte : évite l'explosion CPU/mémoire
    // sur grandes cartes ou cibles lointaines/inatteignables. Le fallback "cellule
    // atteignable la plus proche" (bestKey) garantit quand même un chemin partiel.
    constexpr int kMaxPathIterations = 6000;
    (void)directHexDistance;
    while (!open.empty() && iterations++ < kMaxPathIterations) {
        const OpenNode current = open.top();
        open.pop();
        const uint64_t currentKey = coord_utils::axialKey(current.q, current.r);

        auto currentScoreIt = gScore.find(currentKey);
        if (currentScoreIt != gScore.end() && current.g > currentScoreIt->second + 0.001f) continue;

        const int currentHeuristic = hexDist(current.q - goalQ, current.r - goalR);
        if (currentHeuristic < bestHeuristic) {
            bestHeuristic = currentHeuristic;
            bestKey = currentKey;
        }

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
            if (!isObstacleClear(nextCell.x, nextCell.z)) continue;

            const bool steppingFromStart = currentKey == startKey;
            const std::vector<size_t>* ignored = (steppingFromStart && !startOverlapObstacles.empty())
                ? &startOverlapObstacles
                : nullptr;
            const float segmentFromX = steppingFromStart ? fromX : currentCell.x;
            const float segmentFromZ = steppingFromStart ? fromZ : currentCell.z;
            if (!isMoveSegmentClearFast(segmentFromX, segmentFromZ, nextCell.x, nextCell.z, ignored)) continue;

            const float stepCost = 1.0f;
            const float tentativeG = current.g + stepCost;
            auto oldScore = gScore.find(nk);
            if (oldScore != gScore.end() && tentativeG >= oldScore->second) continue;

            cameFrom[nk] = currentKey;
            gScore[nk] = tentativeG;
            const float h = static_cast<float>(hexDist(nq - goalQ, nr - goalR));
            open.push({nq, nr, tentativeG + h, tentativeG});
        }
    }

    if (!foundPath) {
        if (bestKey == startKey) {
            float escapeX = fromX;
            float escapeZ = fromZ;
            if (!findLocalEscapeWaypoint(escapeX, escapeZ)) {
                return false;
            }
            outPath.push_back({escapeX, escapeZ});
            return true;
        }
        goalKey = bestKey;
    }

    std::vector<uint64_t> path;
    uint64_t cursor = goalKey;
    path.push_back(cursor);
    while (cursor != startKey) {
        auto it = cameFrom.find(cursor);
        if (it == cameFrom.end()) {
            return false;
        }
        cursor = it->second;
        path.push_back(cursor);
    }
    std::reverse(path.begin(), path.end());

    if (path.size() <= 1) {
        outPath.push_back({destX, destZ});
        return true;
    }

    std::vector<std::pair<float, float>> rawPath;
    rawPath.reserve(path.size());
    for (size_t i = 1; i < path.size(); ++i) {
        auto cellIt = cells.find(path[i]);
        if (cellIt == cells.end()) {
            return false;
        }
        rawPath.push_back({cellIt->second.x, cellIt->second.z});
    }

    float cursorX = fromX;
    float cursorZ = fromZ;
    size_t waypointCursor = 0;
    constexpr size_t kMaxWaypointLookAhead = 16;
    constexpr size_t kMaxNavigationChunkWaypoints = 256;
    while (waypointCursor < rawPath.size() && outPath.size() < kMaxNavigationChunkWaypoints) {
        size_t best = waypointCursor;
        bool foundReachableWaypoint = false;
        const size_t lookAheadEnd = std::min(rawPath.size() - 1, waypointCursor + kMaxWaypointLookAhead);
        for (size_t i = waypointCursor; i <= lookAheadEnd; ++i) {
            if (!isMoveSegmentClearFast(cursorX, cursorZ, rawPath[i].first, rawPath[i].second)) break;
            best = i;
            foundReachableWaypoint = true;
        }

        if (!foundReachableWaypoint) {
            if (!outPath.empty()) break;

            float escapeX = fromX;
            float escapeZ = fromZ;
            if (!findLocalEscapeWaypoint(escapeX, escapeZ)) {
                return false;
            }
            outPath.push_back({escapeX, escapeZ});
            return true;
        }

        const auto& waypoint = rawPath[best];
        outPath.push_back(waypoint);
        cursorX = waypoint.first;
        cursorZ = waypoint.second;
        waypointCursor = best + 1;
    }

    if (!outPath.empty()) {
        const auto& last = outPath.back();
        const float lastDx = destX - last.first;
        const float lastDz = destZ - last.second;
        if (lastDx * lastDx + lastDz * lastDz > 0.45f * 0.45f &&
            isMoveSegmentClearFast(last.first, last.second, destX, destZ)) {
            outPath.push_back({destX, destZ});
        }
    }

    return !outPath.empty();
}

bool findTroopNavigationTarget(const EntityStorage& entities, const std::vector<PacketMapTile>& generatedMapTiles, float fromX, float fromZ, float destX, float destZ, float& outX, float& outZ, float radius) {
    NavigationPath path;
    if (!findTroopNavigationPath(entities, generatedMapTiles, fromX, fromZ, destX, destZ, path, radius) || path.empty()) {
        return false;
    }

    outX = path.front().first;
    outZ = path.front().second;
    return true;
}

PacketTroopUpdate makeTroopUpdatePacket(const Troop* troop) {
    PacketTroopUpdate up{};
    if (!troop) return up;
    up.troopState.id = troop->getId();
    up.troopState.troopType = static_cast<int>(troop->getTroopType());
    up.troopState.campId = troop->getCampId();
    up.troopState.price = troop->getPrice();
    up.troopState.hp = troop->getHp();
    up.troopState.maxHp = troop->getMaxHp();
    up.troopState.damage = troop->getDamage();
    up.troopState.hitSpeed = troop->getHitSpeed();
    up.troopState.buildTime = troop->getBuildTime();
    up.troopState.walkSpeed = troop->getWalkSpeed();
    up.troopState.range = troop->getRange();
    up.troopState.ownerId = troop->getOwnerId();
    return up;
}

void queryNearbyTroops(const EntityStorage& entities, const Troop& self, float radius,
                       bool allowSameOwnerCombat,
                       std::vector<Troop*>& outAllies, std::vector<Troop*>& outEnemies) {
    outAllies.clear();
    outEnemies.clear();
    if (radius <= 0.0f) return;
    const float rSq = radius * radius;

    const int owner = self.getOwnerId();
    const float ax = self.getState().x;
    const float az = self.getState().z;

    for (const auto& pair : entities) {
        Troop* other = dynamic_cast<Troop*>(pair.second.get());
        if (!other || other == &self) continue;
        if (!other->isAlive()) continue;

        const float dx = other->getState().x - ax;
        const float dz = other->getState().z - az;
        const float distSq = dx * dx + dz * dz;
        if (distSq > rSq) continue;

        const int otherOwner = other->getOwnerId();
        if (otherOwner == owner) {
            outAllies.push_back(other);
            if (allowSameOwnerCombat) {
                outEnemies.push_back(other);
            }
        } else {
            outEnemies.push_back(other);
        }
    }
}

} // namespace game::troop_utils
