#include "ai/difficulties/Jarl.hpp"
#include "ai/Utils.hpp"

#include "game/core/Game.hpp"
#include "game/entities/Troop.hpp"

#include <algorithm>
#include <limits>
#include <set>

namespace ai {

float Jarl::thinkCooldown(int playerId) const {
    // difficile : le plus rapide (~1.3-1.6s), mais ralenti vs avant pour adoucir.
    return 1.3f + 0.15f * static_cast<float>(playerId % 3);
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

    // composition par ratio cible (Jarl = armée la plus diversifiée, mortier inclus).
    const int recruitType = chooseCompositionTroop(game, *player, ctx, 2);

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
            const int campTroops = countFriendlyTroopsAvailableAtCamp(game, camp, playerId);
            if (campTroops > reinforceSourceTroops) {
                reinforceSourceTroops = campTroops;
                reinforceSource = camp;
            }
        }

        const int threatenedTroops = countFriendlyTroopsAvailableAtCamp(game, ctx.threatenedCamp, playerId);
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
            const int sent = game.handleCampSendTroopsForPlayer(playerId, &sendPacket);
            if (sent > 0) {
                announceTroopOrder(game, playerId, reinforceSource, ctx.threatenedCamp, sent);
            }
        }
    }

    std::set<int> targetedCamps;
    int launchedAttacks = 0;
    const int maxAttacks = std::max(1, std::min(4, static_cast<int>(ctx.ownedCamps.size())));

    auto chooseTarget = [&](Camp* sourceCamp) -> Camp* {
        Camp* targetCamp = nullptr;
        float bestScore = -std::numeric_limits<float>::max();

        auto consider = [&](Camp* candidateTarget) {
            if (!candidateTarget || candidateTarget == sourceCamp) return;
            float score = scoreTarget(game, sourceCamp, candidateTarget, playerId, static_cast<int>(AIDifficulty::JARL));
            if (targetedCamps.count(candidateTarget->getCampId()) == 0) score += 16.0f;
            if (candidateTarget->getOwnerId() != 0) score += 22.0f;
            if (score > bestScore) {
                bestScore = score;
                targetCamp = candidateTarget;
            }
        };

        for (Camp* candidateTarget : ctx.enemyCamps) consider(candidateTarget);
        for (Camp* candidateTarget : ctx.neutralCamps) consider(candidateTarget);
        return targetCamp;
    };

    std::vector<Camp*> sources = ctx.ownedCamps;
    std::sort(sources.begin(), sources.end(), [&game, playerId](Camp* lhs, Camp* rhs) {
        return countFriendlyTroopsAvailableAtCamp(game, lhs, playerId) > countFriendlyTroopsAvailableAtCamp(game, rhs, playerId);
    });

    for (Camp* sourceCamp : sources) {
        if (launchedAttacks >= maxAttacks) break;
        if (!sourceCamp) continue;

        const int sourceTroops = countFriendlyTroopsAvailableAtCamp(game, sourceCamp, playerId);
        const int reserve = sourceTroops >= 8 ? 1 : 0;
        const int movableTroops = std::max(0, sourceTroops - reserve);
        if (movableTroops < 2) continue;

        Camp* targetCamp = chooseTarget(sourceCamp);
        if (!targetCamp) continue;

        const int defenders = countTroopsNearCamp(game, targetCamp, playerId, 18.0f, false);
        const int requiredTroops = targetCamp->getOwnerId() == 0
            ? std::max(2, defenders)
            : std::max(3, defenders + 1);
        if (movableTroops < std::max(2, requiredTroops - 1)) continue;

        const int sendCount = std::min(movableTroops, std::max(requiredTroops, (sourceTroops * 4) / 5));

        PacketCampSendTroops sendPacket{};
        sendPacket.fromCampId = sourceCamp->getCampId();
        sendPacket.toCampId = targetCamp->getCampId();
        sendPacket.mode = sendCount < sourceTroops ? 1 : 0;
        sendPacket.count = sendCount;
        const int sent = game.handleCampSendTroopsForPlayer(playerId, &sendPacket);
        if (sent > 0) {
            announceTroopOrder(game, playerId, sourceCamp, targetCamp, sent);
            targetedCamps.insert(targetCamp->getCampId());
            launchedAttacks++;
        }
    }
}

} // namespace ai
