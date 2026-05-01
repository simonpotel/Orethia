#include "game/core/Game.hpp"

#include "game/camps/types/Port.hpp"
#include "game/entities/vehicles/SailShip.hpp"
#include "game/core/terrain/Types.hpp"
#include "game/utils/CoordsUtils.hpp"
#include "game/utils/ModelUtils.hpp"
#include "game/utils/WaterUtils.hpp"

#include <cmath>
#include <cstdlib>
#include <mutex>
#include <set>

namespace coord_utils = game::coords;
namespace model_utils = game::model;
namespace water_utils = game::water;

namespace {
constexpr float kBoatWaterY = 4.9f;
constexpr float kBoatScale  = 9.0f;

std::pair<float, float> axialToWorldPair(int q, int r) {
    float x;
    float z;
    coord_utils::axialToWorldPosition(q, r, x, z);
    return { x, z };
}
}



void Game::tickNavalCombat(float deltaTime) {
    std::vector<SailShip*> combatShips;
    for (auto& pair : entities) {
        SailShip* ship = dynamic_cast<SailShip*>(pair.second.get());
        if (ship && ship->isNavalCombatUnit()) combatShips.push_back(ship);
    }

    std::set<int> killedByShips;
    bool navalCampDirty = false;

    for (SailShip* ship : combatShips) {
        ship->setAttackCooldown(std::max(0.0f, ship->getAttackCooldown() - deltaTime));
        const EntityState shipSt = ship->getState();

        if (ship->getBoatType() == 1 && ship->getTargetCampId() >= 0) { 
            Camp* tgtCamp = nullptr;
            for (const auto& c : camps) {
                if (c->getCampId() == ship->getTargetCampId()) {
                    tgtCamp = c.get();
                    break;
                }
            }
            if (!tgtCamp) { 
                ship->setTargetCampId(-1); 
                ship->setNeedsNewRoute(true);
                continue; 
            }

            AxialCell berthCell;
            if (!water_utils::nearestWaterCell(generatedMapTiles, tgtCamp->getX(), tgtCamp->getZ(), berthCell)) {
                ship->setTargetCampId(-1);
                ship->setNeedsNewRoute(true);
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

                if (ship->getAttackCooldown() <= 0.0f) {
                    const float campX = tgtCamp->getX();
                    const float campZ = tgtCamp->getZ();
                    Troop* target = nullptr;
                    float bestTSq = (attackRange + 12.0f) * (attackRange + 12.0f);

                    for (auto& ep : entities) {
                        Troop* t = dynamic_cast<Troop*>(ep.second.get());
                        if (!t || !t->isAlive()) continue;
                        if (t->getOwnerId() == ship->getOwnerId()) continue;
                        const float tdx = t->getState().x - campX;
                        const float tdz = t->getState().z - campZ;
                        const float tSq = tdx * tdx + tdz * tdz;
                        if (tSq < bestTSq) { bestTSq = tSq; target = t; }
                    }

                    if (target) {
                        target->setHp(target->getHp() - ship->getDamage());
                        PacketTroopStatUpdate p;
                        p.id = target->getId();
                        p.statType = 1;
                        p.value = static_cast<float>(target->getHp());
                        network.broadcast(MessageType::S2C_TROOP_STAT_UPDATE, &p, sizeof(p));
                        if (!target->isAlive()) killedByShips.insert(target->getId());
                        ship->setAttackCooldown(1.0f / ship->getHitSpeed());
                    }
                }
            } else if (ship->getNeedsNewRoute()) {
                auto route = water_utils::findWaterRoute(generatedMapTiles, shipSt.x, shipSt.z, berthX, berthZ);
                if (route.size() >= 2) ship->setRoute(route, false);
                ship->setNeedsNewRoute(false);
            }

        } else {
            if (ship->getNeedsNewRoute()) {
                bool found = false;
                if (!camps.empty()) {
                    for (int i = 0; i < 10; i++) {
                        int r = rand() % camps.size();
                        Camp* randomCamp = camps[r].get();
                        
                        AxialCell randomWater;
                        if (water_utils::nearestWaterCell(generatedMapTiles, randomCamp->getX(), randomCamp->getZ(), randomWater)) {
                            const auto [wx, wz] = axialToWorldPair(randomWater.q, randomWater.r);
                            auto route = water_utils::findWaterRoute(generatedMapTiles, shipSt.x, shipSt.z, wx, wz);
                            if (route.size() >= 2) {
                                ship->setRoute(route, false);
                                found = true;
                                break;
                            }
                        }
                    }
                }
                
                if (!found) {
                    AxialCell randomWater;
                    for (int i = 0; i < 50; i++) {
                        float rx = shipSt.x + (-200.0f + (static_cast<float>(rand() % 400)));
                        float rz = shipSt.z + (-200.0f + (static_cast<float>(rand() % 400)));
                        if (water_utils::nearestWaterCell(generatedMapTiles, rx, rz, randomWater)) {
                            const auto [wx, wz] = axialToWorldPair(randomWater.q, randomWater.r);
                            auto route = water_utils::findWaterRoute(generatedMapTiles, shipSt.x, shipSt.z, wx, wz);
                            if (route.size() >= 2) {
                                ship->setRoute(route, false);
                                break;
                            }
                        }
                    }
                }
                ship->setNeedsNewRoute(false);
            }

            if (ship->getBoatType() == 0 && ship->getAttackCooldown() <= 0.0f) { 
                const float aoeRange = ship->getRange();
                bool didHit = false;
                for (auto& ep : entities) {
                    Troop* t = dynamic_cast<Troop*>(ep.second.get());
                    if (!t || !t->isAlive()) continue;
                    if (t->getOwnerId() == ship->getOwnerId()) continue;
                    const float tdx = t->getState().x - shipSt.x;
                    const float tdz = t->getState().z - shipSt.z;
                    if (tdx * tdx + tdz * tdz > aoeRange * aoeRange) continue;

                    t->setHp(t->getHp() - ship->getDamage());
                    PacketTroopStatUpdate p;
                    p.id = t->getId();
                    p.statType = 1;
                    p.value = static_cast<float>(t->getHp());
                    network.broadcast(MessageType::S2C_TROOP_STAT_UPDATE, &p, sizeof(p));
                    if (!t->isAlive()) killedByShips.insert(t->getId());
                    didHit = true;
                }
                if (didHit) ship->setAttackCooldown(1.0f / ship->getHitSpeed());
            }
        }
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
    if (!ship || ship->getBoatType() != 1) return; 
    if (ship->getOwnerId() != playerId) return;

    if (packet->targetCampId < 0) {
        ship->setTargetCampId(-1);
        ship->setNeedsNewRoute(true);
        ship->clearRoute();
        return;
    }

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
    if (boatType == 0 || boatType == 1) {
        ship->initNavalCombatStats();
        ship->setNeedsNewRoute(true);
    } else {
        if (route.size() >= 2) {
            ship->setRoute(route, pingPong);
        }
    }

    return ship;
}
