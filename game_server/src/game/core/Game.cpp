#include <cmath>
#include "game/core/Game.hpp"
#include "game/core/terrain/Terrain.hpp"
#include "game/core/World.hpp"
#include "game/entities/Troop.hpp"
#include "game/entities/troops/Viking.hpp"
#include "game/entities/troops/Support.hpp"
#include "game/entities/troops/Healer.hpp"
#include "game/camps/types/Port.hpp"
#include "game/entities/vehicles/SailShip.hpp"
#include "game/entities/TroopGroup.hpp"
#include "game/collision/HitboxData.hpp"
#include "game/utils/ModelUtils.hpp"
#include "game/utils/TroopGameUtils.hpp"
#include "net/Server.hpp"
#include <algorithm>
#include <cstring>
#include <iostream>
#include <cstdlib>
#include <set>
#include <queue>
#include <string>
#include <unordered_map>
#include <unordered_set>

namespace model_utils = game::model;

namespace {
constexpr float kBoatWaterY = 4.9f;
constexpr float kBoatScale = 9.0f;
constexpr float kWorldHexSize = 1.12f;

uint64_t axialKey(int q, int r) {
    return (static_cast<uint64_t>(static_cast<uint32_t>(q)) << 32) |
           static_cast<uint32_t>(r);
}

std::pair<float, float> axialToWorldLocal(int q, int r) {
    return { kWorldHexSize * std::sqrt(3.0f) * (static_cast<float>(q) + static_cast<float>(r) * 0.5f),
             kWorldHexSize * 1.5f * static_cast<float>(r) };
}

AxialCell worldToAxialLocal(float x, float z) {
    float r_f = z / (kWorldHexSize * 1.5f);
    float q_f = (x / (kWorldHexSize * std::sqrt(3.0f))) - r_f * 0.5f;

    float cubeY = -q_f - r_f;
    int rq = static_cast<int>(std::round(q_f));
    int ry = static_cast<int>(std::round(cubeY));
    int rr = static_cast<int>(std::round(r_f));

    float dq = std::abs(static_cast<float>(rq) - q_f);
    float dy = std::abs(static_cast<float>(ry) - cubeY);
    float dr = std::abs(static_cast<float>(rr) - r_f);

    if (dq > dy && dq > dr) rq = -ry - rr;
    else if (dy > dr) ry = -rq - rr;
    else rr = -rq - ry;

    return { rq, rr };
}

bool isWaterTile(const PacketMapTile& tile) {
    const std::string name = tile.mesh;
    return name == "hex_water" || name.find("river") != std::string::npos;
}

const char* boatModelForType(int boatType) {
    switch (boatType) {
        case 0: return "destroyer_boat.glb";
        case 1: return "frigates_boat.glb";
        case 2: return "transports_boat.glb";
        default: return nullptr;
    }
}

PacketTroopUpdate makeTroopUpdatePacket(Troop* troop) {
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
    return up;
}

bool nearestWaterCell(const std::vector<PacketMapTile>& tiles, float x, float z, AxialCell& out) {
    bool found = false;
    float best = 0.0f;
    for (const auto& tile : tiles) {
        if (!isWaterTile(tile)) continue;
        const auto [wx, wz] = axialToWorldLocal(tile.q, tile.r);
        const float dx = wx - x;
        const float dz = wz - z;
        const float distSq = dx * dx + dz * dz;
        if (!found || distSq < best) {
            found = true;
            best = distSq;
            out = { tile.q, tile.r };
        }
    }
    return found;
}

std::vector<std::pair<float, float>> findWaterRoute(
    const std::vector<PacketMapTile>& tiles,
    float startX,
    float startZ,
    float endX,
    float endZ
) {
    AxialCell start{};
    AxialCell end{};
    if (!nearestWaterCell(tiles, startX, startZ, start) ||
        !nearestWaterCell(tiles, endX, endZ, end)) {
        return {};
    }

    std::vector<AxialCell> cells;
    cells.reserve(tiles.size());
    std::unordered_map<uint64_t, int> indexByCell;
    indexByCell.reserve(tiles.size());
    for (const auto& tile : tiles) {
        if (!isWaterTile(tile)) continue;
        const int index = static_cast<int>(cells.size());
        cells.push_back({ tile.q, tile.r });
        indexByCell[axialKey(tile.q, tile.r)] = index;
    }

    auto startIt = indexByCell.find(axialKey(start.q, start.r));
    auto endIt = indexByCell.find(axialKey(end.q, end.r));
    if (startIt == indexByCell.end() || endIt == indexByCell.end()) return {};

    std::vector<int> parent(cells.size(), -1);
    std::queue<int> q;
    q.push(startIt->second);
    parent[startIt->second] = startIt->second;

    while (!q.empty()) {
        const int current = q.front();
        q.pop();
        if (current == endIt->second) break;

        const AxialCell cell = cells[current];
        for (const auto& dir : kAxialDirs) {
            auto nextIt = indexByCell.find(axialKey(cell.q + dir.q, cell.r + dir.r));
            if (nextIt == indexByCell.end()) continue;
            const int next = nextIt->second;
            if (parent[next] != -1) continue;
            parent[next] = current;
            q.push(next);
        }
    }

    if (parent[endIt->second] == -1) return {};

    std::vector<int> reversed;
    for (int at = endIt->second; at != parent[at]; at = parent[at]) {
        reversed.push_back(at);
    }
    reversed.push_back(startIt->second);
    std::reverse(reversed.begin(), reversed.end());

    std::vector<std::pair<float, float>> route;
    route.reserve(reversed.size());
    for (size_t i = 0; i < reversed.size(); ++i) {
        if (i != 0 && i + 1 != reversed.size() && (i % 3) != 0) continue;
        const AxialCell cell = cells[reversed[i]];
        route.push_back(axialToWorldLocal(cell.q, cell.r));
    }
    return route;
}
}


Game::Game(LobbyManager* manager, int id, int maxPlayers, int seed, int radius, int waterPercent, bool isCustom)
    : manager(manager), id(id), maxPlayers(maxPlayers),
      mapRadius(radius), mapWaterPercent(waterPercent), customLobby(isCustom),
      nextEntityId(1), nextCampId(0), isRunning(true),
      // initialise les systèmes avec des lambdas pour éviter les dépendances circulaires
      network(clients),
      players([this](MessageType type, const void* data, int size) {
          network.broadcast(type, data, size);
      }),
      chat([this](MessageType type, const void* data, int size) {
          network.broadcast(type, data, size);
      }),
      vr([this](MessageType type, const void* data, int size) {
          network.broadcast(type, data, size);
      }, [this](int clientSocket) {
          return players.getPlayerId(clientSocket);
      }),
      weather([this](MessageType type, const void* data, int size) {
          network.broadcast(type, data, size);
      }),
      time([this](MessageType type, const void* data, int size) {
          network.broadcast(type, data, size);
      }) {
    if (const char* ff = std::getenv("CLIMATIC_SAME_OWNER_COMBAT")) {
        allowSameOwnerCombat_ = (ff[0] == '1' && ff[1] == '\0')
            || (std::strcmp(ff, "true") == 0)
            || (std::strcmp(ff, "yes") == 0);
    }

    if (seed == -1) {
        const auto now = (long long)std::chrono::steady_clock::now().time_since_epoch().count();
        // génération d'une seed déterministe par lobby
        mapSeed = static_cast<int>((now ^ (static_cast<long long>(id) * 0x9e3779b97f4a7c15ULL)) & 0x7fffffff);
    } else {
        mapSeed = seed;
    }
    if (mapSeed == 0) mapSeed = 1;

    // instancie le générateur de terrain avec les réglages de la partie
    terrain::TerrainGenerator gen(mapSeed, mapRadius);
    // génère la géométrie (tuiles) avant de placer les objets du monde
    generatedMapTiles = gen.generate();

    // charge le reste du monde (arbres, camps, animaux) qui dépend du terrain
    World::loadDefault(*this);
    
    // lance le thread de tick faisant autorité
    gameLoopThread = std::thread(&Game::runAuthoritativeLoop, this);
}

