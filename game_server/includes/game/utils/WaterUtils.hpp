#ifndef GAME_UTILS_WATER_UTILS_HPP
#define GAME_UTILS_WATER_UTILS_HPP

#include "net/Message.hpp"
#include "game/core/terrain/Types.hpp"
#include "game/entities/Entity.hpp"

#include <map>
#include <memory>
#include <utility>
#include <vector>

namespace game::water {

using EntityStorage = std::map<int, std::unique_ptr<Entity>>;

// vrai si la tuile est de type eau (mer ou rivière)
bool isWaterTile(const PacketMapTile& tile);

// trouve la tuile d'eau la plus proche d'une position monde
bool nearestWaterCell(const std::vector<PacketMapTile>& tiles, float x, float z, AxialCell& out);

// calcule un chemin BFS reliant deux positions sur les tuiles d'eau (sous-échantillonné)
std::vector<std::pair<float, float>> findWaterRoute(
    const std::vector<PacketMapTile>& tiles,
    float startX, float startZ,
    float endX, float endZ);

// vrai si la position monde tombe sur une tuile d'eau (ou hors map)
bool isPositionWater(const std::vector<PacketMapTile>& tiles, const EntityStorage& entities, float x, float z);

// si la position est dans l'eau, la déplace vers la terre la plus proche
void snapPositionToLand(const std::vector<PacketMapTile>& tiles, const EntityStorage& entities, float& x, float& z);

// renvoie le centre de la tuile d'eau la plus proche
bool findNearestWaterPosition(const std::vector<PacketMapTile>& tiles, float x, float z, float& outX, float& outZ);

}

#endif
