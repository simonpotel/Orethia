#include "game/core/Game.hpp"

#include "game/camps/types/Port.hpp"
#include "game/entities/vehicles/SailShip.hpp"
#include "game/core/terrain/Types.hpp"
#include "game/utils/CoordsUtils.hpp"
#include "game/utils/ModelUtils.hpp"
#include "game/utils/WaterUtils.hpp"

#include <algorithm>
#include <cmath>
#include <mutex>
#include <set>
#include <vector>

namespace coord_utils = game::coords;
namespace model_utils = game::model;
namespace water_utils = game::water;

namespace {
constexpr float kBoatWaterY = 4.9f;
constexpr float kBoatScale  = 9.0f;
constexpr int kNavalShotEffect = 0x5;
constexpr float kNavalShotEffectDuration = 0.45f;

std::pair<float, float> axialToWorldPair(int q, int r) {
    float x;
    float z;
    coord_utils::axialToWorldPosition(q, r, x, z);
    return { x, z };
}
}



void Game::tickNavalCombat(float deltaTime) {
    std::vector<SailShip*> allShips;
    std::vector<SailShip*> combatShips;
    std::set<int> passengerTroopIds;
    for (auto& pair : entities) {
        SailShip* ship = dynamic_cast<SailShip*>(pair.second.get());
        if (!ship) continue;
        allShips.push_back(ship);
        if (ship->isNavalCombatUnit()) combatShips.push_back(ship);
        for (Troop* passenger : ship->getPassengers()) {
            if (passenger) passengerTroopIds.insert(passenger->getId());
        }
    }

    std::set<int> killedByShips;
    bool navalCampDirty = false;

    auto applyTroopDamage = [&](SailShip* attacker, Troop* target) {
        if (!attacker || !target || !target->isAlive()) return false;
        target->setHp(target->getHp() - attacker->getDamage());

        PacketTroopStatUpdate p;
        p.id = target->getId();
        p.statType = 1;
        p.value = static_cast<float>(target->getHp());
        network.broadcast(MessageType::S2C_TROOP_STAT_UPDATE, &p, sizeof(p));

        const EntityState attackerSt = attacker->getState();
        spawnWorldEffect(kNavalShotEffect, target->getId(),
                         attackerSt.x, attackerSt.y + 2.0f, attackerSt.z,
                         kNavalShotEffectDuration);

        if (!target->isAlive()) killedByShips.insert(target->getId());
        return true;
    };

    auto applyShipDamage = [&](SailShip* attacker, SailShip* target) {
        if (!attacker || !target || attacker == target) return false;
        if (target->getMaxHp() <= 0 || target->getHp() <= 0) return false;
        if (target->getOwnerId() == attacker->getOwnerId()) return false;

        target->setHp(std::max(0, target->getHp() - attacker->getDamage()));

        const EntityState attackerSt = attacker->getState();
        spawnWorldEffect(kNavalShotEffect, target->getId(),
                         attackerSt.x, attackerSt.y + 2.0f, attackerSt.z,
                         kNavalShotEffectDuration);
        return true;
    };

    auto closestEnemyShipInRange = [&](SailShip* attacker, float range) -> SailShip* {
        if (!attacker) return nullptr;
        const EntityState attackerSt = attacker->getState();
        const float rangeSq = range * range;
        SailShip* best = nullptr;
        float bestDistSq = rangeSq;

        for (SailShip* candidate : allShips) {
            if (!candidate || candidate == attacker) continue;
            if (candidate->getOwnerId() == attacker->getOwnerId()) continue;
            if (candidate->getHp() <= 0) continue;

            const EntityState targetSt = candidate->getState();
            const float dx = targetSt.x - attackerSt.x;
            const float dz = targetSt.z - attackerSt.z;
            const float distSq = dx * dx + dz * dz;
            if (distSq <= bestDistSq) {
                bestDistSq = distSq;
                best = candidate;
            }
        }

        return best;
    };

    for (SailShip* ship : combatShips) {
        if (!ship || ship->getHp() <= 0) continue;
        ship->setAttackCooldown(std::max(0.0f, ship->getAttackCooldown() - deltaTime));
        const EntityState shipSt = ship->getState();

        if (ship->getTargetCampId() >= 0) {
            Camp* tgtCamp = nullptr;
            for (const auto& c : camps) {
                if (c->getCampId() == ship->getTargetCampId()) {
                    tgtCamp = c.get();
                    break;
                }
            }
            if (!tgtCamp) { 
                ship->setTargetCampId(-1); 
                ship->setNeedsNewRoute(false);
                continue; 
            }

            AxialCell berthCell;
            if (!water_utils::nearestWaterCell(generatedMapTiles, tgtCamp->getX(), tgtCamp->getZ(), berthCell)) {
                ship->setTargetCampId(-1);
                ship->setNeedsNewRoute(false);
                continue;
            }
            
            const auto [berthX, berthZ] = axialToWorldPair(berthCell.q, berthCell.r);
            const float dx = berthX - shipSt.x;
            const float dz = berthZ - shipSt.z;
            const float distSq = dx * dx + dz * dz;
            const float attackRange = ship->getRange();

            if (distSq <= attackRange * attackRange) {
                if (ship->getNeedsNewRoute() || ship->hasActiveRoute()) {
                    ship->freezeAt(shipSt.x, shipSt.y, shipSt.z);
                    ship->setNeedsNewRoute(false);
                    ship->clearRoute();
                }

                if (ship->getBoatType() == 1 && ship->getAttackCooldown() <= 0.0f) {
                    SailShip* shipTarget = closestEnemyShipInRange(ship, attackRange);
                    if (shipTarget) {
                        applyShipDamage(ship, shipTarget);
                        ship->setAttackCooldown(1.0f / ship->getHitSpeed());
                    } else {
                        const float campX = tgtCamp->getX();
                        const float campZ = tgtCamp->getZ();
                        Troop* target = nullptr;
                        float bestTSq = (attackRange + 12.0f) * (attackRange + 12.0f);

                        for (auto& ep : entities) {
                            Troop* t = dynamic_cast<Troop*>(ep.second.get());
                            if (!t || !t->isAlive()) continue;
                            if (passengerTroopIds.count(t->getId()) > 0) continue;
                            if (t->getOwnerId() == ship->getOwnerId()) continue;
                            const float tdx = t->getState().x - campX;
                            const float tdz = t->getState().z - campZ;
                            const float tSq = tdx * tdx + tdz * tdz;
                            if (tSq < bestTSq) { bestTSq = tSq; target = t; }
                        }

                        if (target) {
                            applyTroopDamage(ship, target);
                            ship->setAttackCooldown(1.0f / ship->getHitSpeed());
                        }
                    }
                }
            } else if (ship->getNeedsNewRoute()) {
                auto route = water_utils::findWaterRoute(generatedMapTiles, shipSt.x, shipSt.z, berthX, berthZ);
                if (route.size() >= 2) ship->setRoute(route, false);
                ship->setNeedsNewRoute(false);
            }
        } else if (ship->getNeedsNewRoute()) {
            ship->setNeedsNewRoute(false);
            ship->clearRoute();
        }

        if (ship->getBoatType() == 1 && ship->getTargetCampId() < 0 && ship->getAttackCooldown() <= 0.0f) {
            SailShip* target = closestEnemyShipInRange(ship, ship->getRange());
            if (target && applyShipDamage(ship, target)) {
                ship->setAttackCooldown(1.0f / ship->getHitSpeed());
            }
        }

        if (ship->getBoatType() == 0 && ship->getAttackCooldown() <= 0.0f) {
            const float aoeRange = ship->getRange();
            bool didHit = false;
            for (auto& ep : entities) {
                Troop* t = dynamic_cast<Troop*>(ep.second.get());
                if (!t || !t->isAlive()) continue;
                if (passengerTroopIds.count(t->getId()) > 0) continue;
                if (t->getOwnerId() == ship->getOwnerId()) continue;
                const float tdx = t->getState().x - shipSt.x;
                const float tdz = t->getState().z - shipSt.z;
                if (tdx * tdx + tdz * tdz > aoeRange * aoeRange) continue;

                applyTroopDamage(ship, t);
                didHit = true;
            }
            for (SailShip* target : allShips) {
                if (!target || target == ship) continue;
                if (target->getOwnerId() == ship->getOwnerId()) continue;
                if (target->getHp() <= 0) continue;

                const EntityState targetSt = target->getState();
                const float dx = targetSt.x - shipSt.x;
                const float dz = targetSt.z - shipSt.z;
                if (dx * dx + dz * dz > aoeRange * aoeRange) continue;

                if (applyShipDamage(ship, target)) didHit = true;
            }
            if (didHit) ship->setAttackCooldown(1.0f / ship->getHitSpeed());
        }
    }

    std::vector<int> sunkShipIds;
    for (auto& pair : entities) {
        SailShip* ship = dynamic_cast<SailShip*>(pair.second.get());
        if (!ship || ship->getMaxHp() <= 0) continue;
        for (Troop* passenger : ship->getPassengers()) {
            if (!passenger || passenger->isAlive()) continue;
            ship->setHp(0);
            break;
        }
        if (ship->getHp() > 0) continue;
        sunkShipIds.push_back(pair.first);
    }

    for (int shipId : sunkShipIds) {
        auto shipIt = entities.find(shipId);
        if (shipIt == entities.end()) continue;

        SailShip* ship = dynamic_cast<SailShip*>(shipIt->second.get());
        if (!ship) continue;

        for (Troop* passenger : ship->getPassengers()) {
            if (!passenger) continue;
            if (passenger->isAlive()) passenger->setHp(0);
            killedByShips.insert(passenger->getId());
        }

        entities.erase(shipIt);
        PacketEntityDelete ed;
        ed.id = shipId;
        network.broadcast(MessageType::S2C_ENTITY_DELETE, &ed, sizeof(ed));
        navalCampDirty = true;
    }

    for (int tid : killedByShips) {
        auto it = entities.find(tid);
        if (it == entities.end()) continue;
        Troop* t = dynamic_cast<Troop*>(it->second.get());
        if (t) removeTroopFromGroup(t);
        entities.erase(it);
        PacketTroopDelete td; td.id = tid;
        network.broadcast(MessageType::S2C_TROOP_DELETE, &td, sizeof(td));
        PacketEntityDelete ed; ed.id = tid;
        network.broadcast(MessageType::S2C_ENTITY_DELETE, &ed, sizeof(ed));
        navalCampDirty = true;
    }

    if (navalCampDirty) {
        for (int socket : clients) network.sendCampEntities(socket, camps);
    }
}


