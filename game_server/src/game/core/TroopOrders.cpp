#include "game/core/Game.hpp"

#include "game/camps/types/Port.hpp"
#include "game/utils/TroopGameUtils.hpp"

#include <algorithm>
#include <cmath>
#include <mutex>
#include <set>
#include <vector>

namespace {
constexpr float kDefaultPortApproachRadius = 18.0f;
constexpr float kDefaultCampApproachRadius = 9.5f;
constexpr float kMaxCampApproachRadius = 13.5f;
constexpr float kCampApproachPadding = 1.0f;
constexpr float kCampApproachAngleStep = 0.35f;
constexpr int kCampApproachSlotsPerRing = 8;
constexpr float kCampApproachRingSpacing = 1.0f;
constexpr int kCampApproachAttempts = 14;

float troopNavigationRadius(const Troop* troop) {
    if (!troop) return 0.55f;
    const EntityState st = troop->getState();
    return std::max(0.55f, st.bbHalfX);
}

float campApproachRadius(const Camp* camp, float troopRadius) {
    if (!camp) return kDefaultPortApproachRadius;

    float radius = camp->getKind() == Camp::Kind::Port ? kDefaultPortApproachRadius : kDefaultCampApproachRadius;
    if (camp->getKind() == Camp::Kind::Port) {
        for (const Entity* entity : camp->getStaticEntities()) {
            if (!entity) continue;
            const EntityState st = entity->getState();
            const float dx = st.x - camp->getX();
            const float dz = st.z - camp->getZ();
            const float entityRadius = std::max(st.bbHalfX, st.bbHalfZ);
            radius = std::max(radius, std::sqrt(dx * dx + dz * dz) + entityRadius + troopRadius + kCampApproachPadding);
        }
    } else {
        radius += troopRadius * 0.5f;
        radius = std::min(radius, kMaxCampApproachRadius);
    }
    return radius;
}

void findCampApproachPosition(Game& game, const Camp* toCamp, const Camp* fromCamp, const Troop* troop, int slot, int attempt, float& outX, float& outZ) {
    const float troopRadius = troopNavigationRadius(troop);
    const float baseRadius = campApproachRadius(toCamp, troopRadius);
    const EntityState troopState = troop->getState();
    const float fromX = fromCamp ? fromCamp->getX() : troopState.x;
    const float fromZ = fromCamp ? fromCamp->getZ() : troopState.z;
    const float baseAngle = std::atan2(fromZ - toCamp->getZ(), fromX - toCamp->getX());
    const int sideIndex = (attempt + 1) / 2;
    const float sideSign = (attempt % 2 == 0) ? 1.0f : -1.0f;
    const float angle = baseAngle + sideSign * static_cast<float>(sideIndex) * kCampApproachAngleStep;
    float radius = baseRadius + static_cast<float>(slot / kCampApproachSlotsPerRing) * kCampApproachRingSpacing;
    if (toCamp->getKind() != Camp::Kind::Port) {
        radius = std::min(radius, kMaxCampApproachRadius);
    }

    outX = toCamp->getX() + std::cos(angle) * radius;
    outZ = toCamp->getZ() + std::sin(angle) * radius;
    game.snapPositionToLand(outX, outZ);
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
            if (!troop || !troop->isAlive()) continue;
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
            if (!belongsToPortGroup && troop->getCampId() == -1) {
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
            if (t && t->isAlive() && t->getOwnerId() == playerId && troopIdsToSend.insert(t->getId()).second) {
                troopsToSend.push_back(t);
            }
        }
    }