Game::~Game() {
    isRunning = false;
    if (gameLoopThread.joinable()) {
        gameLoopThread.join();
    }
}

void Game::runAuthoritativeLoop() {
    try {
        auto lastTime = std::chrono::steady_clock::now();
        
        // boucle principale qui tourne à 60 FPS (16ms par frame)
        while (isRunning) {
            auto currentTime = std::chrono::steady_clock::now();
            float deltaTime = std::chrono::duration<float>(currentTime - lastTime).count();
            lastTime = currentTime;

            int winnerId = -1;
            {
                std::lock_guard<std::mutex> lock(mutex);
                
                // met à jour toutes les entités (mouvements, animations)
                onTick(deltaTime);
                
                // envoie les mouvements aux clients toutes les 15 frames
                network.incrementTickCounter();
                if (network.shouldBroadcast()) {
                    network.resetTickCounter();
                    network.flushPendingMoves(entities);
                }
                
                // vérifie si la partie doit s'arrêter (victoire ou abandon de tous les joueurs)
                winnerId = checkGameEnd();
            }
            
            // si la partie est finie (victoire ou plus aucun joueur), on demande au manager de la recréer
            if (winnerId != -1) {
                isRunning = false; // arrête la boucle de mise à jour
                manager->onGameEnd(id, winnerId);
                return; 
            }
            
            // met à jour la météo et le temps
            weather.tick(gameStarted);
            time.tick(deltaTime, gameStarted);
            
            // attend 16ms pour maintenir 60 FPS
            std::this_thread::sleep_for(std::chrono::milliseconds(16));
        }
    } catch (const std::exception& e) {
        std::cerr << "[GAME CRASH] Game #" << id << " crashed: " << e.what() << std::endl;
        isRunning = false;
    } catch (...) {
        std::cerr << "[GAME CRASH] Game #" << id << " crashed: Unknown error" << std::endl;
        isRunning = false;
    }
}

