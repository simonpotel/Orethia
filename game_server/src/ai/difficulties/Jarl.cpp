#include "ai/difficulties/Jarl.hpp"
#include "ai/Utils.hpp"

#include "game/core/Game.hpp"
#include "game/entities/Troop.hpp"

#include <algorithm>
#include <limits>

namespace ai {

float Jarl::thinkCooldown(int playerId) const {
    return 0.85f + 0.1f * static_cast<float>(playerId % 3);
}

void Jarl::think(Game& game, int playerId) const {
    Player* player = game.players.getPlayer(playerId);
    if (!player) return;

    // build think context to fetch own and opponent camp states
    ThinkContext ctx;
    if (!buildThinkContext(game, playerId, ctx)) return;

    // determine if we should recruit more troops
    const int recruitThreshold = 5;
    const int fieldThreshold = 8;
    const bool shouldRecruit = ctx.threatenedCamp
        || ctx.weakestTroops < recruitThreshold
        || ctx.totalOwnedTroops < fieldThreshold;

    Camp* focusCamp = ctx.threatenedCamp
        ? ctx.threatenedCamp
        : (!ctx.neutralCamps.empty() ? ctx.neutralCamps.front()
            : (!ctx.enemyCamps.empty() ? ctx.enemyCamps.front() : ctx.weakestOwned));

    const bool underThreat = ctx.threatenedCamp != nullptr;
    const std::array<int, kTroopTypeCount> enemyTypes = countEnemyTroopTypesNearCamp(game, focusCamp, playerId, 24.0f);
    const int enemyFrontline = enemyTypes[static_cast<std::size_t>(TroopType::VIKING)] + enemyTypes[static_cast<std::size_t>(TroopType::TANK)];
    const int enemyBackline = enemyTypes[static_cast<std::size_t>(TroopType::ARCHER)] + enemyTypes[static_cast<std::size_t>(TroopType::SUPPORT)] + enemyTypes[static_cast<std::size_t>(TroopType::HEALER)];

    int preferredType = static_cast<int>(TroopType::VIKING);
    const auto healerIdx = static_cast<std::size_t>(TroopType::HEALER);
    const auto tankIdx = static_cast<std::size_t>(TroopType::TANK);
    const auto antiArmorIdx = static_cast<std::size_t>(TroopType::ANTI_ARMOR);
    const auto supportIdx = static_cast<std::size_t>(TroopType::SUPPORT);
    const auto archerIdx = static_cast<std::size_t>(TroopType::ARCHER);
    const auto morterIdx = static_cast<std::size_t>(TroopType::MORTER);
    const auto vikingIdx = static_cast<std::size_t>(TroopType::VIKING);

    // recruit depending on smart counters and specialized classes like mortar
    if (enemyTypes[tankIdx] > 0 && ctx.ownTypes[antiArmorIdx] < enemyTypes[tankIdx]) {
        preferredType = static_cast<int>(TroopType::ANTI_ARMOR);
    } else if (enemyBackline >= 3 && ctx.totalOwnedTroops >= 8 && ctx.ownTypes[morterIdx] < 1) {
        preferredType = static_cast<int>(TroopType::MORTER);
    } else if (underThreat && ctx.totalOwnedTroops >= 6 && ctx.ownTypes[healerIdx] < std::max(1, ctx.totalOwnedTroops / 8)) {
        preferredType = static_cast<int>(TroopType::HEALER);
    } else if (ctx.ownTypes[supportIdx] < std::max(1, ctx.totalOwnedTroops / 7) && ctx.totalOwnedTroops >= 5) {
        preferredType = static_cast<int>(TroopType::SUPPORT);
    } else if (enemyFrontline >= 4 && ctx.ownTypes[tankIdx] < std::max(1, ctx.totalOwnedTroops / 6)) {
        preferredType = static_cast<int>(TroopType::TANK);
    } else if (ctx.ownTypes[archerIdx] < std::max(1, ctx.totalOwnedTroops / 3)) {
        preferredType = static_cast<int>(TroopType::ARCHER);
    } else if (focusCamp && focusCamp->getOwnerId() == 0 && ctx.ownTypes[vikingIdx] <= ctx.ownTypes[archerIdx]) {
        preferredType = static_cast<int>(TroopType::VIKING);
    } else {
        preferredType = static_cast<int>(TroopType::ARCHER);
    }

    const int recruitType = chooseAffordableTroop(game, *player, preferredType, {
        static_cast<int>(TroopType::ARCHER),
        static_cast<int>(TroopType::VIKING),
        static_cast<int>(TroopType::SUPPORT),
        static_cast<int>(TroopType::HEALER),
        static_cast<int>(TroopType::TANK),
        static_cast<int>(TroopType::ANTI_ARMOR),
        static_cast<int>(TroopType::MORTER)
    });

    // try to recruit if needed (n'empêche pas de continuer à attaquer ce tick:
    // sinon l'IA stalle quand tous les camps sont en cooldown)
    if (shouldRecruit && recruitType >= 0) {
        Camp* recruitCamp = chooseRecruitCamp(ctx, playerId);
        if (recruitCamp) {
            PacketCampInteract recruitPacket{};
            recruitPacket.campId = recruitCamp->getCampId();
            recruitPacket.actionType = 1;
            recruitPacket.troopType = recruitType;
            game.handleCampInteractForPlayer(playerId, &recruitPacket);
        }
    }

    // reinforce a camp under attack
    if (ctx.threatenedCamp) {
        Camp* reinforceSource = nullptr;
        int reinforceSourceTroops = 0;
        for (Camp* camp : ctx.ownedCamps) {
            if (!camp || camp == ctx.threatenedCamp) continue;
            const int campTroops = countFriendlyTroopsAtCamp(camp, playerId);
            if (campTroops > reinforceSourceTroops) {
                reinforceSourceTroops = campTroops;
                reinforceSource = camp;
            }
        }

        const int threatenedTroops = countFriendlyTroopsAtCamp(ctx.threatenedCamp, playerId);
        const int enemyNearThreat = countTroopsNearCamp(game, ctx.threatenedCamp, playerId, 18.0f, false);
        const int reserve = 2;
        const int movable = reinforceSource ? std::max(0, reinforceSourceTroops - reserve) : 0;
        const int needed = std::max(2, enemyNearThreat - threatenedTroops + 1);

        if (reinforceSource && movable >= needed) {
            PacketCampSendTroops sendPacket{};
            sendPacket.fromCampId = reinforceSource->getCampId();
            sendPacket.toCampId = ctx.threatenedCamp->getCampId();
            sendPacket.mode = needed < reinforceSourceTroops ? 1 : 0;
            sendPacket.count = std::min(movable, needed + 1);
            game.handleCampSendTroopsForPlayer(playerId, &sendPacket);
            return;
        }
    }

    // attack target based on aggressive target scoring system
    Camp* sourceCamp = ctx.strongestOwned;
    Camp* targetCamp = nullptr;

    {
        float bestScore = -std::numeric_limits<float>::max();
        Camp* bestSource = nullptr;
        for (Camp* candidateSource : ctx.ownedCamps) {
            const int srcTroops = countFriendlyTroopsAtCamp(candidateSource, playerId);
            const int reserve = 3;
            if (srcTroops <= reserve + 1) continue;

            for (Camp* candidateTarget : ctx.neutralCamps) {
                const float score = scoreTarget(game, candidateSource, candidateTarget, playerId, static_cast<int>(AIDifficulty::JARL));
                if (score > bestScore) {
                    bestScore = score;
                    bestSource = candidateSource;
                    targetCamp = candidateTarget;
                }
            }
            for (Camp* candidateTarget : ctx.enemyCamps) {
                const float score = scoreTarget(game, candidateSource, candidateTarget, playerId, static_cast<int>(AIDifficulty::JARL));
                if (score > bestScore) {
                    bestScore = score;
                    bestSource = candidateSource;
                    targetCamp = candidateTarget;
                }
            }
        }

        if (bestSource) sourceCamp = bestSource;
    }

    if (!sourceCamp || !targetCamp) return;

    const int sourceTroops = countFriendlyTroopsAtCamp(sourceCamp, playerId);
    const int reserve = 3;
    const int movableTroops = std::max(0, sourceTroops - reserve);
    if (movableTroops < 2) return;

    const int defenders = countTroopsNearCamp(game, targetCamp, playerId, 18.0f, false);
    const int requiredTroops = targetCamp->getOwnerId() == 0
        ? std::max(2, defenders + 1)
        : std::max(3, defenders + 1);

    const int sendCount = std::min(movableTroops, std::max(requiredTroops, (sourceTroops * 2) / 3));

    PacketCampSendTroops sendPacket{};
    sendPacket.fromCampId = sourceCamp->getCampId();
    sendPacket.toCampId = targetCamp->getCampId();
    sendPacket.mode = sendCount < sourceTroops ? 1 : 0;
    sendPacket.count = sendCount;
    game.handleCampSendTroopsForPlayer(playerId, &sendPacket);
}

} // namespace ai
