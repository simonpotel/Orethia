#ifndef GAME_UTILS_TROOP_GAME_UTILS_HPP
#define GAME_UTILS_TROOP_GAME_UTILS_HPP

#include "game/entities/Entity.hpp"
#include "net/Message.hpp"

#include <cstdint>
#include <map>
#include <memory>
#include <queue>
#include <utility>
#include <unordered_map>
#include <vector>

class Game;
class Troop;

namespace game::troop_utils {

using EntityStorage = std::map<int, std::unique_ptr<Entity>>;
using NavigationPath = std::vector<std::pair<float, float>>;

struct TerrainInfo {
    bool found = false;
    bool water = true;
    bool sloped = false;
    int level = 0;
};

struct NavCell {
    int q = 0;
    int r = 0;
    int level = 0;
    bool water = true;
    bool slope = false;
    float x = 0.0f;
    float z = 0.0f;
};

struct OpenNode {
    int q = 0;
    int r = 0;
    float f = 0.0f;
    float g = 0.0f;
};

struct WorseOpenNode {
    bool operator()(const OpenNode& a, const OpenNode& b) const {
        return a.f > b.f;
    }
};

void resolveTroopStaticCollisions(Troop* troop, const EntityStorage& entities);
bool isTroopSpawnPositionClear(const Game& game, const EntityStorage& entities, float x, float z, float radius);
bool isTroopTerrainStepBlocked(const EntityStorage& entities, const std::vector<PacketMapTile>& generatedMapTiles, float fromX, float fromZ, float toX, float toZ);
bool isTroopMoveSegmentClear(const Game& game, const EntityStorage& entities, const std::vector<PacketMapTile>& generatedMapTiles, float fromX, float fromZ, float toX, float toZ, float radius);
bool findTroopNavigationPath(const EntityStorage& entities, const std::vector<PacketMapTile>& generatedMapTiles, float fromX, float fromZ, float destX, float destZ, NavigationPath& outPath, float radius);
bool findTroopNavigationTarget(const EntityStorage& entities, const std::vector<PacketMapTile>& generatedMapTiles, float fromX, float fromZ, float destX, float destZ, float& outX, float& outZ, float radius);

// construit un PacketTroopUpdate à partir de l'état courant d'une troupe
PacketTroopUpdate makeTroopUpdatePacket(const Troop* troop);

// remplit allies/enemies avec les troupes proches de self ; allowSameOwnerCombat
// permet de viser ses propres troupes (mode debug/duel)
void queryNearbyTroops(const EntityStorage& entities, const Troop& self, float radius,
                       bool allowSameOwnerCombat,
                       std::vector<Troop*>& outAllies, std::vector<Troop*>& outEnemies);

}
#endif