void Game::onTick(float deltaTime) {
    std::map<int, EntityState> previousTroopStates;
    std::map<int, EntityState> previousBoatStates;
    for (auto& pair : entities) {
        if (Troop* troop = dynamic_cast<Troop*>(pair.second.get())) {
            previousTroopStates[pair.first] = troop->getState();
        } else if (SailShip* ship = dynamic_cast<SailShip*>(pair.second.get())) {
            previousBoatStates[pair.first] = ship->getState();
        }
    }

    // tick de toutes les entités (mouvement, anim, etc)
    for (auto& pair : entities) {
        pair.second->onTick(deltaTime);
    }

    std::unordered_set<int> passengerTroopIds;
    for (auto& pair : entities) {
        SailShip* ship = dynamic_cast<SailShip*>(pair.second.get());
        if (!ship) continue;
        for (Troop* passenger : ship->getPassengers()) {
            if (passenger) passengerTroopIds.insert(passenger->getId());
        }
    }

    for (auto& pair : entities) {
        Troop* troop = dynamic_cast<Troop*>(pair.second.get());
        if (!troop || !troop->isAlive()) continue;
        if (passengerTroopIds.find(troop->getId()) != passengerTroopIds.end()) continue;
        EntityState st = troop->getState();
        float x = st.x;
        float z = st.z;
        const auto prevIt = previousTroopStates.find(troop->getId());
        const EntityState prev = prevIt != previousTroopStates.end() ? prevIt->second : st;

        if (isPositionWater(x, z)) {
            if (!isPositionWater(prev.x, prev.z)) {
                troop->freezeAt(prev.x, prev.y, prev.z);
            } else {
                snapPositionToLand(x, z);
                troop->freezeAt(x, st.y, z);
            }
            continue;
        }

        game::troop_utils::resolveTroopStaticCollisions(troop, entities);
    }

    // tick logique des troupes (attaque/soin/etc géré par les classes de troupes)
    for (auto& pair : entities) {
        SailShip* ship = dynamic_cast<SailShip*>(pair.second.get());
        if (!ship) continue;

        EntityState st = ship->getState();
        if (isPositionWater(st.x, st.z)) continue;

        const auto prevIt = previousBoatStates.find(ship->getId());
        const EntityState prev = prevIt != previousBoatStates.end() ? prevIt->second : st;
        if (isPositionWater(prev.x, prev.z)) {
            ship->freezeAt(prev.x, prev.y, prev.z);
        } else {
            float waterX = st.x;
            float waterZ = st.z;
            if (findNearestWaterPosition(st.x, st.z, waterX, waterZ)) {
                ship->freezeAt(waterX, st.y, waterZ);
            } else {
                ship->freezeAt(prev.x, prev.y, prev.z);
            }
        }
    }

    std::vector<int> transportShipsToRemove;
    for (auto& pair : entities) {
        SailShip* ship = dynamic_cast<SailShip*>(pair.second.get());
        if (!ship || !ship->hasTransportArrived()) continue;

        Camp* dest = getCampById(ship->getDestinationCampId());
        TroopGroup* transitGroup = findTroopGroupById(ship->getTransitGroupId());
        TroopGroup* destGroup = nullptr;
        int ownerId = 0;
        for (Troop* passenger : ship->getPassengers()) {
            if (passenger && passenger->isAlive()) {
                ownerId = passenger->getOwnerId();
                break;
            }
        }

        if (dest && ownerId > 0 && dest->getOwnerId() == ownerId) {
            destGroup = createTroopGroup(ownerId, dest->getCampId());
            dest->attachGroup(destGroup);
        }

        int slot = 0;
        for (Troop* passenger : ship->getPassengers()) {
            if (!passenger || !passenger->isAlive()) continue;

            if (transitGroup) {
                auto it = std::find(transitGroup->troops.begin(), transitGroup->troops.end(), passenger);
                if (it != transitGroup->troops.end()) transitGroup->troops.erase(it);
            }

            float targetX = dest ? dest->getX() : passenger->getState().x;
            float targetZ = dest ? dest->getZ() : passenger->getState().z;
            const float angle = static_cast<float>(slot++) * 2.39996323f;
            targetX += std::cos(angle) * 4.5f;
            targetZ += std::sin(angle) * 4.5f;
            snapPositionToLand(targetX, targetZ);

            const float targetY = dest ? dest->getY() : 0.0f;
            passenger->freezeAt(targetX, targetY, targetZ);
            passenger->setPendingDestinationCamp(-1);
            passenger->setPatrolAnchor(targetX, targetZ);

            if (destGroup) {
                destGroup->troops.push_back(passenger);
                passenger->setGroupId(destGroup->id);
                passenger->setCampId(dest->getCampId());
            } else {
                passenger->setGroupId(-1);
                passenger->setCampId(-1);
            }

            PacketTroopUpdate up = makeTroopUpdatePacket(passenger);
            network.broadcast(MessageType::S2C_TROOP_UPDATE, &up, sizeof(up));
        }

        destroyTroopGroupIfEmpty(transitGroup);
        transportShipsToRemove.push_back(ship->getId());
        ship->clearTransportArrived();
    }

    for (int shipId : transportShipsToRemove) {
        entities.erase(shipId);
        PacketEntityDelete ed;
        ed.id = shipId;
        network.broadcast(MessageType::S2C_ENTITY_DELETE, &ed, sizeof(ed));
    }

    if (!transportShipsToRemove.empty()) {
        for (int socket : clients) {
            network.sendCampEntities(socket, camps);
        }
    }

    std::vector<Troop*> troops;
    troops.reserve(entities.size());
    for (auto& pair : entities) {
        if (Troop* t = dynamic_cast<Troop*>(pair.second.get())) {
            if (passengerTroopIds.find(t->getId()) != passengerTroopIds.end()) continue;
            if (t->isAlive()) troops.push_back(t);
        }
    }

    Troop::CombatCallbacks cb;
    cb.onHpChanged = [this](Troop* troop) {
        PacketTroopStatUpdate p;
        p.id = troop->getId();
        p.statType = 1; // hp
        p.value = (float)troop->getHp();
        network.broadcast(MessageType::S2C_TROOP_STAT_UPDATE, &p, sizeof(p));
    };
    cb.onKilled = [this](Troop* troop) {
        const int id = troop->getId();
        removeTroopFromGroup(troop);
        entities.erase(id);

        PacketTroopDelete td;
        td.id = id;
        network.broadcast(MessageType::S2C_TROOP_DELETE, &td, sizeof(td));

        PacketEntityDelete ed;
        ed.id = id;
        network.broadcast(MessageType::S2C_ENTITY_DELETE, &ed, sizeof(ed));

        for (int socket : clients) {
            network.sendCampEntities(socket, camps);
        }
    };
    cb.onAnimChanged = [this](Troop* troop) {
        PacketEntityUpdate up;
        up.state = troop->getState();
        network.broadcast(MessageType::S2C_ENTITY_UPDATE, &up, sizeof(up));
        network.queueMove(troop);
    };

    for (Troop* t : troops) {
        t->onTick(*this, deltaTime, cb);
    }

    // séparation de collision entre troupes (évite le chevauchement fantôme)
    constexpr float TROOP_RADIUS = 0.72f;
    constexpr float MIN_DIST = TROOP_RADIUS * 2.0f;
    constexpr float MIN_DIST_SQ = MIN_DIST * MIN_DIST;
    for (int pass = 0; pass < 4; ++pass) {
        for (size_t i = 0; i < troops.size(); ++i) {
            for (size_t j = i + 1; j < troops.size(); ++j) {
                float dx = troops[j]->getState().x - troops[i]->getState().x;
                float dz = troops[j]->getState().z - troops[i]->getState().z;
                float distSq = dx * dx + dz * dz;
                if (distSq >= MIN_DIST_SQ) continue;

                float nx;
                float nz;
                float dist;
                float push;
                if (distSq <= 1e-8f) {
                    const unsigned salt = static_cast<unsigned>(troops[i]->getId() * 73856093u
                        ^ troops[j]->getId() * 19349663u);
                    const float angle = static_cast<float>(salt & 0xffffu) * (6.2831853f / 65535.0f);
                    nx = std::cos(angle);
                    nz = std::sin(angle);
                    dist = MIN_DIST;
                    push = MIN_DIST * 0.5f;
                } else {
                    dist = std::sqrt(distSq);
                    push = (MIN_DIST - dist) * 0.5f;
                    nx = dx / dist;
                    nz = dz / dist;
                }
                troops[i]->setPosition(
                    troops[i]->getState().x - nx * push,
                    troops[i]->getState().y,
                    troops[i]->getState().z - nz * push);
                troops[j]->setPosition(
                    troops[j]->getState().x + nx * push,
                    troops[j]->getState().y,
                    troops[j]->getState().z + nz * push);
            }
        }
    }

    std::vector<Troop*> aliveTroops;
    aliveTroops.reserve(entities.size());
    for (auto& pair : entities) {
        if (Troop* t = dynamic_cast<Troop*>(pair.second.get())) {
            if (t->isAlive()) aliveTroops.push_back(t);
        }
    }

    for (auto& camp : camps) {
        camp->onTick(deltaTime, aliveTroops);
    }

    aliveTroops.clear();
    for (auto& pair : entities) {
        if (Troop* t = dynamic_cast<Troop*>(pair.second.get())) {
            if (t->isAlive()) aliveTroops.push_back(t);
        }
    }

    // tick capture des camps (si des troupes ennemies sont présentes)
    for (Troop* troop : aliveTroops) {
        game::troop_utils::resolveTroopStaticCollisions(troop, entities);
    }

    bool campChanged = false;
    for (auto& camp : camps) {
        const float captureRadius = 15.0f;
        const float captureRadiusSq = captureRadius * captureRadius;
        const float captureSpeed = 0.25f; // 4 secondes pour capturer (0.25 * 4 = 1.0)
        
        const float cx = camp->getX();
        const float cz = camp->getZ();
        const int currentOwner = camp->getOwnerId();
        
        // compte les troupes de chaque joueur dans le rayon de capture
        std::map<int, int> playerTroopCount;
        for (Troop* t : aliveTroops) {
            if (!t->isAlive()) continue;
            const int owner = t->getOwnerId();
            if (owner == 0) continue;
            
            const float dx = t->getState().x - cx;
            const float dz = t->getState().z - cz;
            const float distSq = dx * dx + dz * dz;
            if (distSq > captureRadiusSq) continue;
            
            playerTroopCount[owner]++;
        }
        
        // détermine qui devrait capturer
        int capturingPlayer = 0;
        int maxCount = 0;
        for (const auto& pair : playerTroopCount) {
            if (pair.first != currentOwner && pair.second > maxCount) {
                capturingPlayer = pair.first;
                maxCount = pair.second;
            }
        }
        
        // si personne ne capture ou si le propriétaire a des troupes, reset
        if (capturingPlayer == 0 || (currentOwner != 0 && playerTroopCount[currentOwner] > 0)) {
            if (camp->getCaptureProgress() > 0.0f) {
                camp->setCaptureProgress(0.0f);
                camp->setCapturingPlayerId(0);
                campChanged = true;
            }
            continue;
        }
        
        // progression de la capture
        if (camp->getCapturingPlayerId() != capturingPlayer) {
            camp->setCapturingPlayerId(capturingPlayer);
            camp->setCaptureProgress(0.0f);
            campChanged = true;
        }
        
        float progress = camp->getCaptureProgress();
        progress += captureSpeed * deltaTime;
        
        if (progress >= 1.0f) {
            // capture complète
            camp->setOwnerId(capturingPlayer);
            camp->setCaptureProgress(0.0f);
            camp->setCapturingPlayerId(0);

            TroopGroup* capturedCampGroup = nullptr;
            for (Troop* t : aliveTroops) {
                if (!t->isAlive()) continue;
                if (t->getOwnerId() != capturingPlayer) continue;

                const EntityState st = t->getState();
                const float dx = st.x - cx;
                const float dz = st.z - cz;
                if (dx * dx + dz * dz > captureRadiusSq) continue;

                if (!capturedCampGroup) {
                    capturedCampGroup = createTroopGroup(capturingPlayer, camp->getCampId());
                    camp->attachGroup(capturedCampGroup);
                }

                removeTroopFromGroup(t);
                capturedCampGroup->troops.push_back(t);
                t->setGroupId(capturedCampGroup->id);
                t->setCampId(camp->getCampId());
                t->setPendingDestinationCamp(-1);
                t->setPatrolAnchor(st.x, st.z);
                t->freezeAt(st.x, st.y, st.z);

                PacketTroopUpdate up;
                up.troopState.id = t->getId();
                up.troopState.troopType = static_cast<int>(t->getTroopType());
                up.troopState.campId = t->getCampId();
                up.troopState.price = t->getPrice();
                up.troopState.hp = t->getHp();
                up.troopState.maxHp = t->getMaxHp();
                up.troopState.damage = t->getDamage();
                up.troopState.hitSpeed = t->getHitSpeed();
                up.troopState.buildTime = t->getBuildTime();
                up.troopState.walkSpeed = t->getWalkSpeed();
                up.troopState.range = t->getRange();
                network.broadcast(MessageType::S2C_TROOP_UPDATE, &up, sizeof(up));
            }

            campChanged = true;
        } else {
            camp->setCaptureProgress(progress);
            campChanged = true;
        }
    }
    
    // gère les revenus périodiques des joueurs
    handleIncome(deltaTime);
    
    if (campChanged) {
        // recalcule le contrôle territorial avant le broadcast pour que client et
        // serveur restent cohérents en un seul tick.
        updateRegionControl();
        for (int socket : clients) {
            network.sendCampEntities(socket, camps);
        }
    }
}

