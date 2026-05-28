#include "ai/Utils.hpp"

#include "game/core/Game.hpp"
#include "game/camps/Camp.hpp"
#include "game/entities/Troop.hpp"

#include <algorithm>
#include <cmath>
#include <limits>

namespace ai {

float distanceSq(const Camp* a, const Camp* b) {
    if (!a || !b) return std::numeric_limits<float>::max();
    const float dx = a->getX() - b->getX();
    const float dz = a->getZ() - b->getZ();
    return dx * dx + dz * dz;
}

int countFriendlyTroopsAtCamp(const Camp* camp, int ownerId) {
    if (!camp || ownerId <= 0) return 0;

    int count = 0;
    for (TroopGroup* group : camp->getGroups()) {
        if (!group) continue;
        for (Troop* troop : group->troops) {
            if (!troop || !troop->isAlive()) continue;
            if (troop->getOwnerId() != ownerId) continue;
            count++;
        }
    }

    return count;
}

int countTroopsNearCamp(const Game& game, const Camp* camp, int ownerId, float radius, bool includeOwner) {
    if (!camp) return 0;

    const float radiusSq = radius * radius;
    int count = 0;
    for (const auto& pair : game.getEntities()) {
        const Troop* troop = dynamic_cast<const Troop*>(pair.second.get());
        if (!troop || !troop->isAlive()) continue;

        const int troopOwner = troop->getOwnerId();
        if (troopOwner <= 0) continue;
        if (includeOwner) {
            if (troopOwner != ownerId) continue;
        } else {
            if (troopOwner == ownerId) continue;
        }

        const EntityState state = troop->getState();
        const float dx = state.x - camp->getX();
        const float dz = state.z - camp->getZ();
        if (dx * dx + dz * dz > radiusSq) continue;
        count++;
    }

    return count;
}

std::array<int, kTroopTypeCount> countTroopTypes(const Game& game, int playerId) {
    std::array<int, kTroopTypeCount> counts{};
    for (const auto& pair : game.getEntities()) {
        const Troop* troop = dynamic_cast<const Troop*>(pair.second.get());
        if (!troop || !troop->isAlive()) continue;
        if (troop->getOwnerId() != playerId) continue;

        const int troopType = static_cast<int>(troop->getTroopType());
        if (troopType < 0 || troopType >= kTroopTypeCount) continue;
        counts[troopType]++;
    }
    return counts;
}

std::array<int, kTroopTypeCount> countEnemyTroopTypesNearCamp(const Game& game, const Camp* camp, int playerId, float radius) {
    std::array<int, kTroopTypeCount> counts{};
    if (!camp) return counts;

    const float radiusSq = radius * radius;
    for (const auto& pair : game.getEntities()) {
        const Troop* troop = dynamic_cast<const Troop*>(pair.second.get());
        if (!troop || !troop->isAlive()) continue;
        if (troop->getOwnerId() <= 0 || troop->getOwnerId() == playerId) continue;

        const EntityState state = troop->getState();
        const float dx = state.x - camp->getX();
        const float dz = state.z - camp->getZ();
        if (dx * dx + dz * dz > radiusSq) continue;

        const int troopType = static_cast<int>(troop->getTroopType());
        if (troopType < 0 || troopType >= kTroopTypeCount) continue;
        counts[troopType]++;
    }

    return counts;
}

int sumTroopTypes(const std::array<int, kTroopTypeCount>& counts) {
    int total = 0;
    for (int value : counts) total += value;
    return total;
}

int chooseAffordableTroop(const Game& game, const Player& player, int preferredType, const std::array<int, kTroopTypeCount>& fallbackOrder) {
    if (preferredType >= 0 && preferredType < kTroopTypeCount && player.getGold() >= game.getTroopPrice(preferredType)) {
        return preferredType;
    }

    for (int troopType : fallbackOrder) {
        if (troopType < 0 || troopType >= kTroopTypeCount) continue;
        if (player.getGold() >= game.getTroopPrice(troopType)) return troopType;
    }

    return -1;
}

Camp* chooseRecruitCamp(const ThinkContext& ctx, int playerId) {
    Camp* best = nullptr;
    int bestTroops = std::numeric_limits<int>::max();

    auto consider = [&](Camp* camp) {
        if (!camp || camp->getOwnerId() != playerId) return;
        if (camp->getKind() != Camp::Kind::Basic) return;
        // skip les camps en cooldown: l'IA brûlerait son or pour rien
        if (camp->getRecruitmentCooldownRemaining() > 0.0f) return;
        const int troops = countFriendlyTroopsAtCamp(camp, playerId);
        if (!best || troops < bestTroops) {
            best = camp;
            bestTroops = troops;
        }
    };

    consider(ctx.threatenedCamp);
    for (Camp* camp : ctx.ownedCamps) {
        consider(camp);
    }

    return best;
}

float scoreTarget(const Game& game, const Camp* sourceCamp, const Camp* targetCamp, int playerId, int difficulty) {
    if (!sourceCamp || !targetCamp || sourceCamp == targetCamp) return -std::numeric_limits<float>::max();

    const int defenders = countTroopsNearCamp(game, targetCamp, playerId, 18.0f, false);
    const float d2 = distanceSq(sourceCamp, targetCamp);
    float score = 0.0f;

    if (targetCamp->getOwnerId() == 0) score += difficulty == 0 ? 140.0f : 110.0f;
    else score += difficulty == 2 ? 130.0f : 95.0f;

    score -= defenders * (difficulty == 0 ? 26.0f : difficulty == 1 ? 20.0f : 16.0f);
    score -= d2 * (difficulty == 0 ? 0.022f : difficulty == 1 ? 0.016f : 0.012f);

    if (difficulty >= 1 && targetCamp->getOwnerId() != 0) score += 18.0f;
    if (difficulty == 2 && targetCamp->getOwnerId() != 0 && targetCamp->getKind() == Camp::Kind::Port) score += 12.0f;
    if (difficulty == 2 && targetCamp->getOwnerId() == 0) score += 10.0f;

    return score;
}

bool buildThinkContext(Game& game, int playerId, ThinkContext& ctx) {
    ctx.ownedCamps.reserve(game.camps.size());
    ctx.neutralCamps.reserve(game.camps.size());
    ctx.enemyCamps.reserve(game.camps.size());

    for (const auto& campPtr : game.camps) {
        Camp* camp = campPtr.get();
        if (!camp) continue;

        if (camp->getOwnerId() == playerId) {
            ctx.ownedCamps.push_back(camp);
        } else if (camp->getOwnerId() == 0) {
            ctx.neutralCamps.push_back(camp);
        } else {
            ctx.enemyCamps.push_back(camp);
        }
    }

    if (ctx.ownedCamps.empty()) return false;

    ctx.ownTypes = countTroopTypes(game, playerId);
    ctx.totalOwnedTroops = sumTroopTypes(ctx.ownTypes);

    auto weakestIt = std::min_element(
        ctx.ownedCamps.begin(),
        ctx.ownedCamps.end(),
        [playerId](Camp* lhs, Camp* rhs) {
            return countFriendlyTroopsAtCamp(lhs, playerId) < countFriendlyTroopsAtCamp(rhs, playerId);
        }
    );

    auto strongestIt = std::max_element(
        ctx.ownedCamps.begin(),
        ctx.ownedCamps.end(),
        [playerId](Camp* lhs, Camp* rhs) {
            return countFriendlyTroopsAtCamp(lhs, playerId) < countFriendlyTroopsAtCamp(rhs, playerId);
        }
    );

    if (weakestIt == ctx.ownedCamps.end() || strongestIt == ctx.ownedCamps.end()) return false;

    ctx.weakestOwned = *weakestIt;
    ctx.strongestOwned = *strongestIt;
    ctx.weakestTroops = countFriendlyTroopsAtCamp(ctx.weakestOwned, playerId);
    ctx.strongestTroops = countFriendlyTroopsAtCamp(ctx.strongestOwned, playerId);

    ctx.threatenedCamp = nullptr;
    ctx.highestThreat = 0;
    for (Camp* camp : ctx.ownedCamps) {
        const int friendlyNear = countTroopsNearCamp(game, camp, playerId, 18.0f, true);
        const int enemyNear = countTroopsNearCamp(game, camp, playerId, 18.0f, false);
        if (enemyNear <= friendlyNear) continue;

        const int threat = enemyNear - friendlyNear;
        if (threat > ctx.highestThreat) {
            ctx.highestThreat = threat;
            ctx.threatenedCamp = camp;
        }
    }

    return true;
}

} // namespace ai
