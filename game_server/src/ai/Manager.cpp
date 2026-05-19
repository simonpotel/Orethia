#include "ai/Manager.hpp"

#include "game/core/Game.hpp"
#include "game/entities/Troop.hpp"

#include <algorithm>
#include <cmath>
#include <cstring>
#include <limits>

namespace {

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

} // namespace

namespace ai {

Manager::Manager(int configuredCount)
    : configuredCount(std::max(0, configuredCount)) {
}

void Manager::registerPlayers(Game& game) {
    if (configuredCount <= 0 || !controllers.empty()) return;

    controllers.reserve(configuredCount);
    for (int i = 0; i < configuredCount; ++i) {
        int playerId = 0;
        game.players.addAIPlayer(makePseudo(static_cast<std::size_t>(i)), playerId);
        controllers.push_back({ playerId, 0.35f * static_cast<float>((i % 4) + 1) });
    }

    game.aiPlayersInitialized = true;
}

void Manager::tick(Game& game, float deltaTime) {
    if (!game.gameStarted || controllers.empty()) return;

    for (ControllerState& controller : controllers) {
        controller.thinkCooldown -= deltaTime;
        if (controller.thinkCooldown > 0.0f) continue;

        think(game, controller.playerId);
        controller.thinkCooldown = 1.25f + 0.25f * static_cast<float>(controller.playerId % 3);
    }
}

void Manager::think(Game& game, int playerId) const {
    Player* player = game.players.getPlayer(playerId);
    if (!player) return;

    std::vector<Camp*> ownedCamps;
    std::vector<Camp*> neutralCamps;
    std::vector<Camp*> enemyCamps;

    ownedCamps.reserve(game.camps.size());
    neutralCamps.reserve(game.camps.size());
    enemyCamps.reserve(game.camps.size());

    for (const auto& campPtr : game.camps) {
        Camp* camp = campPtr.get();
        if (!camp) continue;

        if (camp->getOwnerId() == playerId) {
            ownedCamps.push_back(camp);
        } else if (camp->getOwnerId() == 0) {
            neutralCamps.push_back(camp);
        } else {
            enemyCamps.push_back(camp);
        }
    }

    if (ownedCamps.empty()) return;

    auto weakestOwned = std::min_element(
        ownedCamps.begin(),
        ownedCamps.end(),
        [playerId](Camp* lhs, Camp* rhs) {
            return countFriendlyTroopsAtCamp(lhs, playerId) < countFriendlyTroopsAtCamp(rhs, playerId);
        }
    );

    auto strongestOwned = std::max_element(
        ownedCamps.begin(),
        ownedCamps.end(),
        [playerId](Camp* lhs, Camp* rhs) {
            return countFriendlyTroopsAtCamp(lhs, playerId) < countFriendlyTroopsAtCamp(rhs, playerId);
        }
    );

    if (weakestOwned == ownedCamps.end() || strongestOwned == ownedCamps.end()) return;

    Camp* recruitCamp = *weakestOwned;
    Camp* sourceCamp = *strongestOwned;
    const int weakestTroops = countFriendlyTroopsAtCamp(recruitCamp, playerId);
    const int strongestTroops = countFriendlyTroopsAtCamp(sourceCamp, playerId);

    const int vikingType = static_cast<int>(TroopType::VIKING);
    const int archerType = static_cast<int>(TroopType::ARCHER);

    if (player->getGold() >= game.troopPrices[vikingType] && weakestTroops < 3) {
        PacketCampInteract recruitPacket{};
        recruitPacket.campId = recruitCamp->getCampId();
        recruitPacket.actionType = 1;
        recruitPacket.troopType = neutralCamps.empty() ? archerType : vikingType;
        game.handleCampInteractForPlayer(playerId, &recruitPacket);
        return;
    }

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

    if (!neutralCamps.empty()) {
        targetCamp = chooseClosest(neutralCamps);
    } else if (!enemyCamps.empty()) {
        targetCamp = chooseClosest(enemyCamps);
    }

    if (!sourceCamp || !targetCamp) return;

    const int movableTroops = std::max(0, strongestTroops - 1);
    if (movableTroops < 2) return;

    const int sendCount = std::min(movableTroops, std::max(2, strongestTroops / 2));

    PacketCampSendTroops sendPacket{};
    sendPacket.fromCampId = sourceCamp->getCampId();
    sendPacket.toCampId = targetCamp->getCampId();
    sendPacket.mode = sendCount < strongestTroops ? 1 : 0;
    sendPacket.count = sendCount;
    game.handleCampSendTroopsForPlayer(playerId, &sendPacket);
}

const char* Manager::makePseudo(std::size_t index) {
    static const char* kNames[] = {
        "AI Northwatch",
        "AI Tidebreak",
        "AI Mistral",
        "AI Ember",
        "AI Fjord",
        "AI Blackpine",
        "AI Stoneveil",
        "AI Willow"
    };

    return kNames[index % (sizeof(kNames) / sizeof(kNames[0]))];
}

} // namespace ai