void Game::updateRegionControl() {
    for (Region& region : regions) {
        if (region.campIds.empty()) continue;

        // détermine si tous les camps de la region appartiennent au même joueur (>0)
        int sharedOwner = -1;
        for (int campId : region.campIds) {
            Camp* c = getCampById(campId);
            if (!c) { sharedOwner = 0; break; }
            const int owner = c->getOwnerId();
            if (owner == 0) { sharedOwner = 0; break; }
            if (sharedOwner == -1) sharedOwner = owner;
            else if (sharedOwner != owner) { sharedOwner = 0; break; }
        }
        const int newOwner = (sharedOwner > 0) ? sharedOwner : 0;

        if (newOwner == region.controllingPlayerId) continue;

        const int previousOwner = region.controllingPlayerId;
        region.controllingPlayerId = newOwner;

        // si la region vient d'être prise complètement, octroie le bonus d'unités au nouveau contrôleur
        if (newOwner != 0 && previousOwner != newOwner) {
            grantRegionUnitBonus(region, newOwner);
        }

        PacketRegionControl pkt;
        pkt.regionId = region.id;
        pkt.controllingPlayerId = newOwner;
        network.broadcast(MessageType::S2C_REGION_CONTROL, &pkt, sizeof(pkt));
    }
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
            troopPacket.troopState.id = troop->getId();
            troopPacket.troopState.troopType = static_cast<int>(troop->getTroopType());
            troopPacket.troopState.campId = troop->getCampId();
            troopPacket.troopState.price = troop->getPrice();
            troopPacket.troopState.hp = troop->getHp();
            troopPacket.troopState.maxHp = troop->getMaxHp();
            troopPacket.troopState.damage = troop->getDamage();
            troopPacket.troopState.hitSpeed = troop->getHitSpeed();
            troopPacket.troopState.buildTime = troop->getBuildTime();
            troopPacket.troopState.walkSpeed = troop->getWalkSpeed();
            troopPacket.troopState.range = troop->getRange();
            network.broadcast(MessageType::S2C_TROOP_CREATE, &troopPacket, sizeof(troopPacket));
        }
    }
}

void Game::handleIncome(float deltaTime) {
    // on ne donne de l'argent que si la partie a commencé
    if (!gameStarted) return;
    
    incomeTimer += deltaTime;
    // on distribue les revenus périodiquement (configuré dynamiquement)
    if (incomeTimer >= incomeInterval) {
        incomeTimer = 0.0f;
        
        // calcul des revenus pour chaque joueur (basé sur le nombre de camps possédés)
        std::map<int, int> playerCamps;
        for (const auto& camp : camps) {
            if (camp->getOwnerId() != 0) {
                playerCamps[camp->getOwnerId()]++;
            }
        }
        
        // bonus territorial : compte les camps présents dans une region intégralement contrôlée
        // par le joueur. ces camps rapportent un supplément (regionGoldBonusPerCamp).
        std::map<int, int> playerControlledRegionCamps;
        for (const Region& region : regions) {
            const int owner = region.controllingPlayerId;
            if (owner <= 0) continue;
            playerControlledRegionCamps[owner] += static_cast<int>(region.campIds.size());
        }

        for (auto& pair : players.getPlayers()) {
            int playerId = pair.first;
            int campCount = playerCamps[playerId];
            if (campCount > 0) {
                int income = campCount * goldPerCamp; // revenu de base par camp
                income += playerControlledRegionCamps[playerId] * regionGoldBonusPerCamp; // bonus region
                pair.second->setGold(pair.second->getGold() + income);

                PacketPlayerGoldUpdate p;
                p.playerId = playerId;
                p.gold = pair.second->getGold();
                network.broadcast(MessageType::S2C_PLAYER_GOLD_UPDATE, &p, sizeof(p));
            }
        }
    }
}

Camp* Game::getCampById(int campId) const {
    if (campId < 0) return nullptr;
    for (const auto& c : camps) {
        if (c->getCampId() == campId) return c.get();
    }
    return nullptr;
}

