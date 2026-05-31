#ifndef AI_UTILS_HPP
#define AI_UTILS_HPP

#include <array>
#include <vector>
#include <unordered_map>

class Game;
class Camp;
class Player;
class Troop;
struct EntityState;

namespace ai {

constexpr int kTroopTypeCount = 7;

float distanceSq(const Camp* a, const Camp* b);

int countFriendlyTroopsAtCamp(const Camp* camp, int ownerId);
int countFriendlyTroopsAvailableAtCamp(const struct ThinkContext& ctx, const Camp* camp, int ownerId);

int countTroopsNearCamp(const struct ThinkContext& ctx, const Camp* camp, int ownerId, float radius, bool includeOwner);

std::array<int, kTroopTypeCount> countTroopTypes(const struct ThinkContext& ctx, int playerId);

int sumTroopTypes(const std::array<int, kTroopTypeCount>& counts);

float scoreTarget(const struct ThinkContext& ctx, const Camp* sourceCamp, const Camp* targetCamp, int playerId, int difficulty);

// structure partagée regroupant l'état analysé du joueur IA à un instant donné
struct ThinkContext {
    std::vector<Camp*> ownedCamps;
    std::vector<Camp*> neutralCamps;
    std::vector<Camp*> enemyCamps;

    Camp* weakestOwned = nullptr;
    Camp* strongestOwned = nullptr;
    int weakestTroops = 0;
    int strongestTroops = 0;

    Camp* threatenedCamp = nullptr;
    int highestThreat = 0;

    std::array<int, kTroopTypeCount> ownTypes{};
    int totalOwnedTroops = 0;

    // Caches et pré-filtrage pour optimiser les performances
    std::vector<const Troop*> allActiveTroops;
    mutable std::unordered_map<int, int> friendlyTroopsAvailableAtCamp;
    mutable std::unordered_map<int, int> troopsNearCampFriendly;
    mutable std::unordered_map<int, int> troopsNearCampEnemy;
};

// remplit un ThinkContext à partir de l'état du jeu ; retourne false si le joueur
// n'a plus de camps (inutile de réfléchir)
Camp* chooseRecruitCamp(const ThinkContext& ctx, int playerId);

bool buildThinkContext(Game& game, int playerId, ThinkContext& ctx);

// choisit le type de troupe à recruter selon une composition cible par difficulté.
// Recrute le type le plus sous-représenté (vs sa cible) parmi ceux qu'on peut se
// payer → garantit la variété (tanks, support, healers, anti-armor, mortier...)
// au lieu de spammer viking/archer. difficulty : 0=Drengr, 1=Hersir, 2=Jarl.
int chooseCompositionTroop(const Game& game, const Player& player, const ThinkContext& ctx, int difficulty);

} // namespace ai

#endif