    for (auto& pair : entities) {
        Troop* t = dynamic_cast<Troop*>(pair.second.get());
        if (!t || !t->isAlive()) continue;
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
        if (!t || !t->isAlive()) continue;
        if (t->getOwnerId() != playerId) continue;
        if (t->getCampId() != -1) continue;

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

    auto broadcastTroopState = [this](Troop* troop) {
        PacketTroopUpdate up = makeTroopUpdate(troop);
        network.broadcast(MessageType::S2C_TROOP_UPDATE, &up, sizeof(up));
    };

    TroopGroup* transitGroup = createTroopGroup(playerId, -1);
    TroopGroup* destGroup = createTroopGroup(playerId, toCamp->getCampId());
    toCamp->attachGroup(destGroup);
    TroopGroup* fallbackSourceGroup = nullptr;
    int dispatchedCount = 0;

    for (Troop* t : troopsToSend) {
        removeTroopFromGroup(t);
        transitGroup->troops.push_back(t);
        t->setGroupId(transitGroup->id);
    }

    auto restoreToSourceCamp = [&](Troop* troop) {
        if (!troop) return;

        auto it = std::find(transitGroup->troops.begin(), transitGroup->troops.end(), troop);
        if (it != transitGroup->troops.end()) {
            transitGroup->troops.erase(it);
        }

        if (!fallbackSourceGroup) {
            fallbackSourceGroup = createTroopGroup(playerId, fromCamp->getCampId());
            fromCamp->attachGroup(fallbackSourceGroup);
        }

        fallbackSourceGroup->troops.push_back(troop);
        troop->setGroupId(fallbackSourceGroup->id);
        troop->setCampId(fromCamp->getCampId());
        troop->setPendingDestinationCamp(-1);
        troop->setPatrolAnchor(troop->getState().x, troop->getState().z);
        broadcastTroopState(troop);
    };

    int approachSlot = 0;
    for (Troop* troop : troopsToSend) {
        troop->setCampId(-1);
        broadcastTroopState(troop);

        troop->setPendingDestinationCamp(toCamp->getCampId());
        const int destGroupId = destGroup->id;
        const int transitGroupId = transitGroup->id;
        troop->setArriveCallback([this, destGroupId, transitGroupId](Troop* t, int arrivedCampId) {
            Camp* dest = nullptr;
            for (const auto& c : camps) {
                if (c->getCampId() == arrivedCampId) { dest = c.get(); break; }
            }
            if (!dest) return;

            TroopGroup* dg = findTroopGroupById(destGroupId);
            TroopGroup* tg = findTroopGroupById(transitGroupId);
            if (!dg) return;

            if (tg) {
                auto it = std::find(tg->troops.begin(), tg->troops.end(), t);
                if (it != tg->troops.end()) tg->troops.erase(it);
                destroyTroopGroupIfEmpty(tg);
            }

            dg->attachedCampId = arrivedCampId;
            dg->troops.push_back(t);
            t->setGroupId(dg->id);
            t->setCampId(arrivedCampId);
            t->setPatrolAnchor(t->getState().x, t->getState().z);

            PacketTroopUpdate up = makeTroopUpdate(t);
            network.broadcast(MessageType::S2C_TROOP_UPDATE, &up, sizeof(up));

            for (int socket : clients) {
                network.sendCampEntities(socket, camps);
            }
        });

        game::troop_utils::NavigationPath route;
        float targetX = toCamp->getX();
        float targetZ = toCamp->getZ();
        bool foundRoute = false;
        for (int attempt = 0; attempt < kCampApproachAttempts; ++attempt) {
            findCampApproachPosition(*this, toCamp, fromCamp, troop, approachSlot, attempt, targetX, targetZ);
            if (game::troop_utils::findTroopNavigationPath(
                    entities, generatedMapTiles,
                    troop->getState().x, troop->getState().z,
                    targetX, targetZ, route, troopNavigationRadius(troop))) {
                foundRoute = true;
                break;
            }
        }
        ++approachSlot;

        if (!foundRoute) {
            const EntityState st = troop->getState();
            troop->freezeAt(st.x, st.y, st.z);
            troop->clearNavigationPath();
            restoreToSourceCamp(troop);
            continue;
        }

        troop->setCampMarchRally(targetX, targetZ);
        troop->setNavigationPath(route);
        if (!troop->moveToNextNavigationWaypoint(troop->getWalkSpeed(), troop->getAnimRun(), troop->getAnimIdle())) {
            const EntityState st = troop->getState();
            troop->freezeAt(st.x, st.y, st.z);
            troop->clearNavigationPath();
            restoreToSourceCamp(troop);
            continue;
        }

        dispatchedCount++;
    }

    destroyTroopGroupIfEmpty(transitGroup);
    destroyTroopGroupIfEmpty(destGroup);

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