void Game::queryNearbyTroops(const Troop& self, float radius, std::vector<Troop*>& outAllies, std::vector<Troop*>& outEnemies) const {
    outAllies.clear();
    outEnemies.clear();
    if (radius <= 0.0f) return;
    const float rSq = radius * radius;

    const int owner = self.getOwnerId();

    const float ax = self.getState().x;
    const float az = self.getState().z;

    for (const auto& pair : entities) {
        Troop* other = dynamic_cast<Troop*>(pair.second.get());
        if (!other || other == &self) continue;
        if (!other->isAlive()) continue;

        const float dx = other->getState().x - ax;
        const float dz = other->getState().z - az;
        const float distSq = dx * dx + dz * dz;
        if (distSq > rSq) continue;

        const int otherOwner = other->getOwnerId();
        if (otherOwner == owner) {
            outAllies.push_back(other);
            if (allowSameOwnerCombat_) {
                outEnemies.push_back(other);
            }
        } else {
            outEnemies.push_back(other);
        }
    }
}

void Game::queueMove(Entity* entity) {
    // quand une entité bouge, on la met en file pour broadcast réseau
    network.queueMove(entity);
}

bool Game::addPlayer(int clientSocket) {
    int playerId;
    PacketLobbyJoined failPacket;
    failPacket.lobbyId = id;
    failPacket.success = false;
    failPacket.playerId = -1;
    failPacket.maxPlayers = maxPlayers;

    {
        std::lock_guard<std::mutex> lock(mutex);
        
        // vérifie que la partie n'a pas commencé
        if (gameStarted) {
            failPacket.reason = 2; // started
            Message::send(clientSocket, MessageType::S2C_LOBBY_JOINED, &failPacket, sizeof(failPacket));
            return false;
        }

        // vérifie que le joueur n'est pas déjà connecté
        if (players.hasPlayer(clientSocket)) {
            return false;
        }
        
        // vérifie qu'il reste de la place
        if ((int)clients.size() >= maxPlayers) {
            failPacket.reason = 1; // full
            Message::send(clientSocket, MessageType::S2C_LOBBY_JOINED, &failPacket, sizeof(failPacket));
            return false;
        }
        
        // ajoute le joueur
        clients.push_back(clientSocket);
        if (!players.addPlayer(clientSocket, playerId)) {
            clients.pop_back();
            return false;
        }
    }
    
    // envoie la confirmation au joueur
    PacketLobbyJoined packet;
    packet.lobbyId = id;
    packet.success = true;
    packet.playerId = playerId;
    packet.maxPlayers = maxPlayers;
    packet.reason = 0;
    Message::send(clientSocket, MessageType::S2C_LOBBY_JOINED, &packet, sizeof(packet));

    PacketMapConfig mapCfg;
    mapCfg.seed = mapSeed;
    mapCfg.radius = mapRadius;
    mapCfg.waterPercent = mapWaterPercent;
    Message::send(clientSocket, MessageType::S2C_MAP_CONFIG, &mapCfg, sizeof(mapCfg));

    if (!generatedMapTiles.empty()) {
        std::vector<const void*> packets;
        packets.reserve(generatedMapTiles.size());
        for (const auto& t : generatedMapTiles) packets.push_back(&t);
        Message::sendBatches(clientSocket, MessageType::S2C_MAP_TILE, packets, sizeof(PacketMapTile));
    }
    // envoie la configuration dynamique du jeu (prix, revenus, etc.)
    PacketGameConfig config;
    std::memcpy(config.troopPrices, troopPrices, sizeof(troopPrices));
    config.goldPerCamp = goldPerCamp;
    config.incomeInterval = incomeInterval;
    Message::send(clientSocket, MessageType::S2C_GAME_CONFIG, &config, sizeof(config));

    // envoie l'état complet du monde au nouveau joueur
    network.sendInitialState(clientSocket, entities, chat.getChatHistory(), vr.getVRPlayers());
    network.sendCampEntities(clientSocket, camps);
    // envoie la liste statique des regions (couleurs + camps rattachés) avant les premiers updates
    network.sendRegions(clientSocket, regions);

    // envoie la météo actuelle
    PacketWeatherChange wp;
    memset(&wp, 0, sizeof(wp));
    wp.weatherId = weather.getCurrentWeather();
    Message::send(clientSocket, MessageType::S2C_WEATHER_CHANGE, &wp, sizeof(wp));

    // envoie le temps actuel
    PacketTimeUpdate tp;
    tp.timeOfDay = time.getTimeOfDay();
    Message::send(clientSocket, MessageType::S2C_TIME_UPDATE, &tp, sizeof(tp));

    Message::send(clientSocket, MessageType::S2C_START_END, nullptr, 0);
    
    // démarre la partie automatiquement à 2 joueurs pour les lobbies normaux
    // (les lobbies custom sont filtrés à l'intérieur de checkAutoStart : lancement manuel par le créateur)
    checkAutoStart();
    
    // broadcaste la liste des joueurs
    broadcastPlayerList();

    return true;
}


void Game::removePlayer(int clientSocket) {
    int playerId = -1;
    {
        std::lock_guard<std::mutex> lock(mutex);

        auto it = std::find(clients.begin(), clients.end(), clientSocket);
        if (it != clients.end()) {
            clients.erase(it);

            bool removedEntity = false;
            int entityId = -1;
            players.removePlayer(clientSocket, playerId, removedEntity, entityId);

            if (removedEntity && entityId != -1) {
                entities.erase(entityId);
                PacketEntityDelete deletePacket;
                deletePacket.id = entityId;
                network.broadcast(MessageType::S2C_ENTITY_DELETE, &deletePacket, sizeof(deletePacket));
            }

            if (playerId != -1) {
                vr.removeVRPlayer(playerId);

                const char* envMode = std::getenv("ENV");
                const bool preserveOnDisconnect = envMode && std::strcmp(envMode, "dev") == 0;

                if (gameStarted && !preserveOnDisconnect) {
                    for (auto& camp : camps) {
                        if (camp->getOwnerId() == playerId) {
                            camp->setOwnerId(0);
                        }
                    }
                    // les regions du joueur déconnecté ne sont plus contrôlées
                    updateRegionControl();

                    std::vector<int> troopIdsToRemove;
                    for (auto& pair : entities) {
                        Troop* t = dynamic_cast<Troop*>(pair.second.get());
                        if (t && t->getOwnerId() == playerId) {
                            troopIdsToRemove.push_back(pair.first);
                        }
                    }
                    for (int tid : troopIdsToRemove) {
                        auto it2 = entities.find(tid);
                        if (it2 != entities.end()) {
                            Troop* t = dynamic_cast<Troop*>(it2->second.get());
                            if (t) removeTroopFromGroup(t);
                            entities.erase(it2);
                        }
                        PacketTroopDelete td;
                        td.id = tid;
                        network.broadcast(MessageType::S2C_TROOP_DELETE, &td, sizeof(td));
                        PacketEntityDelete ed;
                        ed.id = tid;
                        network.broadcast(MessageType::S2C_ENTITY_DELETE, &ed, sizeof(ed));
                    }

                    for (int socket : clients) {
                        network.sendCampEntities(socket, camps);
                    }
                }
            }
            
            // broadcaste la liste des joueurs mise à jour
            broadcastPlayerList();
        }
    }
}

