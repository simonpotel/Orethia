#include "ai/difficulties/Drengr.hpp"
#include "ai/Utils.hpp"

#include "game/core/Game.hpp"
#include "game/entities/Troop.hpp"

#include <algorithm>
#include <limits>

namespace ai {

float Drengr::thinkCooldown(int playerId) const {
    // facile : réfléchit lentement (~3.6-4.2s) → réagit/recrute peu.
    return 3.6f + 0.3f * static_cast<float>(playerId % 3);
}

void Drengr::think(Game& game, int playerId) const {
    Player* player = game.players.getPlayer(playerId);
    if (!player) return;

    // build think context to fetch own and opponent camp states
    ThinkContext ctx;
    if (!buildThinkContext(game, playerId, ctx)) return;

    // determine if we should recruit more troops
    const int recruitThreshold = 3;
    const int fieldThreshold = 4;
    const bool shouldRecruit = ctx.threatenedCamp
        || ctx.weakestTroops < recruitThreshold
        || ctx.totalOwnedTroops < fieldThreshold;

    // composition par ratio cible (Drengr = armée simple viking/archer + un peu de support).
    const int recruitType = chooseCompositionTroop(game, *player, ctx, 0);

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
        const int reserve = 1;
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

    // search for the closest non-owned camp to attack
    Camp* sourceCamp = ctx.strongestOwned;
    Camp* targetCamp = nullptr;

    auto chooseClosest = [sourceCamp](const std::vector<Camp*>& candidates) -> Camp* {
        Camp* best = nullptr;
        float bestDistance = std::numeric_limits<float>::max();
        for (Camp* candidate : candidates) {
            if (!candidate || candidate == sourceCamp) continue;
            const float d2 = distanceSq(sourceCamp, candidate);
            if (d2 < bestDistance) {
                bestDistance = d2;
                best = candidate;
            }
        }
        return best;
    };

    if (!ctx.neutralCamps.empty()) targetCamp = chooseClosest(ctx.neutralCamps);
    else if (!ctx.enemyCamps.empty()) targetCamp = chooseClosest(ctx.enemyCamps);

    if (!sourceCamp || !targetCamp) return;

    const int sourceTroops = countFriendlyTroopsAvailableAtCamp(game, sourceCamp, playerId);
    const int reserve = sourceTroops >= 5 ? 0 : 1;
    const int movableTroops = std::max(0, sourceTroops - reserve);
    if (movableTroops < 2) return;

    const int defenders = countTroopsNearCamp(game, targetCamp, playerId, 18.0f, false);
    const int requiredTroops = targetCamp->getOwnerId() == 0
        ? std::max(2, defenders + 1)
        : std::max(3, defenders);

    if (movableTroops < requiredTroops) return;

    // send half of the troops if we can afford the target
    const int sendCount = std::min(movableTroops, std::max(requiredTroops, (sourceTroops * 3) / 5));

    PacketCampSendTroops sendPacket{};
    sendPacket.fromCampId = sourceCamp->getCampId();
    sendPacket.toCampId = targetCamp->getCampId();
    sendPacket.mode = sendCount < sourceTroops ? 1 : 0;
    sendPacket.count = sendCount;
    const int sent = game.handleCampSendTroopsForPlayer(playerId, &sendPacket);
    if (sent > 0) {
        announceTroopOrder(game, playerId, sourceCamp, targetCamp, sent);
    }
}

} // namespace ai