void Game::onShipOrder(int clientSocket, PacketShipOrder* packet) {
    std::lock_guard<std::mutex> lock(mutex);
    if (!players.hasPlayer(clientSocket)) return;
    const int playerId = players.getPlayerId(clientSocket);

    auto it = entities.find(packet->shipId);
    if (it == entities.end()) return;
    SailShip* ship = dynamic_cast<SailShip*>(it->second.get());
    if (!ship || !ship->isNavalCombatUnit()) return;
    if (ship->getOwnerId() != playerId) return;

    if (packet->targetCampId == -1) {
        ship->setTargetCampId(-1);
        ship->setNeedsNewRoute(false);
        ship->clearRoute();
        return;
    }

    if (packet->targetCampId == -2) {
        if (!isPositionWater(packet->targetX, packet->targetZ)) return;

        const EntityState shipSt = ship->getState();
        auto route = water_utils::findWaterRoute(
            generatedMapTiles,
            shipSt.x,
            shipSt.z,
            packet->targetX,
            packet->targetZ
        );
        if (route.size() < 2) return;

        route.back() = { packet->targetX, packet->targetZ };
        ship->setTargetCampId(-1);
        ship->setNeedsNewRoute(false);
        ship->setRoute(route, false);
        return;
    }

    if (packet->targetCampId < 0) return;

    Camp* target = getCampById(packet->targetCampId);
    if (!target) return;

    AxialCell waterCell;
    if (!water_utils::nearestWaterCell(generatedMapTiles, target->getX(), target->getZ(), waterCell)) return;
    
    const auto [wx, wz] = axialToWorldPair(waterCell.q, waterCell.r);
    const float ddx = target->getX() - wx;
    const float ddz = target->getZ() - wz;
    if (ddx * ddx + ddz * ddz > 1000.0f) return; 

    ship->setTargetCampId(packet->targetCampId); 
}


