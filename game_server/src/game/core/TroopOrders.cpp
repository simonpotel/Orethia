#include "game/core/Game.hpp"

#include "game/camps/types/Port.hpp"
#include "game/utils/TroopGameUtils.hpp"

#include <algorithm>
#include <cmath>
#include <mutex>
#include <set>
#include <vector>

namespace {
float troopNavigationRadius(const Troop* troop) {
    if (!troop) return 0.55f;
    const EntityState st = troop->getState();
    return std::max(0.55f, st.bbHalfX);
}

PacketTroopUpdate makeTroopUpdate(Troop* troop) {
    PacketTroopUpdate up;
    up.troopState.id = troop->getId();
    up.troopState.troopType = static_cast<int>(troop->getTroopType());
    up.troopState.campId = troop->getCampId();
    up.troopState.price = troop->getPrice();
    up.troopState.hp = troop->getHp();
    up.troopState.maxHp = troop->getMaxHp();
    up.troopState.damage = troop->getDamage();
    up.troopState.hitSpeed = troop->getHitSpeed();
    up.troopState.buildTime = troop->getBuildTime();
    up.troopState.walkSpeed = troop->getWalkSpeed();
    up.troopState.range = troop->getRange();
    up.troopState.ownerId = troop->getOwnerId();
    return up;
}

} // namespace

void Game::onCampSendTroops(int clientSocket, PacketCampSendTroops* packet) {
    std::lock_guard<std::mutex> lock(mutex);

    if (!players.hasPlayer(clientSocket)) return;
    const int playerId = players.getPlayerId(clientSocket);
    handleCampSendTroopsForPlayer(playerId, packet);
}

