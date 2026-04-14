#ifndef GAME_WORLD_BIOME_DECORATOR_HPP
#define GAME_WORLD_BIOME_DECORATOR_HPP

#include <utility>
#include <vector>
#include "net/Message.hpp"

class Game;

namespace game::world {

// pipeline de décoration : parsème la map d'entités statiques (végétation, rochers, props)
// en fonction du biome de chaque tuile. Reproduit la logique data-driven de Camp mais
// opère sur l'intégralité des tuiles plutôt que sur quelques points stratégiques.
class BiomeDecorator {
public:
    // place les entités décoratives sur toutes les tuiles éligibles.
    // - tiles              : géométrie de la map déjà générée par terrain::TerrainGenerator
    // - mapRadius          : rayon du disque hexagonal
    // - mapSeed            : graine utilisée pour la génération (détermine aussi le placement décor)
    // - campExclusions     : centres axiaux des camps à exclure (évite le spawn dans leurs zones)
    // - campExclusionRadius: rayon hexagonal d'exclusion autour de chaque camp
    static void decorate(Game& game,
                         const std::vector<PacketMapTile>& tiles,
                         int mapRadius,
                         int mapSeed,
                         const std::vector<std::pair<int, int>>& campExclusions,
                         int campExclusionRadius);
};

} // namespace game::world

#endif
