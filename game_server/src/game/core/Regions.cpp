#include "game/core/Regions.hpp"
#include "game/core/Game.hpp"
#include "game/utils/TroopGameUtils.hpp"

namespace game::regions {

int sharedOwner(const Region& region, const Game& game) {
    int shared = -1;
    for (int campId : region.campIds) {
        Camp* c = game.getCampById(campId);
        if (!c) return 0;
        const int owner = c->getOwnerId();
        if (owner == 0) return 0;
        if (shared == -1) shared = owner;
        else if (shared != owner) return 0;
    }
    return (shared > 0) ? shared : 0;
}

}

std::set<int> Game::updateRegionControl() {
    std::set<int> dirtyCampIds;

    for (Region& region : regions) {
        if (region.campIds.empty()) continue;

        const int newOwner = game::regions::sharedOwner(region, *this);

        if (newOwner == region.controllingPlayerId) continue;

        const int previousOwner = region.controllingPlayerId;
        region.controllingPlayerId = newOwner;

        // si la region vient d'être prise complètement, octroie le bonus d'unités au nouveau contrôleur
        if (newOwner != 0 && previousOwner != newOwner) {
            grantRegionUnitBonus(region, newOwner);
            dirtyCampIds.insert(region.campIds.begin(), region.campIds.end());
        }

        PacketRegionControl pkt;
        pkt.regionId = region.id;
        pkt.controllingPlayerId = newOwner;
        network.broadcast(MessageType::S2C_REGION_CONTROL, &pkt, sizeof(pkt));
    }
    return dirtyCampIds;
}

void Game::grantRegionUnitBonus(const Region& region, int playerId) {
    if (playerId <= 0) return;
    if (regionUnitBonusPerCamp <= 0) return;

    // spawn de troupes gratuites pour chaque camp de la region.
    // on s'appuie sur la même routine que onCampInteract pour garantir cohérence
    // réseau (broadcast TROOP_CREATE + rattachement à un nouveau group).
    for (int campId : region.campIds) {
        Camp* camp = getCampById(campId);
        if (!camp || camp->getOwnerId() != playerId) continue;

        TroopGroup* group = nullptr;
        for (int i = 0; i < regionUnitBonusPerCamp; ++i) {
            float spawnX = camp->getX();
            float spawnZ = camp->getZ();
            // léger jitter déterministe pour éviter le strict overlap
            spawnX += static_cast<float>((i % 3) - 1) * 0.6f;
            spawnZ += static_cast<float>(((i + 1) % 3) - 1) * 0.6f;
            snapPositionToLand(spawnX, spawnZ);

            Entity* spawned = spawnTroop(spawnX, camp->getY(), spawnZ, static_cast<int>(TroopType::VIKING));
            Troop* troop = dynamic_cast<Troop*>(spawned);
            if (!troop) continue;

            troop->setCampId(camp->getCampId());
            troop->setOwnerId(playerId);

            if (!group) {
                group = createTroopGroup(playerId, camp->getCampId());
                camp->attachGroup(group);
            }
            group->troops.push_back(troop);
            troop->setGroupId(group->id);

            PacketTroopCreate troopPacket;
            troopPacket.entityState = troop->getState();
            PacketTroopUpdate up = game::troop_utils::makeTroopUpdatePacket(troop);
            troopPacket.troopState = up.troopState;
            network.broadcast(MessageType::S2C_TROOP_CREATE, &troopPacket, sizeof(troopPacket));
        }
    }
}