int Game::handleCampSendTroopsForPlayer(int playerId, PacketCampSendTroops* packet) {
    if (!packet) return 0;

    if (packet->mode == 3) {
        auto shipIt = entities.find(packet->count);
        if (shipIt == entities.end()) return 0;

        SailShip* ship = dynamic_cast<SailShip*>(shipIt->second.get());
        if (!ship || ship->getBoatType() != 2 || ship->getOwnerId() != playerId) return 0;

        return disembarkTransportShip(ship) ? 1 : 0;
    }

    auto findCampById = [this](int campId) -> Camp* {
        auto it = std::find_if(camps.begin(), camps.end(), [campId](const std::unique_ptr<Camp>& c) {
            return c->getCampId() == campId;
        });
        return it != camps.end() ? it->get() : nullptr;
    };

    Camp* fromCamp = findCampById(packet->fromCampId);
    Camp* toCamp = packet->toCampId >= 0 ? findCampById(packet->toCampId) : nullptr;
    if (!fromCamp) return 0;

    const int fromOwner = fromCamp->getOwnerId();
    if (fromOwner != playerId) return 0;

    if (packet->mode == 2) {
        if (fromCamp->getKind() != Camp::Kind::Port) return 0;

        const int boatType = packet->count;
        if (boatType < 0 || boatType > 2) return 0;
        if (boatType == 2) {
            if (!toCamp || fromCamp == toCamp || toCamp->getKind() != Camp::Kind::Port) return 0;
        } else {
            toCamp = nullptr;
        }

        const int requestedCount = std::max(0, std::min(packet->troopCount, 50));
        if (requestedCount == 0) return 0;

        std::vector<Troop*> troopsToSend;
        std::set<int> troopIdsToSend;
        constexpr float kPortCrewRadius = 18.0f;
        constexpr float kPortCrewRadiusSq = kPortCrewRadius * kPortCrewRadius;
        for (int i = 0; i < requestedCount; ++i) {
            const int troopId = packet->troopIds[i];
            if (!troopIdsToSend.insert(troopId).second) continue;

            auto entityIt = entities.find(troopId);
            if (entityIt == entities.end()) continue;

            Troop* troop = dynamic_cast<Troop*>(entityIt->second.get());
            if (!troop || !troop->isAlive() || !troop->isFormed()) continue;
            if (troop->getOwnerId() != playerId) continue;

            bool belongsToPortGroup = false;
            for (TroopGroup* group : fromCamp->getGroups()) {
                if (!group) continue;
                if (std::find(group->troops.begin(), group->troops.end(), troop) != group->troops.end()) {
                    belongsToPortGroup = true;
                    break;
                }
            }

            bool isLooseTroopAtPort = false;
            if (!belongsToPortGroup && troop->getCampId() == -1 && troop->getPendingDestinationCamp() == -1) {
                const EntityState st = troop->getState();
                const float dx = st.x - fromCamp->getX();
                const float dz = st.z - fromCamp->getZ();
                isLooseTroopAtPort = dx * dx + dz * dz <= kPortCrewRadiusSq;
            }

            if (!belongsToPortGroup && !isLooseTroopAtPort) continue;

            troopsToSend.push_back(troop);
        }

        if (troopsToSend.empty()) return 0;

        const int destinationCampId = toCamp ? toCamp->getCampId() : -1;
        SailShip* ship = dynamic_cast<SailShip*>(spawnBoatFromPort(fromCamp->getCampId(), destinationCampId, boatType, false, playerId));
        if (!ship) return 0;

        TroopGroup* transitGroup = createTroopGroup(playerId, -1);
        for (Troop* troop : troopsToSend) {
            removeTroopFromGroup(troop);
            transitGroup->troops.push_back(troop);
            troop->setGroupId(transitGroup->id);
            troop->setCampId(-1);
            troop->setPendingDestinationCamp(destinationCampId);
            troop->freezeAt(ship->getState().x, ship->getState().y + 1.15f, ship->getState().z);

            PacketTroopUpdate up = makeTroopUpdate(troop);
            network.broadcast(MessageType::S2C_TROOP_UPDATE, &up, sizeof(up));
        }

        ship->setTransportPassengers(troopsToSend, destinationCampId, transitGroup->id);

        PacketEntityCreate createPacket;
        createPacket.state = ship->getState();
        network.broadcast(MessageType::S2C_ENTITY_CREATE, &createPacket, sizeof(createPacket));

        network.flushPendingMoves(entities);
        for (int socket : clients) {
            network.sendCampEntities(socket, camps);
        }
        return static_cast<int>(troopsToSend.size());
    }

    if (!toCamp) return 0;
    if (fromCamp == toCamp) return 0;

    std::vector<Troop*> troopsToSend;
    std::set<int> troopIdsToSend;
    for (TroopGroup* group : fromCamp->getGroups()) {
        if (!group) continue;
        for (Troop* t : group->troops) {
            if (t && t->isAlive() && t->isFormed() && t->getOwnerId() == playerId && troopIdsToSend.insert(t->getId()).second) {
                troopsToSend.push_back(t);
            }
        }
    }

    for (auto& pair : entities) {
        Troop* t = dynamic_cast<Troop*>(pair.second.get());
        if (!t || !t->isAlive() || !t->isFormed()) continue;
        if (t->getOwnerId() != playerId) continue;
        if (t->getCampId() != fromCamp->getCampId()) continue;

        if (troopIdsToSend.insert(t->getId()).second) {
            troopsToSend.push_back(t);
        }
    }

    constexpr float kLooseCampOrderRadius = 18.0f;
    constexpr float kLooseCampOrderRadiusSq = kLooseCampOrderRadius * kLooseCampOrderRadius;
    for (auto& pair : entities) {
        Troop* t = dynamic_cast<Troop*>(pair.second.get());
        if (!t || !t->isAlive() || !t->isFormed()) continue;
        if (t->getOwnerId() != playerId) continue;
        if (t->getCampId() != -1) continue;
        if (t->getPendingDestinationCamp() != -1) continue;

        const EntityState st = t->getState();
        const float dx = st.x - fromCamp->getX();
        const float dz = st.z - fromCamp->getZ();
        if (dx * dx + dz * dz > kLooseCampOrderRadiusSq) continue;

        if (troopIdsToSend.insert(t->getId()).second) {
            troopsToSend.push_back(t);
        }
    }

    if (troopsToSend.empty()) return 0;

    if (packet->mode != 0) {
        int count = packet->count;
        if (count < 0) count = 0;
        if (count < static_cast<int>(troopsToSend.size())) {
            troopsToSend.resize(count);
        }
    }

    // Envoi de troupes vers un camp = ordre de déplacement vers le CENTRE du camp,
    // exactement comme un clic joueur (cf. onTroopMoveTo). Plus de rally / point
    // d'approche / marche-camp : les troupes marchent au centre du camp et la
    // capture se fait par proximité (rayon 15). Les troupes deviennent "libres"
    // (campId = -1) ; une fois sur place elles seront reprises comme troupes
    // proches du camp lors d'un prochain envoi.
    auto isFormationPositionClear = [this](float x, float z, float radius) {
        return game::troop_utils::isTroopSpawnPositionClear(*this, entities, x, z, radius);
    };

    auto findCampFormationPosition = [this, &isFormationPositionClear](float centerX, float centerZ, int slot, float& outX, float& outZ) {
        constexpr float kGoldenAngle = 2.39996323f;
        outX = centerX;
        outZ = centerZ;
        if (slot == 0) {
            snapPositionToLand(outX, outZ);
            return;
        }
        for (int ring = 0; ring < 5; ++ring) {
            const float radius = 2.0f + static_cast<float>(ring) * 1.6f;
            const int samples = 8 + ring * 4;
            for (int i = 0; i < samples; ++i) {
                const float angle = static_cast<float>(slot + i) * kGoldenAngle;
                float cx = centerX + std::cos(angle) * radius;
                float cz = centerZ + std::sin(angle) * radius;
                snapPositionToLand(cx, cz);
                if (isFormationPositionClear(cx, cz, 0.55f)) {
                    outX = cx;
                    outZ = cz;
                    return;
                }
            }
        }
        snapPositionToLand(outX, outZ);
    };

    TroopGroup* moveGroup = createTroopGroup(playerId, -1);
    int dispatchedCount = 0;
    int slot = 0;

    for (Troop* troop : troopsToSend) {
        removeTroopFromGroup(troop);
        moveGroup->troops.push_back(troop);
        troop->setGroupId(moveGroup->id);
        troop->setCampId(-1);

        float targetX, targetZ;
        findCampFormationPosition(toCamp->getX(), toCamp->getZ(), slot++, targetX, targetZ);

        // setMoveOrderAnchor remet pending=-1, marchRally=false, callback=null.
        troop->setMoveOrderAnchor(targetX, targetZ);

        game::troop_utils::NavigationPath route;
        const float navRadius = troopNavigationRadius(troop);
        if (game::troop_utils::findTroopNavigationPath(
                entities, generatedMapTiles,
                troop->getState().x, troop->getState().z,
                targetX, targetZ, route, navRadius)) {
            troop->setNavigationPath(route);
            troop->moveToNextNavigationWaypoint(troop->getWalkSpeed(), troop->getAnimRun(), troop->getAnimIdle());
        } else {
            troop->freezeAt(troop->getState().x, troop->getState().y, troop->getState().z);
            troop->clearNavigationPath();
        }

        PacketTroopUpdate up = makeTroopUpdate(troop);
        network.broadcast(MessageType::S2C_TROOP_UPDATE, &up, sizeof(up));
        dispatchedCount++;
    }

    destroyTroopGroupIfEmpty(moveGroup);

    network.flushPendingMoves(entities);

    for (int socket : clients) {
        network.sendCampEntities(socket, camps);
    }

    return dispatchedCount;
}