bool Game::hasPlayer(int clientSocket) const {
    std::lock_guard<std::mutex> lock(mutex);
    return players.hasPlayer(clientSocket);
}

int Game::getPlayerId(int clientSocket) const {
    std::lock_guard<std::mutex> lock(mutex);
    return players.getPlayerId(clientSocket);
}



void Game::checkAutoStart() {
    std::lock_guard<std::mutex> lock(mutex);
    if (gameStarted) return;
    // les lobbies custom ne s'auto-lancent jamais : l'hôte clique manuellement sur START GAME
    if (customLobby) return;

    int playerCount = (int)clients.size();

    if (playerCount >= MIN_PLAYERS_TO_START && !countdownActive) {
        countdownActive = true;
        countdownDuration = COUNTDOWN_INITIAL_SECONDS;
        countdownStart = std::chrono::steady_clock::now();
        lastBroadcastedCountdown = -1;

        PacketLobbyCountdown pkt;
        pkt.secondsLeft = countdownDuration;
        network.broadcast(MessageType::S2C_LOBBY_COUNTDOWN, &pkt, sizeof(pkt));
    }

    if (countdownActive && playerCount >= COUNTDOWN_FAST_THRESHOLD) {
        auto elapsed = std::chrono::duration_cast<std::chrono::seconds>(
            std::chrono::steady_clock::now() - countdownStart).count();
        int remaining = countdownDuration - (int)elapsed;
        if (remaining > COUNTDOWN_FAST_SECONDS) {
            countdownDuration = COUNTDOWN_FAST_SECONDS;
            countdownStart = std::chrono::steady_clock::now();
            lastBroadcastedCountdown = -1;

            PacketLobbyCountdown pkt;
            pkt.secondsLeft = COUNTDOWN_FAST_SECONDS;
            network.broadcast(MessageType::S2C_LOBBY_COUNTDOWN, &pkt, sizeof(pkt));
        }
    }
}

void Game::startGame() {
    if (gameStarted) return;
    
    PacketGameStart packet;
    packet.dummy = 0;
    
    network.broadcast(MessageType::S2C_GAME_START, &packet, sizeof(packet));
    
    onGameStarted();
}

void Game::onGameStarted() {
    gameStarted = true;
    gameStartTime = std::chrono::steady_clock::now();
    
    for (int socket : clients) {
        int playerId = players.getPlayerId(socket);
        if (playerId > 0) {
            playerToUserId[playerId] = manager->getServer()->getAuth()->getUserId(socket);
        }
    }
    
    // attribue un camp à chaque joueur et initialise leur or
    players.assignCampsToPlayers(camps);

    // recalcule l'état initial des regions à partir des assignations de départ
    updateRegionControl();

    // informe tous les clients de qui possède quel camp
    for (int socket : clients) {
        network.sendCampEntities(socket, camps);
    }
}


void Game::updateCountdown() {
    if (!countdownActive || gameStarted) return;

    int playerCount = (int)clients.size();

    if (playerCount < MIN_PLAYERS_TO_START) {
        countdownActive = false;
        lastBroadcastedCountdown = -1;
        PacketLobbyCountdown pkt;
        pkt.secondsLeft = -1;
        network.broadcast(MessageType::S2C_LOBBY_COUNTDOWN, &pkt, sizeof(pkt));
        return;
    }

    auto elapsed = std::chrono::duration_cast<std::chrono::seconds>(
        std::chrono::steady_clock::now() - countdownStart).count();
    int remaining = countdownDuration - (int)elapsed;

    if (remaining <= 0) {
        countdownActive = false;
        startGame();
        return;
    }

    if (remaining != lastBroadcastedCountdown) {
        lastBroadcastedCountdown = remaining;
        PacketLobbyCountdown pkt;
        pkt.secondsLeft = remaining;
        network.broadcast(MessageType::S2C_LOBBY_COUNTDOWN, &pkt, sizeof(pkt));
    }
}

void Game::endGameWithReason(int winnerId, int reason) {
    PacketGameEnd packet;
    packet.winnerId = winnerId;
    packet.reason = reason;
    network.broadcast(MessageType::S2C_GAME_END, &packet, sizeof(packet));
    
    if (gameStarted) {
        auto now = std::chrono::steady_clock::now();
        int durationSeconds = std::chrono::duration_cast<std::chrono::seconds>(now - gameStartTime).count();
        
        std::vector<std::pair<int, std::string>> matchPlayers;
        for (const auto& pair : playerToUserId) {
            int playerId = pair.first;
            int userId = pair.second;
            if (userId > 0) {
                // If there's a winnerId > 0, compare with it. If it's a draw/abandon (winnerId=0), they all lose or whatever logic is wanted.
                // Assuming reason=2 means all abandoned or something, draw. For ranked we just put "loss" if not winner.
                std::string res = (playerId == winnerId) ? "win" : "loss";
                matchPlayers.push_back({userId, res});
            }
        }
        
        manager->getServer()->reportMatchResult(durationSeconds, "ranked", matchPlayers);
    }
}

void Game::onVRPositionReceive(int clientSocket, PacketVRPosition* position) {
    std::lock_guard<std::mutex> lock(mutex);
    vr.onVRPositionReceive(clientSocket, position);
}

void Game::onChatReceive(int clientSocket, const char* message) {
    std::lock_guard<std::mutex> lock(mutex);
    chat.onChatReceive(clientSocket, message);
}

