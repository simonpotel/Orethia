#include "ai/Utils.hpp"

#include "game/core/Game.hpp"
#include "game/camps/Camp.hpp"
#include "game/entities/Troop.hpp"

#include <algorithm>
#include <cmath>
#include <cstdio>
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

int countFriendlyTroopsAvailableAtCamp(const Game& game, const Camp* camp, int ownerId) {
    if (!camp || ownerId <= 0) return 0;

    int count = countFriendlyTroopsAtCamp(camp, ownerId);
    constexpr float radius = 22.0f;
    constexpr float radiusSq = radius * radius;

    for (const auto& pair : game.getEntities()) {
        const Troop* troop = dynamic_cast<const Troop*>(pair.second.get());
        if (!troop || !troop->isAlive()) continue;
        if (troop->getOwnerId() != ownerId) continue;
        if (troop->getCampId() != -1) continue;
        if (troop->getPendingDestinationCamp() != -1) continue;

        const EntityState state = troop->getState();
        const float dx = state.x - camp->getX();
        const float dz = state.z - camp->getZ();
        if (dx * dx + dz * dz > radiusSq) continue;
        count++;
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

const char* troopTypeLabel(int troopType, int count) {
    switch (static_cast<TroopType>(troopType)) {
        case TroopType::VIKING: return count == 1 ? "viking" : "vikings";
        case TroopType::SUPPORT: return "support troops";
        case TroopType::HEALER: return count == 1 ? "healer" : "healers";
        case TroopType::ARCHER: return count == 1 ? "archer" : "archers";
        case TroopType::TANK: return count == 1 ? "tank" : "tanks";
        case TroopType::ANTI_ARMOR: return "anti-armor troops";
        case TroopType::MORTER: return count == 1 ? "mortar" : "mortars";
    }
    return count == 1 ? "troop" : "troops";
}

void announceTroopOrder(Game& game, int playerId, const Camp* sourceCamp, const Camp* targetCamp, int sendCount) {
    if (!sourceCamp || !targetCamp || sendCount <= 0) return;

    const Player* player = game.getPlayerById(playerId);
    if (!player || !player->isAI()) return;

    std::array<int, kTroopTypeCount> typeCounts{};
    int counted = 0;
    for (TroopGroup* group : sourceCamp->getGroups()) {
        if (!group) continue;
        for (Troop* troop : group->troops) {
            if (!troop || !troop->isAlive()) continue;
            if (troop->getOwnerId() != playerId) continue;
            const int troopType = static_cast<int>(troop->getTroopType());
            if (troopType >= 0 && troopType < kTroopTypeCount) typeCounts[static_cast<std::size_t>(troopType)]++;
            counted++;
            if (counted >= sendCount) break;
        }
        if (counted >= sendCount) break;
    }

    int bestType = -1;
    int bestCount = 0;
    for (int i = 0; i < kTroopTypeCount; ++i) {
        if (typeCounts[static_cast<std::size_t>(i)] > bestCount) {
            bestCount = typeCounts[static_cast<std::size_t>(i)];
            bestType = i;
        }
    }

    char message[256];
    if (bestType >= 0 && bestCount >= std::max(1, sendCount / 2)) {
        snprintf(message, sizeof(message), "I'm sending %d %s from camp #%d to camp #%d.",
                 sendCount, troopTypeLabel(bestType, sendCount), sourceCamp->getCampId(), targetCamp->getCampId());
    } else {
        snprintf(message, sizeof(message), "I'm sending %d troops from camp #%d to camp #%d.",
                 sendCount, sourceCamp->getCampId(), targetCamp->getCampId());
    }

    game.sendChatMessage(player->getPseudo().c_str(), message);
}

int chooseCompositionTroop(const Game& game, const Player& player, const ThinkContext& ctx, int difficulty) {
    // poids de composition cible par difficulté (ordre = enum TroopType).
    // Plus la difficulté est haute, plus l'IA diversifie vers les spécialistes ;
    // Drengr (facile) reste sur une armée simple viking/archer.
    //                         VIKING ARCHER SUPPORT HEALER  TANK   ANTI  MORTER
    static const float kWeights[3][kTroopTypeCount] = {
        { 0.48f, 0.34f, 0.08f, 0.06f, 0.04f, 0.00f, 0.00f }, // Drengr
        { 0.30f, 0.24f, 0.12f, 0.08f, 0.12f, 0.08f, 0.06f }, // Hersir
        { 0.24f, 0.20f, 0.12f, 0.10f, 0.14f, 0.10f, 0.10f }, // Jarl
    };
    const int d = std::max(0, std::min(difficulty, 2));
    const float* weights = kWeights[d];

    const int total = std::max(0, ctx.totalOwnedTroops);
    int bestType = -1;
    float bestDeficit = -std::numeric_limits<float>::max();
    for (int t = 0; t < kTroopTypeCount; ++t) {
        if (weights[t] <= 0.0f) continue;                          // type non utilisé à cette difficulté
        if (player.getGold() < game.getTroopPrice(t)) continue;    // pas les moyens
        const float target = weights[t] * static_cast<float>(total + 1);
        const float deficit = target - static_cast<float>(ctx.ownTypes[static_cast<std::size_t>(t)]);
        if (deficit > bestDeficit) {
            bestDeficit = deficit;
            bestType = t;
        }
    }

    return bestType; // type le plus sous-représenté qu'on peut payer (-1 si rien d'abordable)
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
        [&game, playerId](Camp* lhs, Camp* rhs) {
            return countFriendlyTroopsAvailableAtCamp(game, lhs, playerId) < countFriendlyTroopsAvailableAtCamp(game, rhs, playerId);
        }
    );

    auto strongestIt = std::max_element(
        ctx.ownedCamps.begin(),
        ctx.ownedCamps.end(),
        [&game, playerId](Camp* lhs, Camp* rhs) {
            return countFriendlyTroopsAvailableAtCamp(game, lhs, playerId) < countFriendlyTroopsAvailableAtCamp(game, rhs, playerId);
        }
    );

    if (weakestIt == ctx.ownedCamps.end() || strongestIt == ctx.ownedCamps.end()) return false;

    ctx.weakestOwned = *weakestIt;
    ctx.strongestOwned = *strongestIt;
    ctx.weakestTroops = countFriendlyTroopsAvailableAtCamp(game, ctx.weakestOwned, playerId);
    ctx.strongestTroops = countFriendlyTroopsAvailableAtCamp(game, ctx.strongestOwned, playerId);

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