void Game::onTroopMoveTo(int clientSocket, PacketTroopMoveTo* packet) {
    std::lock_guard<std::mutex> lock(mutex);

    if (!players.hasPlayer(clientSocket)) return;
    const int playerId = players.getPlayerId(clientSocket);

    const int count = std::max(0, std::min(packet->troopCount, 50));
    if (count == 0) return;

    std::set<int> passengerTroopIds;
    for (auto& pair : entities) {
        SailShip* ship = dynamic_cast<SailShip*>(pair.second.get());
        if (!ship) continue;
        for (Troop* passenger : ship->getPassengers()) {
            if (passenger) passengerTroopIds.insert(passenger->getId());
        }
    }

    if (packet->mode == 1) {
        for (int i = 0; i < count; i++) {
            auto it = entities.find(packet->troopIds[i]);
            if (it == entities.end()) continue;
            if (passengerTroopIds.find(packet->troopIds[i]) != passengerTroopIds.end()) continue;
            Troop* troop = dynamic_cast<Troop*>(it->second.get());
            if (!troop || !troop->isAlive() || troop->getOwnerId() != playerId) continue;
            troop->freezeAt(troop->getState().x, troop->getState().y, troop->getState().z);
            troop->clearNavigationPath();
            troop->setMoveOrderAnchor(troop->getState().x, troop->getState().z);
        }
        network.flushPendingMoves(entities);
        return;
    }

    auto isFormationPositionClear = [this](float x, float z, float radius) {
        return game::troop_utils::isTroopSpawnPositionClear(*this, entities, x, z, radius);
    };

    auto findFormationPosition = [this, &isFormationPositionClear](float centerX, float centerZ, int slot, float& outX, float& outZ) {
        constexpr float kGoldenAngle = 2.39996323f;
        outX = centerX;
        outZ = centerZ;
        if (slot == 0) {
            snapPositionToLand(outX, outZ);
            return;
        }
        for (int ring = 0; ring < 5; ++ring) {
            const float radius = 1.8f + static_cast<float>(ring) * 1.4f;
            const int samples = 8 + ring * 4;
            for (int i = 0; i < samples; ++i) {
                const float angle = static_cast<float>(slot + i) * kGoldenAngle;
                float cx = centerX + std::cos(angle) * radius;
                float cz = centerZ + std::sin(angle) * radius;
                snapPositionToLand(cx, cz);
                if (isFormationPositionClear(cx, cz, 0.55f)) {
                    outX = cx;
                    outZ = cz;
                    return;
                }
            }
        }
        snapPositionToLand(outX, outZ);
    };

    int slot = 0;
    for (int i = 0; i < count; i++) {
        auto it = entities.find(packet->troopIds[i]);
        if (it == entities.end()) continue;
        if (passengerTroopIds.find(packet->troopIds[i]) != passengerTroopIds.end()) continue;
        Troop* troop = dynamic_cast<Troop*>(it->second.get());
        if (!troop || !troop->isAlive() || troop->getOwnerId() != playerId) continue;
        if (!troop->isFormed()) continue; // pas encore formée : ne peut pas bouger

        float targetX, targetZ;
        findFormationPosition(packet->targetX, packet->targetZ, slot++, targetX, targetZ);

        if (troop->getCampId() != -1) {
            removeTroopFromGroup(troop);
            TroopGroup* freeGroup = createTroopGroup(playerId, -1);
            freeGroup->troops.push_back(troop);
            troop->setGroupId(freeGroup->id);
            troop->setCampId(-1);
        }

        troop->setPendingDestinationCamp(-1);
        troop->setMoveOrderAnchor(targetX, targetZ);

        game::troop_utils::NavigationPath route;
        const float navRadius = troopNavigationRadius(troop);
        if (!game::troop_utils::findTroopNavigationPath(
                entities, generatedMapTiles,
                troop->getState().x, troop->getState().z,
                targetX, targetZ, route, navRadius)) {
            troop->freezeAt(troop->getState().x, troop->getState().y, troop->getState().z);
            troop->clearNavigationPath();
            continue;
        }

        troop->setNavigationPath(route);
        if (!troop->moveToNextNavigationWaypoint(troop->getWalkSpeed(), troop->getAnimRun(), troop->getAnimIdle())) {
            troop->freezeAt(troop->getState().x, troop->getState().y, troop->getState().z);
            troop->clearNavigationPath();
        }

        PacketTroopUpdate up;
        up.troopState.id = troop->getId();
        up.troopState.troopType = static_cast<int>(troop->getTroopType());
        up.troopState.campId = troop->getCampId();
        up.troopState.price = troop->getPrice();
        up.troopState.hp = troop->getHp();
        up.troopState.maxHp = troop->getMaxHp();
        up.troopState.damage = troop->getDamage();
        up.troopState.hitSpeed = troop->getHitSpeed();
        up.troopState.buildTime = troop->getBuildTime();
        up.troopState.walkSpeed = troop->getWalkSpeed();
        up.troopState.range = troop->getRange();
        up.troopState.ownerId = troop->getOwnerId();
        network.broadcast(MessageType::S2C_TROOP_UPDATE, &up, sizeof(up));
    }

    network.flushPendingMoves(entities);
    for (int socket : clients) {
        network.sendCampEntities(socket, camps);
    }
}
