#ifndef GAME_CORE_REGIONS_HPP
#define GAME_CORE_REGIONS_HPP

#include "game/camps/Region.hpp"

class Game;

namespace game::regions {

// retourne l'id du joueur qui possède tous les camps de la region (>0),
// 0 si la region est mixte ou si au moins un camp est neutre/manquant
int sharedOwner(const Region& region, const Game& game);

}

#endif