void Game::onCampInteract(int clientSocket, PacketCampInteract* packet) {
    std::lock_guard<std::mutex> lock(mutex);
    
    if (!players.hasPlayer(clientSocket)) return;
    int playerId = players.getPlayerId(clientSocket);
    
    auto it = std::find_if(camps.begin(), camps.end(), [packet](const std::unique_ptr<Camp>& camp) {
        return camp->getCampId() == packet->campId;
    });
    
    if (it != camps.end()) {
        Camp* camp = it->get();
        
        int campOwner = camp->getOwnerId();
        if (campOwner != playerId) {
            return;
        }

        // vérifie si le joueur a assez d'or pour spawn la troupe
        if (packet->actionType == 1) { // 1 = spawn troop
            Player* p = players.getPlayer(playerId);
            if (!p) return;

            // récupère le prix depuis la config dynamique (TroopType 0..6)
            int troopIdx = packet->troopType;
            int price = 0;
            if (troopIdx >= 0 && troopIdx < 7) {
                price = troopPrices[troopIdx];
            } else {
                return; // type inconnu
            }
            
            if (p->getGold() < price) {
                return; // pas assez d'or
            }
            
            p->setGold(p->getGold() - price);
            
            PacketPlayerGoldUpdate gp;
            gp.playerId = playerId;
            gp.gold = p->getGold();
            network.broadcast(MessageType::S2C_PLAYER_GOLD_UPDATE, &gp, sizeof(gp));
        }
        
        int entityIdBefore = nextEntityId;
        
        camp->onInteract(packet->actionType, packet->troopType);
        
        // envoie les nouvelles entités créées à tous les clients
        std::vector<Troop*> newlyCreatedTroops;
        for (auto& entityPair : entities) {
            if (entityPair.first >= entityIdBefore) {
                Troop* troop = dynamic_cast<Troop*>(entityPair.second.get());
                if (troop) {
                    // rattache la troupe au camp
                    troop->setCampId(camp->getCampId());
                    // propriétaire logique (pour le combat), même si le camp est neutre
                    troop->setOwnerId(playerId);
                    newlyCreatedTroops.push_back(troop);
                    
                    PacketTroopCreate troopPacket;
                    troopPacket.entityState = troop->getState();
                    troopPacket.troopState.id = troop->getId();
                    troopPacket.troopState.troopType = static_cast<int>(troop->getTroopType());
                    troopPacket.troopState.campId = troop->getCampId();
                    troopPacket.troopState.price = troop->getPrice();
                    troopPacket.troopState.hp = troop->getHp();
                    troopPacket.troopState.maxHp = troop->getMaxHp();
                    troopPacket.troopState.damage = troop->getDamage();
                    troopPacket.troopState.hitSpeed = troop->getHitSpeed();
                    troopPacket.troopState.buildTime = troop->getBuildTime();
                    troopPacket.troopState.walkSpeed = troop->getWalkSpeed();
                    troopPacket.troopState.range = troop->getRange();
                    network.broadcast(MessageType::S2C_TROOP_CREATE, &troopPacket, sizeof(troopPacket));
                } else {
                    PacketEntityCreate createPacket;
                    createPacket.state = entityPair.second->getState();
                    network.broadcast(MessageType::S2C_ENTITY_CREATE, &createPacket, sizeof(createPacket));
                }
            }
        }

        if (!newlyCreatedTroops.empty()) {
            TroopGroup* group = createTroopGroup(playerId, camp->getCampId());
            camp->attachGroup(group);
            for (Troop* t : newlyCreatedTroops) {
                group->troops.push_back(t);
                t->setGroupId(group->id);
            }
        }
        
        for (int socket : clients) {
            network.sendCampEntities(socket, camps);
        }
    }
}

TroopGroup* Game::createTroopGroup(int ownerId, int attachedCampId) {
    auto g = std::make_unique<TroopGroup>();
    g->id = nextTroopGroupId++;
    g->ownerId = ownerId;
    g->attachedCampId = attachedCampId;
    TroopGroup* ptr = g.get();
    troopGroups.push_back(std::move(g));
    return ptr;
}

TroopGroup* Game::findTroopGroupById(int groupId) {
    for (auto& g : troopGroups) {
        if (g && g->id == groupId) return g.get();
    }
    return nullptr;
}

void Game::destroyTroopGroupIfEmpty(TroopGroup* group) {
    if (!group || !group->empty()) return;

    // détache le groupe de tous les camps
    for (auto& c : camps) {
        c->detachGroup(group);
    }

    // retire le groupe du stockage
    troopGroups.erase(
        std::remove_if(troopGroups.begin(), troopGroups.end(), [group](const std::unique_ptr<TroopGroup>& g) {
            return g.get() == group;
        }),
        troopGroups.end()
    );
}

void Game::removeTroopFromGroup(Troop* troop) {
    if (!troop) return;
    const int gid = troop->getGroupId();
    if (gid < 0) return;

    TroopGroup* g = findTroopGroupById(gid);
    if (!g) {
        troop->setGroupId(-1);
        return;
    }

    auto it = std::find(g->troops.begin(), g->troops.end(), troop);
    if (it != g->troops.end()) g->troops.erase(it);
    troop->setGroupId(-1);
    destroyTroopGroupIfEmpty(g);
}

Entity* Game::spawnTroop(float x, float y, float z, int troopType) {
    snapPositionToLand(x, z);

    switch (static_cast<TroopType>(troopType)) {
        case TroopType::VIKING:
            return createMovingEntity<Viking>(x, y, z);
        case TroopType::SUPPORT:
            return createMovingEntity<Support>(x, y, z);
        case TroopType::HEALER:
            return createMovingEntity<Healer>(x, y, z);
        case TroopType::ARCHER:
            return createMovingEntity<Archer>(x, y, z);
        case TroopType::TANK:
            return createMovingEntity<Tank>(x, y, z);
        case TroopType::ANTI_ARMOR:
            return createMovingEntity<AntiArmor>(x, y, z);
        case TroopType::MORTER:
            return createMovingEntity<Morter>(x, y, z);
        default:
            return createMovingEntity<Viking>(x, y, z);
    }
}

