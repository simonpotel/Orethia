#include "ai/difficulties/Hersir.hpp"
#include "ai/Utils.hpp"

#include "game/core/Game.hpp"
#include "game/entities/Troop.hpp"

#include <algorithm>
#include <limits>
#include <set>

namespace ai {

float Hersir::thinkCooldown(int playerId) const {
    // intermédiaire : ~2.2-2.6s (nettement plus lent que Jarl, plus rapide que Drengr).
    return 2.2f + 0.2f * static_cast<float>(playerId % 3);
}

void Hersir::think(Game& game, int playerId) const {
    Player* player = game.players.getPlayer(playerId);
    if (!player) return;

    // build think context to fetch own and opponent camp states
    ThinkContext ctx;
    if (!buildThinkContext(game, playerId, ctx)) return;

    // determine if we should recruit more troops
    const int recruitThreshold = 4;
    const int fieldThreshold = 6;
    const bool shouldRecruit = ctx.threatenedCamp
        || ctx.weakestTroops < recruitThreshold
        || ctx.totalOwnedTroops < fieldThreshold;

    // composition par ratio cible (Hersir = armée variée avec tanks/support/anti-armor).
    const int recruitType = chooseCompositionTroop(game, *player, ctx, 1);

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
            sendPacket.count = std::min(movable, needed);
            const int sent = game.handleCampSendTroopsForPlayer(playerId, &sendPacket);
            if (sent > 0) {
                announceTroopOrder(game, playerId, reinforceSource, ctx.threatenedCamp, sent);
            }
            return;
        }
    }

    std::set<int> targetedCamps;
    int launchedAttacks = 0;
    const int maxAttacks = std::max(1, std::min(2, static_cast<int>(ctx.ownedCamps.size())));

    std::vector<Camp*> sources = ctx.ownedCamps;
    std::sort(sources.begin(), sources.end(), [&game, playerId](Camp* lhs, Camp* rhs) {
        return countFriendlyTroopsAvailableAtCamp(game, lhs, playerId) > countFriendlyTroopsAvailableAtCamp(game, rhs, playerId);
    });

    for (Camp* sourceCamp : sources) {
        if (launchedAttacks >= maxAttacks) break;
        const int sourceTroops = countFriendlyTroopsAvailableAtCamp(game, sourceCamp, playerId);
        const int reserve = sourceTroops >= 7 ? 1 : 2;
        const int movableTroops = std::max(0, sourceTroops - reserve);
        if (movableTroops < 2) continue;

        Camp* targetCamp = nullptr;
        float bestScore = -std::numeric_limits<float>::max();

        auto consider = [&](Camp* candidateTarget) {
            if (!candidateTarget || candidateTarget == sourceCamp) return;
            float score = scoreTarget(game, sourceCamp, candidateTarget, playerId, static_cast<int>(AIDifficulty::HERSIR));
            if (targetedCamps.count(candidateTarget->getCampId()) == 0) score += 10.0f;
            if (score > bestScore) {
                bestScore = score;
                targetCamp = candidateTarget;
            }
        };

        for (Camp* candidateTarget : ctx.neutralCamps) consider(candidateTarget);
        for (Camp* candidateTarget : ctx.enemyCamps) consider(candidateTarget);
        if (!targetCamp) continue;

        const int defenders = countTroopsNearCamp(game, targetCamp, playerId, 18.0f, false);
        const int requiredTroops = targetCamp->getOwnerId() == 0
            ? std::max(2, defenders + 1)
            : std::max(3, defenders);
        if (movableTroops < requiredTroops) continue;

        const int sendCount = std::min(movableTroops, std::max(requiredTroops, (sourceTroops * 2) / 3));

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