Entity* Game::spawnBoatFromPort(int portCampId, int destinationPortCampId, int boatType, bool pingPong, int ownerId) {
    const char* model = model_utils::boatModelForType(boatType);
    if (!model) return nullptr;

    Port* sourcePort = nullptr;
    for (const auto& camp : camps) {
        if (!camp || camp->getCampId() != portCampId) continue;
        sourcePort = dynamic_cast<Port*>(camp.get());
        break;
    }
    if (!sourcePort) return nullptr;

    float startX = sourcePort->getBerthX();
    float startZ = sourcePort->getBerthZ();
    if (!findNearestWaterPosition(startX, startZ, startX, startZ)) return nullptr;

    Port* targetPort = nullptr;
    if (destinationPortCampId >= 0) {
        for (const auto& camp : camps) {
            if (!camp || camp->getCampId() != destinationPortCampId) continue;
            targetPort = dynamic_cast<Port*>(camp.get());
            break;
        }
    } else {
        float bestDistSq = 0.0f;
        for (const auto& camp : camps) {
            Port* candidate = dynamic_cast<Port*>(camp.get());
            if (!candidate || candidate == sourcePort) continue;

            const float dx = candidate->getBerthX() - startX;
            const float dz = candidate->getBerthZ() - startZ;
            const float distSq = dx * dx + dz * dz;
            if (!targetPort || distSq < bestDistSq) {
                targetPort = candidate;
                bestDistSq = distSq;
            }
        }
    }

    std::vector<std::pair<float, float>> route;
    if (targetPort) {
        route = water_utils::findWaterRoute(generatedMapTiles, startX, startZ, targetPort->getBerthX(), targetPort->getBerthZ());
    }

    if (route.size() < 2) {
        if (destinationPortCampId >= 0) return nullptr;
        AxialCell startCell{};
        if (water_utils::nearestWaterCell(generatedMapTiles, startX, startZ, startCell)) {
            route.push_back(axialToWorldPair(startCell.q, startCell.r));
            for (const auto& dir : kAxialDirs) {
                const auto [wx, wz] = axialToWorldPair(startCell.q + dir.q * 4, startCell.r + dir.r * 4);
                if (isPositionWater(wx, wz)) {
                    route.push_back({ wx, wz });
                    break;
                }
            }
        }
    }

    const float rotY = sourcePort->getDockRotationY();
    SailShip* ship = createMovingEntity<SailShip>(
        startX,
        kBoatWaterY,
        startZ,
        0.0f,
        rotY,
        0.0f,
        kBoatScale,
        0,
        model
    );
    if (!ship) return nullptr;

    ship->setBoatType(boatType);
    ship->setOwnerId(ownerId);
    ship->initNavalCombatStats();
    if (boatType == 0 || boatType == 1) {
        ship->setNeedsNewRoute(false);
    } else {
        if (route.size() >= 2) {
            ship->setRoute(route, pingPong);
        }
    }

    return ship;
}