Entity* Game::spawnBoatFromPort(int portCampId, int destinationPortCampId, int boatType, bool pingPong) {
    const char* model = boatModelForType(boatType);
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
        route = findWaterRoute(generatedMapTiles, startX, startZ, targetPort->getBerthX(), targetPort->getBerthZ());
    }

    if (route.size() < 2) {
        if (destinationPortCampId >= 0) return nullptr;
        AxialCell startCell{};
        if (nearestWaterCell(generatedMapTiles, startX, startZ, startCell)) {
            route.push_back(axialToWorldLocal(startCell.q, startCell.r));
            for (const auto& dir : kAxialDirs) {
                const auto [wx, wz] = axialToWorldLocal(startCell.q + dir.q * 4, startCell.r + dir.r * 4);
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

    if (route.size() >= 2) {
        ship->setRoute(route, pingPong);
    }

    return ship;
}

bool Game::isPositionWater(float x, float z) const {
    using namespace terrain::cst;
    
    float r_f = z / (kHexSize * 1.5f);
    float q_f = (x / (kHexSize * std::sqrt(3.0f))) - r_f * 0.5f;
    
    float x_c = q_f;
    float z_c = r_f;
    float y_c = -x_c - z_c;
    
    int rx = static_cast<int>(std::round(x_c));
    int ry = static_cast<int>(std::round(y_c));
    int rz = static_cast<int>(std::round(z_c));
    
    float dx = std::abs(static_cast<float>(rx) - x_c);
    float dy = std::abs(static_cast<float>(ry) - y_c);
    float dz = std::abs(static_cast<float>(rz) - z_c);
    
    if (dx > dy && dx > dz) rx = -ry - rz;
    else if (dy > dz) ry = -rx - rz;
    else rz = -rx - ry;
    
    int q = rx;
    int r = rz;
    
    // 3. Recherche de la tuile correspondante
    for (const auto& t : generatedMapTiles) {
        if (t.q == q && t.r == r) {
            std::string name = t.mesh;
            return model_utils::modelIsWaterLike(name);
        }
    }

    // Les tuiles de camp sont retirées de generatedMapTiles et recréées comme
    // entités statiques. Elles doivent quand même compter comme terrain valide.
    constexpr float kStaticTileRadiusSq = 1.35f * 1.35f;
    for (const auto& pair : entities) {
        const Entity* entity = pair.second.get();
        if (!entity) continue;

        EntityState state = entity->getState();
        if (!model_utils::isTerrainTileModel(state.modelPath)) continue;

        const float dx = x - state.x;
        const float dz = z - state.z;
        if (dx * dx + dz * dz <= kStaticTileRadiusSq) {
            return model_utils::modelIsWaterLike(state.modelPath);
        }
    }
    
    return true; 
}

void Game::snapPositionToLand(float& x, float& z) const {
    if (!isPositionWater(x, z)) return;
    bool found = false;
    for (float radius = 1.0f; radius <= 5.0f && !found; radius += 1.0f) {
        for (float angle = 0.0f; angle < 6.28f && !found; angle += 0.78f) {
            float tx = x + std::cos(angle) * radius;
            float tz = z + std::sin(angle) * radius;
            if (!isPositionWater(tx, tz)) {
                x = tx;
                z = tz;
                found = true;
            }
        }
    }
}

bool Game::findNearestWaterPosition(float x, float z, float& outX, float& outZ) const {
    AxialCell waterCell{};
    if (!nearestWaterCell(generatedMapTiles, x, z, waterCell)) return false;
    const auto [wx, wz] = axialToWorldLocal(waterCell.q, waterCell.r);
    outX = wx;
    outZ = wz;
    return true;
}

void Game::removeEntity(Entity* entity) {
    if (!entity) return;
    
    int eid = entity->getId();
    entities.erase(eid);
    
    PacketEntityDelete deletePacket;
    deletePacket.id = eid;
    network.broadcast(MessageType::S2C_ENTITY_DELETE, &deletePacket, sizeof(deletePacket));
}

void Game::applyCampDamage(Troop* target, int damage) {
    if (!target || !target->isAlive()) return;
    if (damage <= 0) return;

    target->setHp(target->getHp() - damage);

    PacketTroopStatUpdate stat;
    stat.id = target->getId();
    stat.statType = 1; // hp
    stat.value = static_cast<float>(target->getHp());
    network.broadcast(MessageType::S2C_TROOP_STAT_UPDATE, &stat, sizeof(stat));

    if (target->getHp() > 0) return;

    const int id = target->getId();
    removeTroopFromGroup(target);
    entities.erase(id);

    PacketTroopDelete td;
    td.id = id;
    network.broadcast(MessageType::S2C_TROOP_DELETE, &td, sizeof(td));

    PacketEntityDelete ed;
    ed.id = id;
    network.broadcast(MessageType::S2C_ENTITY_DELETE, &ed, sizeof(ed));

    for (int socket : clients) {
        network.sendCampEntities(socket, camps);
    }
}

void Game::spawnWorldEffect(int effectId, int entityId, float x, float y, float z, float duration) {
    PacketEffectCreate p;
    p.effectId = effectId;
    p.entityId = entityId;
    p.x = x;
    p.y = y;
    p.z = z;
    p.duration = duration;
    network.broadcast(MessageType::S2C_EFFECT_CREATE, &p, sizeof(p));
}


Entity* Game::createStaticEntity(float x, float y, float z, 
                                  float rotX, float rotY, float rotZ, 
                                  float scale, int animId, const std::string& model) {
    Entity* entity = createEntityInternal<Entity>(x, y, z, rotX, rotY, rotZ, scale, animId, model);
    float approxHalfX = 0.0f;
    float approxHalfY = 0.0f;
    float approxHalfZ = 0.0f;
    const bool hasApproxCollision = model_utils::getApproxStaticCollisionBounds(model, scale, approxHalfX, approxHalfY, approxHalfZ);
    const bool isTerrainTile = model_utils::isTerrainTileModel(model);
    
    // calcul de la collision (ignore les objets décoratifs)
    // Terrain tiles are walkable; water blocking is handled from the generated map.
    bool isDecorative = (isTerrainTile ||
                         model.find("Vegetations") != std::string::npos ||
                         model.find("Flowers") != std::string::npos ||
                         model.find("Grass") != std::string::npos ||
                         model.find("Campfire") != std::string::npos ||
                         model.find("Camp fire") != std::string::npos ||
                         model.find("campfire") != std::string::npos ||
                         model.find("arbalet") != std::string::npos ||
                         model == "Boat.glb" ||
                         model == "Ship.glb" ||
                         model == "Shipping Port.glb" ||
                         model.find("lamp") != std::string::npos ||
                         model.find("KayKit_Medieval") != std::string::npos);

    entity->setCollision(false);

    // récupère la hitbox depuis hitbox data (skip pour les décoratifs sans hitbox)
    if (hasApproxCollision) {
        entity->setCollision(true);
        entity->setBoundingBox(approxHalfX, approxHalfY, approxHalfZ);
    } else if (!isDecorative) {
        try {
            int targetAnim = (animId < 0) ? 0 : animId;
            const AnimHitbox& hb = getHitbox(model, targetAnim);
            entity->setBoundingBox(hb.halfX * scale, hb.halfY * scale, hb.halfZ * scale);
            entity->setCollision(true);
        } catch (const std::exception& e) {
            throw std::runtime_error("critical error: unknown model in hitboxdata: " + model);
        }
    }
    
    return entity;
}


int Game::checkGameEnd() {
    if (!gameStarted) {
        updateCountdown();
        return -1;
    }

    if (clients.empty()) {
        endGameWithReason(0, 2);
        return 0;
    }

    std::set<int> playersWithCamps;
    int totalNonNeutralCamps = 0;
    std::map<int, int> campCountPerPlayer;

    for (const auto& camp : camps) {
        int owner = camp->getOwnerId();
        if (owner == 0) continue;
        totalNonNeutralCamps++;
        playersWithCamps.insert(owner);
        campCountPerPlayer[owner]++;
    }

    std::set<int> activePlayers;
    for (int socket : clients) {
        int pid = players.getPlayerId(socket);
        if (pid > 0) activePlayers.insert(pid);
    }

    if (totalNonNeutralCamps > 0 && playersWithCamps.size() == 1) {
        int winnerId = *playersWithCamps.begin();
        bool winnerIsConnected = activePlayers.find(winnerId) != activePlayers.end();
        if (winnerIsConnected) {
            endGameWithReason(winnerId, 0);
            return winnerId;
        }
    }

    if ((int)clients.size() == 1) {
        int lastPlayerId = players.getPlayerId(clients[0]);
        if (lastPlayerId > 0) {
            endGameWithReason(lastPlayerId, 2);
            return lastPlayerId;
        }
    }

    return -1;
}

void Game::broadcastPlayerList() {
    PacketLobbyPlayers packet;
    int count = 0;
    
    for (int socket : clients) {
        if (count >= 10) break;
        packet.players[count].id = players.getPlayerId(socket);
        std::string pseudo = manager->getServer()->getAuth()->getPseudo(socket);
        std::strncpy(packet.players[count].pseudo, pseudo.c_str(), 31);
        packet.players[count].pseudo[31] = '\0';
        count++;
    }
    
    packet.count = count;
    network.broadcast(MessageType::S2C_LOBBY_PLAYERS, &packet, 4 + (count * 36));
}
