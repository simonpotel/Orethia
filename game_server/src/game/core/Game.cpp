#include <cmath>
#include "ai/AI.hpp"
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
#include "game/utils/WaterUtils.hpp"
#include "game/skills/Bloodlust.hpp"
#include "game/skills/Bonebreaker.hpp"
#include "game/skills/Bulwark.hpp"
#include "game/skills/Hailstorm.hpp"
#include "game/skills/Runemend.hpp"
#include "game/skills/Siegefall.hpp"
#include "game/skills/Warhorn.hpp"
#include "net/Server.hpp"
#include <algorithm>
#include <limits>
#include <cstring>
#include <iostream>
#include <cstdlib>
#include <set>
#include <string>
#include <unordered_set>

namespace model_utils = game::model;
namespace water_utils = game::water;
namespace troop_utils = game::troop_utils;

namespace {
constexpr float kTroopDeathDespawnSeconds = 5.0f;
}

Game::Game(LobbyManager* manager, int id, int maxPlayers, int seed, int radius, int islandCount, bool isCustom, int aiCount, int aiDifficulty, const std::vector<int>& biomePercents, bool isRanked)
    : manager(manager), id(id), maxPlayers(maxPlayers),
      mapRadius(radius), mapIslandCount(islandCount), customLobby(isCustom), rankedMatch(isRanked),
      customBiomePercents(biomePercents),
      nextEntityId(1), nextCampId(0), isRunning(true),
      // initialise les systèmes avec des lambdas pour éviter les dépendances circulaires
      network(clients),
      players([this](MessageType type, const void* data, int size) {
          network.broadcast(type, data, size);
      }),
      chat([this](MessageType type, const void* data, int size) {
          network.broadcast(type, data, size);
      }, [this](int clientSocket) -> std::string {
          const int playerId = players.getPlayerId(clientSocket);
          if (const Player* player = players.getPlayer(playerId)) {
              return player->getPseudo();
          }
          if (this->manager && this->manager->getServer() && this->manager->getServer()->getAuth()) {
              const std::string authPseudo = this->manager->getServer()->getAuth()->getPseudo(clientSocket);
              if (!authPseudo.empty() && authPseudo != "Unknown") return authPseudo;
          }
          return {};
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
    registerSkills();

    configuredAICount = std::max(0, std::min(aiCount, std::max(0, maxPlayers - 1)));
    configuredAIDifficulty = std::max(0, std::min(aiDifficulty, 2));
    if (configuredAICount > 0) {
        aiManager = std::make_unique<ai::AI>(configuredAICount, configuredAIDifficulty);
    }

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
    if (customLobby && !customBiomePercents.empty()) {
        terrain::TerrainGenerator gen(mapSeed, mapRadius, mapIslandCount, customBiomePercents);
        generatedMapTiles = gen.generate();
    } else {
        terrain::TerrainGenerator gen(mapSeed, mapRadius);
        generatedMapTiles = gen.generate();
    }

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
        auto lastPerfLog = std::chrono::steady_clock::now();
        int slowTicks = 0;
        int verySlowTicks = 0;
        float maxTickMs = 0.0f;
        
        // boucle principale qui tourne à 60 FPS (16ms par frame)
        while (isRunning) {
            auto currentTime = std::chrono::steady_clock::now();
            float deltaTime = std::chrono::duration<float>(currentTime - lastTime).count();
            lastTime = currentTime;

            int winnerId = -1;
            const auto tickStart = std::chrono::steady_clock::now();
            size_t entityCountForLog = 0;
            size_t clientCountForLog = 0;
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
                entityCountForLog = entities.size();
                clientCountForLog = clients.size();
            }
            const auto tickEnd = std::chrono::steady_clock::now();
            const float tickMs = std::chrono::duration<float, std::milli>(tickEnd - tickStart).count();
            maxTickMs = std::max(maxTickMs, tickMs);
            if (tickMs >= 16.0f) slowTicks++;
            if (tickMs >= 50.0f) {
                verySlowTicks++;
                std::cout << "[GAME_PERF] slow authoritative tick game=" << id
                          << " ms=" << tickMs
                          << " entities=" << entityCountForLog
                          << " clients=" << clientCountForLog
                          << std::endl;
            }
            
            // si la partie est finie (victoire ou plus aucun joueur), on demande au manager de la recréer
            if (winnerId != -1) {
                isRunning = false; // arrête la boucle de mise à jour
                manager->onGameEnd(id, winnerId);
                return; 
            }
            
            // met à jour la météo et le temps
            time.tick(deltaTime, gameStarted);
            weather.tick(gameStarted, time.getTimeOfDay());

            if (std::chrono::duration_cast<std::chrono::seconds>(tickEnd - lastPerfLog).count() >= 5) {
                if (slowTicks > 0 || verySlowTicks > 0) {
                    std::cout << "[GAME_PERF] summary game=" << id
                              << " slowTicks=" << slowTicks
                              << " verySlowTicks=" << verySlowTicks
                              << " maxMs=" << maxTickMs
                              << " entities=" << entityCountForLog
                              << " clients=" << clientCountForLog
                              << std::endl;
                }
                slowTicks = 0;
                verySlowTicks = 0;
                maxTickMs = 0.0f;
                lastPerfLog = tickEnd;
            }
            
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
    std::vector<int> deathsToDelete;
    for (auto& pair : pendingTroopDeaths) {
        pair.second -= deltaTime;
        if (pair.second <= 0.0f) {
            deathsToDelete.push_back(pair.first);
        }
    }
    for (int troopId : deathsToDelete) {
        pendingTroopDeaths.erase(troopId);
        deleteTroopNow(troopId);
    }

    std::map<int, EntityState> previousTroopStates;
    std::map<int, EntityState> previousBoatStates;
    for (auto& pair : entities) {
        if (Troop* troop = dynamic_cast<Troop*>(pair.second.get())) {
            previousTroopStates[pair.first] = troop->getState();
        } else if (SailShip* ship = dynamic_cast<SailShip*>(pair.second.get())) {
            previousBoatStates[pair.first] = ship->getState();
        }
    }

    for (auto& pPair : playerSkillCooldowns) {
        for (auto& sPair : pPair.second) {
            if (sPair.second > 0) {
                sPair.second -= deltaTime;
                if (sPair.second < 0) sPair.second = 0;
            }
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


    auto keepTroopOnLand = [&](Troop* troop) {
        if (!troop || !troop->isAlive()) return;

        const EntityState st = troop->getState();
        const auto prevIt = previousTroopStates.find(troop->getId());

        if (!isPositionWater(st.x, st.z)) return;

        float x = st.x;
        float z = st.z;
        snapPositionToLand(x, z);
        if (!isPositionWater(x, z)) {
            troop->freezeAt(x, st.y, z);
            return;
        }

        if (prevIt != previousTroopStates.end()) {
            const EntityState& prev = prevIt->second;
            if (!isPositionWater(prev.x, prev.z)) {
                troop->freezeAt(prev.x, prev.y, prev.z);
            }
        }
    };

    for (auto& pair : entities) {
        Troop* troop = dynamic_cast<Troop*>(pair.second.get());
        if (!troop || !troop->isAlive()) continue;
        if (passengerTroopIds.find(troop->getId()) != passengerTroopIds.end()) continue;
        EntityState st = troop->getState();
        float x = st.x;
        float z = st.z;

        if (isPositionWater(x, z)) {
            keepTroopOnLand(troop);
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
        beginTroopDeath(troop);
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
            // troupe en forçage : elle traverse les autres, pas de séparation.
            if (troops[i]->isNavForceThrough()) continue;
            for (size_t j = i + 1; j < troops.size(); ++j) {
                if (troops[j]->isNavForceThrough()) continue;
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

    for (Troop* troop : troops) {
        if (!troop->isAlive()) continue;
        if (passengerTroopIds.find(troop->getId()) != passengerTroopIds.end()) continue;
        game::troop_utils::resolveTroopStaticCollisions(troop, entities);
    }

    for (Troop* troop : troops) {
        keepTroopOnLand(troop);
    }

    std::vector<Troop*> aliveTroops;
    aliveTroops.reserve(entities.size());
    for (auto& pair : entities) {
        if (Troop* t = dynamic_cast<Troop*>(pair.second.get())) {
            if (passengerTroopIds.find(t->getId()) != passengerTroopIds.end()) continue;
            if (t->isAlive()) aliveTroops.push_back(t);
        }
    }

    std::set<int> recruitmentDirtyCampIds;
    for (auto& camp : camps) {
        const bool hadRecruitmentCooldown = camp->getRecruitmentCooldownRemaining() > 0.0f;
        camp->onTick(deltaTime, aliveTroops);
        const bool hasRecruitmentCooldown = camp->getRecruitmentCooldownRemaining() > 0.0f;
        if (hadRecruitmentCooldown != hasRecruitmentCooldown) {
            recruitmentDirtyCampIds.insert(camp->getCampId());
        }
    }

    aliveTroops.clear();
    for (auto& pair : entities) {
        if (Troop* t = dynamic_cast<Troop*>(pair.second.get())) {
            if (passengerTroopIds.find(t->getId()) != passengerTroopIds.end()) continue;
            if (t->isAlive()) aliveTroops.push_back(t);
        }
    }

    // tick capture des camps (si des troupes ennemies sont présentes)
    for (Troop* troop : aliveTroops) {
        game::troop_utils::resolveTroopStaticCollisions(troop, entities);
        keepTroopOnLand(troop);
    }

    constexpr float kCaptureBroadcastInterval = 0.10f;
    campCaptureBroadcastAccum += deltaTime;
    bool campChanged = false;
    bool forceCampBroadcast = false;
    std::set<int> dirtyCampIds;
    for (auto& camp : camps) {
        const float captureRadius = 15.0f;
        const float captureRadiusSq = captureRadius * captureRadius;
        const float captureSpeed = 0.25f; // 4 secondes pour capturer (0.25 * 4 = 1.0)
        const float cx = camp->getX();
        const float cz = camp->getZ();
        int currentOwner = camp->getOwnerId();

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
        // La capture n'est possible que si exactement un joueur est présent ET que ce n'est pas le propriétaire
        // Cela gère naturellement le cas contesté (plusieurs joueurs) et le cas défendu (le propriétaire est là)
        if (playerTroopCount.size() == 1) {
            int uniquePlayer = playerTroopCount.begin()->first;
            if (uniquePlayer != currentOwner) {
                capturingPlayer = uniquePlayer;
            }
        }
        
        // si personne ne capture (contestation, défense, ou vide), reset
        if (capturingPlayer == 0) {
            if (camp->getCaptureProgress() > 0.0f) {
                camp->setCaptureProgress(0.0f);
                camp->setCapturingPlayerId(0);
                campChanged = true;
                forceCampBroadcast = true;
                dirtyCampIds.insert(camp->getCampId());
            }
            continue;
        }
        
        // progression de la capture
        if (camp->getCapturingPlayerId() != capturingPlayer) {
            camp->setCapturingPlayerId(capturingPlayer);
            camp->setCaptureProgress(0.0f);
            campChanged = true;
            forceCampBroadcast = true;
            dirtyCampIds.insert(camp->getCampId());
        }
        
        float progress = camp->getCaptureProgress();
        progress += captureSpeed * deltaTime;
        
        if (progress >= 1.0f) {
            // capture complète
            if (currentOwner == 0) {
                int maxBasePrice = 1;
                for (int basePrice : troopPrices) {
                    maxBasePrice = std::max(maxBasePrice, basePrice);
                }

                int& multiplier = neutralCampPriceMultiplierByPlayer[capturingPlayer];
                if (multiplier < 1) multiplier = 1;

                const int maxMultiplier = std::max(1, std::numeric_limits<int>::max() / maxBasePrice);
                multiplier = multiplier > maxMultiplier / 2 ? maxMultiplier : multiplier * 2;
                camp->setTroopPriceMultiplier(multiplier);
            }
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

                PacketTroopUpdate up = troop_utils::makeTroopUpdatePacket(t);
                network.broadcast(MessageType::S2C_TROOP_UPDATE, &up, sizeof(up));
            }

            campChanged = true;
            forceCampBroadcast = true;
            dirtyCampIds.insert(camp->getCampId());
        } else {
            camp->setCaptureProgress(progress);
            if (campCaptureBroadcastAccum >= kCaptureBroadcastInterval) {
                campChanged = true;
                dirtyCampIds.insert(camp->getCampId());
            }
        }
    }
    
    tickNavalCombat(deltaTime);

    handleIncome(deltaTime);

    if (aiManager) {
        aiManager->tick(*this, deltaTime);
    }

    dirtyCampIds.insert(recruitmentDirtyCampIds.begin(), recruitmentDirtyCampIds.end());

    if (forceCampBroadcast || (!dirtyCampIds.empty() && campCaptureBroadcastAccum >= kCaptureBroadcastInterval)) {
        if (forceCampBroadcast || campChanged) {
            std::set<int> regionDirtyCampIds = updateRegionControl();
            dirtyCampIds.insert(regionDirtyCampIds.begin(), regionDirtyCampIds.end());
        }
        for (int socket : clients) {
            for (int campId : dirtyCampIds) {
                Camp* camp = getCampById(campId);
                if (camp) network.sendCampEntity(socket, *camp);
            }
        }
        campCaptureBroadcastAccum = 0.0f;
    }
}

void Game::handleIncome(float deltaTime) {
    // on ne donne de l'argent que si la partie a commencé
    if (!gameStarted) return;

    incomeTimer += deltaTime;

    // broadcast S2C_INCOME_TIMER toutes les secondes pour que le client affiche un countdown précis
    incomeTimerBroadcastAccum += deltaTime;
    if (incomeTimerBroadcastAccum >= 1.0f) {
        incomeTimerBroadcastAccum -= 1.0f;
        float remaining = incomeInterval - incomeTimer;
        if (remaining < 0.0f) remaining = 0.0f;
        PacketIncomeTimer tp;
        tp.timeUntilNextIncome = remaining;
        network.broadcast(MessageType::S2C_INCOME_TIMER, &tp, sizeof(tp));
    }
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

int Game::getCampTroopPrice(const Camp* camp, int troopType) const {
    if (troopType < 0 || troopType >= 7) return 0;
    const int multiplier = camp ? camp->getTroopPriceMultiplier() : 1;
    const long long price = static_cast<long long>(troopPrices[troopType]) * multiplier;
    return price > std::numeric_limits<int>::max() ? std::numeric_limits<int>::max() : static_cast<int>(price);
}

void Game::queryNearbyTroops(const Troop& self, float radius, std::vector<Troop*>& outAllies, std::vector<Troop*>& outEnemies) const {
    troop_utils::queryNearbyTroops(entities, self, radius, allowSameOwnerCombat_, outAllies, outEnemies);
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
            std::cout << "[GAME] Client on socket " << clientSocket << " CANNOT join lobby #" << id << " because game already started" << std::endl;
            failPacket.reason = 2; // started
            Message::send(clientSocket, MessageType::S2C_LOBBY_JOINED, &failPacket, sizeof(failPacket));
            return false;
        }

        // vérifie que le joueur n'est pas déjà connecté
        if (players.hasPlayer(clientSocket)) {
            std::cout << "[GAME] Client on socket " << clientSocket << " is ALREADY in lobby #" << id << std::endl;
            return false;
        }
        
        // vérifie qu'il reste de la place
        const int humanSlots = std::max(1, maxPlayers - configuredAICount);
        if (players.getHumanPlayerCount() >= humanSlots) {
            std::cout << "[GAME] Client on socket " << clientSocket << " CANNOT join lobby #" << id << " because it is FULL (" << players.getHumanPlayerCount() << "/" << humanSlots << ")" << std::endl;
            failPacket.reason = 1; // full
            Message::send(clientSocket, MessageType::S2C_LOBBY_JOINED, &failPacket, sizeof(failPacket));
            return false;
        }
        
        // ajoute le joueur
        clients.push_back(clientSocket);
        if (!players.addPlayer(clientSocket, playerId)) {
            std::cout << "[GAME] ERROR: players.addPlayer failed for client on socket " << clientSocket << " in lobby #" << id << std::endl;
            clients.pop_back();
            return false;
        }

        if (Player* player = players.getPlayer(playerId)) {
            std::string pseudo = "Player " + std::to_string(playerId);
            std::string avatar = "/avatars/Viking-blue.webp";
            if (manager && manager->getServer() && manager->getServer()->getAuth()) {
                const std::string authPseudo = manager->getServer()->getAuth()->getPseudo(clientSocket);
                if (!authPseudo.empty() && authPseudo != "Unknown") {
                    pseudo = authPseudo;
                }
                const std::string authAvatar = manager->getServer()->getAuth()->getAvatar(clientSocket);
                if (!authAvatar.empty()) {
                    avatar = authAvatar;
                }
            }
            player->setPseudo(pseudo);
            player->setAvatar(avatar);
        }

        initializeAIPlayers();
    }
    
    // envoie la confirmation au joueur
    std::cout << "[GAME] SUCCESS: Client on socket " << clientSocket << " joined lobby #" << id << " as playerId=" << playerId << std::endl;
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
    mapCfg.islandCount = mapIslandCount;
    mapCfg.tileCount = (int)generatedMapTiles.size();
    Message::send(clientSocket, MessageType::S2C_MAP_CONFIG, &mapCfg, sizeof(mapCfg));

    // liste des modèles GLTF de troupes à précharger côté client
    {
        const std::pair<TroopType, const char*> kTroopModels[] = {
            { TroopType::VIKING,     "Characters/Viking.glb" },
            { TroopType::SUPPORT,    "Characters/Support.glb" },
            { TroopType::HEALER,     "Characters/Healer.glb" },
            { TroopType::ARCHER,     "Characters/Archer.glb" },
            { TroopType::TANK,       "Characters/tank.glb" },
            { TroopType::ANTI_ARMOR, "Characters/anti-armor.glb" },
            { TroopType::MORTER,     "Characters/morter.glb" },
        };
        PacketTroopModels modelsPkt;
        std::memset(&modelsPkt, 0, sizeof(modelsPkt));
        modelsPkt.count = (int)(sizeof(kTroopModels) / sizeof(kTroopModels[0]));
        for (int i = 0; i < modelsPkt.count; ++i) {
            modelsPkt.entries[i].troopType = (int)kTroopModels[i].first;
            std::strncpy(modelsPkt.entries[i].modelPath, kTroopModels[i].second, 255);
            modelsPkt.entries[i].modelPath[255] = '\0';
        }
        Message::send(clientSocket, MessageType::S2C_TROOP_MODELS, &modelsPkt, sizeof(modelsPkt));
    }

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

void Game::rebindPlayerSocket(int oldSocket, int newSocket) {
    std::lock_guard<std::mutex> lock(mutex);
    
    // 1. Remplace la socket dans la liste des clients
    auto it = std::find(clients.begin(), clients.end(), oldSocket);
    if (it != clients.end()) {
        *it = newSocket;
    } else {
        clients.push_back(newSocket);
    }
    
    // 2. Transfère dans l'objet Players
    players.rebindPlayerSocket(oldSocket, newSocket);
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

                neutralCampPriceMultiplierByPlayer.erase(playerId);
                playerSkillCooldowns.erase(playerId);
                playerToUserId.erase(playerId);
                eliminatedPlayers.erase(playerId);

                if (gameStarted) {
                    for (auto& camp : camps) {
                        if (camp->getOwnerId() == playerId) {
                            camp->setOwnerId(0);
                            camp->setTroopPriceMultiplier(1);
                            camp->setCaptureProgress(0.0f);
                            camp->setCapturingPlayerId(0);
                        } else if (camp->getCapturingPlayerId() == playerId) {
                            camp->setCaptureProgress(0.0f);
                            camp->setCapturingPlayerId(0);
                        }
                    }
                    // les regions du joueur déconnecté ne sont plus contrôlées
                    updateRegionControl();

                    std::vector<int> troopIdsToRemove;
                    std::vector<int> shipIdsToRemove;
                    for (auto& pair : entities) {
                        Troop* t = dynamic_cast<Troop*>(pair.second.get());
                        if (t && t->getOwnerId() == playerId) {
                            troopIdsToRemove.push_back(pair.first);
                            continue;
                        }

                        SailShip* ship = dynamic_cast<SailShip*>(pair.second.get());
                        if (ship && ship->getOwnerId() == playerId) {
                            shipIdsToRemove.push_back(pair.first);
                        }
                    }
                    for (int tid : troopIdsToRemove) {
                        deleteTroopNow(tid);
                    }
                    for (int shipId : shipIdsToRemove) {
                        auto shipIt = entities.find(shipId);
                        if (shipIt == entities.end()) continue;

                        entities.erase(shipIt);
                        PacketEntityDelete ed;
                        ed.id = shipId;
                        network.broadcast(MessageType::S2C_ENTITY_DELETE, &ed, sizeof(ed));
                    }

                    network.flushPendingMoves(entities);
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

bool Game::tryHasPlayer(int clientSocket) const {
    std::unique_lock<std::mutex> lock(mutex, std::try_to_lock);
    if (!lock.owns_lock()) return false;
    return players.hasPlayer(clientSocket);
}

int Game::getPlayerId(int clientSocket) const {
    std::lock_guard<std::mutex> lock(mutex);
    return players.getPlayerId(clientSocket);
}

void Game::initializeAIPlayers() {
    if (aiPlayersInitialized) return;

    if (!aiManager || configuredAICount <= 0) {
        aiPlayersInitialized = true;
        return;
    }

    aiManager->registerPlayers(*this);
}



void Game::checkAutoStart() {
    std::lock_guard<std::mutex> lock(mutex);
    if (gameStarted) return;
    // les lobbies custom ne s'auto-lancent jamais : l'hôte clique manuellement sur START GAME
    if (customLobby) return;

    const int humanPlayerCount = players.getHumanPlayerCount();
    const int participantCount = players.getTotalPlayerCount();

    if (humanPlayerCount > 0 && participantCount >= MIN_PLAYERS_TO_START && !countdownActive) {
        countdownActive = true;
        countdownDuration = COUNTDOWN_INITIAL_SECONDS;
        countdownStart = std::chrono::steady_clock::now();
        lastBroadcastedCountdown = -1;

        PacketLobbyCountdown pkt;
        pkt.secondsLeft = countdownDuration;
        network.broadcast(MessageType::S2C_LOBBY_COUNTDOWN, &pkt, sizeof(pkt));
    }

    if (countdownActive && participantCount >= COUNTDOWN_FAST_THRESHOLD) {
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
    if (prepareInProgress) return;

    // Étape 1 : annonce le démarrage imminent à tous les clients.
    // Le client passe en écran de chargement et confirmera via C2S_GAME_LOADED.
    PacketGamePrepare prepPkt;
    {
        std::lock_guard<std::mutex> lock(mutex);
        prepareInProgress = true;
        loadedClients.clear();
        prepareDeadline = std::chrono::steady_clock::now() + std::chrono::seconds(60);
        prepPkt.expectedPlayers = (int)clients.size();
    }
    std::cout << "[GAME] PREPARE: expecting " << prepPkt.expectedPlayers << " clients to confirm LOADED for game #" << id << std::endl;
    network.broadcast(MessageType::S2C_GAME_PREPARE, &prepPkt, sizeof(prepPkt));
}

void Game::onClientLoaded(int clientSocket) {
    bool everyoneReady = false;
    int totalClients = 0;
    int readyCount = 0;
    {
        std::lock_guard<std::mutex> lock(mutex);
        if (!prepareInProgress || gameStarted) return;
        loadedClients.insert(clientSocket);
        totalClients = (int)clients.size();
        readyCount = (int)loadedClients.size();
        if (readyCount >= totalClients) {
            everyoneReady = true;
            prepareInProgress = false;
        }
    }
    std::cout << "[GAME] LOADED ack from socket " << clientSocket << " (" << readyCount << "/" << totalClients << ") for game #" << id << std::endl;

    if (everyoneReady) {
        PacketGameStart packet;
        packet.dummy = 0;
        std::cout << "[GAME] All clients ready, broadcasting S2C_GAME_START for game #" << id << std::endl;
        network.broadcast(MessageType::S2C_GAME_START, &packet, sizeof(packet));
        onGameStarted();
    }
}

void Game::onGameStarted() {
    gameStarted = true;
    gameStartTime = std::chrono::steady_clock::now();
    
    for (int socket : clients) {
        int playerId = players.getPlayerId(socket);
        if (playerId > 0 && manager && manager->getServer() && manager->getServer()->getAuth()) {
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
        sendSkillListToClient(socket);
    }
}


void Game::updateCountdown() {
    if (!countdownActive || gameStarted) return;

    const int humanPlayerCount = players.getHumanPlayerCount();
    const int participantCount = players.getTotalPlayerCount();

    if (humanPlayerCount <= 0 || participantCount < MIN_PLAYERS_TO_START) {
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
    
    if (gameStarted && configuredAICount == 0) {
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
        
        manager->getServer()->reportMatchResult(durationSeconds, rankedMatch ? "ranked" : "unranked", matchPlayers);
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

void Game::sendChatMessage(const char* sender, const char* message) {
    chat.sendSystemMessage(sender, message);
}

void Game::onCampInteract(int clientSocket, PacketCampInteract* packet) {
    std::lock_guard<std::mutex> lock(mutex);
    
    if (!players.hasPlayer(clientSocket)) return;
    const int playerId = players.getPlayerId(clientSocket);
    handleCampInteractForPlayer(playerId, packet);
}

bool Game::handleCampInteractForPlayer(int playerId, PacketCampInteract* packet) {
    if (!packet) return false;

    auto it = std::find_if(camps.begin(), camps.end(), [packet](const std::unique_ptr<Camp>& camp) {
        return camp->getCampId() == packet->campId;
    });
    
    if (it == camps.end()) return false;

    Camp* camp = it->get();
    if (!camp || camp->getOwnerId() != playerId) {
        return false;
    }

    // vérifie si le joueur a assez d'or pour spawn la troupe
    if (packet->actionType == 1) { // 1 = spawn troop
        Player* p = players.getPlayer(playerId);
        if (!p) return false;

        int troopIdx = packet->troopType;
        int price = 0;
        if (troopIdx >= 0 && troopIdx < 7) {
            price = getCampTroopPrice(camp, troopIdx);
        } else {
            return false;
        }
        
        if (p->getGold() < price) {
            return false;
        }

        // refuse l'achat si le camp est encore en cooldown de recrutement
        // (sinon Basic::onInteract sort silencieusement et l'or est perdu)
        if (camp->getRecruitmentCooldownRemaining() > 0.0f) {
            return false;
        }

        p->setGold(p->getGold() - price);
        
        PacketPlayerGoldUpdate gp;
        gp.playerId = playerId;
        gp.gold = p->getGold();
        network.broadcast(MessageType::S2C_PLAYER_GOLD_UPDATE, &gp, sizeof(gp));
    }
    
    if (packet->actionType == 2) {
        return false;
    }

    int entityIdBefore = nextEntityId;

    camp->onInteract(packet->actionType, packet->troopType);
    
    // envoie les nouvelles entités créées à tous les clients
    std::vector<Troop*> newlyCreatedTroops;
    for (auto& entityPair : entities) {
        if (entityPair.first < entityIdBefore) continue;

        Troop* troop = dynamic_cast<Troop*>(entityPair.second.get());
        if (troop) {
            troop->setCampId(camp->getCampId());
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
            troopPacket.troopState.ownerId = troop->getOwnerId();
            network.broadcast(MessageType::S2C_TROOP_CREATE, &troopPacket, sizeof(troopPacket));
        } else {
            PacketEntityCreate createPacket;
            createPacket.state = entityPair.second->getState();
            network.broadcast(MessageType::S2C_ENTITY_CREATE, &createPacket, sizeof(createPacket));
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

    return true;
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

void Game::deleteTroopNow(int troopId) {
    auto it = entities.find(troopId);
    if (it == entities.end()) return;

    Troop* troop = dynamic_cast<Troop*>(it->second.get());
    if (troop) {
        removeTroopFromGroup(troop);
        troop->setCampId(-1);
    }
    pendingTroopDeaths.erase(troopId);
    entities.erase(it);

    PacketTroopDelete td;
    td.id = troopId;
    network.broadcast(MessageType::S2C_TROOP_DELETE, &td, sizeof(td));

    PacketEntityDelete ed;
    ed.id = troopId;
    network.broadcast(MessageType::S2C_ENTITY_DELETE, &ed, sizeof(ed));
}

void Game::beginTroopDeath(Troop* troop) {
    if (!troop) return;

    const int id = troop->getId();
    if (pendingTroopDeaths.count(id) > 0) return;

    removeTroopFromGroup(troop);
    troop->setCampId(-1);
    troop->setCollision(false);
    const EntityState state = troop->getState();
    troop->freezeAt(state.x, state.y, state.z);

    const int deathAnim = troop->getAnimDeath();
    if (deathAnim < 0) {
        deleteTroopNow(id);
    } else {
        pendingTroopDeaths[id] = kTroopDeathDespawnSeconds;
        troop->setAnimId(deathAnim);
    }

    for (int socket : clients) {
        network.sendCampEntities(socket, camps);
    }
}

bool Game::disembarkTransportShip(SailShip* ship) {
    if (!ship || ship->getPassengers().empty() || ship->hasActiveRoute()) return false;

    constexpr float kDisembarkPortRadius = 30.0f;
    constexpr float kDisembarkPortRadiusSq = kDisembarkPortRadius * kDisembarkPortRadius;

    const EntityState shipState = ship->getState();
    Camp* dest = nullptr;
    float bestDistSq = kDisembarkPortRadiusSq;

    auto considerPort = [&](Camp* candidate) {
        Port* port = dynamic_cast<Port*>(candidate);
        if (!port) return;

        const float berthDx = shipState.x - port->getBerthX();
        const float berthDz = shipState.z - port->getBerthZ();
        const float berthDistSq = berthDx * berthDx + berthDz * berthDz;

        const float campDx = shipState.x - port->getX();
        const float campDz = shipState.z - port->getZ();
        const float campDistSq = campDx * campDx + campDz * campDz;

        const float distSq = std::min(berthDistSq, campDistSq);
        if (distSq <= bestDistSq) {
            dest = port;
            bestDistSq = distSq;
        }
    };

    if (ship->getDestinationCampId() >= 0) {
        considerPort(getCampById(ship->getDestinationCampId()));
    }
    if (!dest && ship->getTargetCampId() >= 0) {
        considerPort(getCampById(ship->getTargetCampId()));
    }
    if (!dest) {
        for (const auto& camp : camps) {
            considerPort(camp.get());
        }
    }

    if (!dest) return false;

    TroopGroup* transitGroup = findTroopGroupById(ship->getTransitGroupId());
    TroopGroup* destGroup = nullptr;
    int ownerId = ship->getOwnerId();
    bool hasAlivePassenger = false;
    for (Troop* passenger : ship->getPassengers()) {
        if (passenger && passenger->isAlive()) {
            hasAlivePassenger = true;
            if (ownerId <= 0) ownerId = passenger->getOwnerId();
            break;
        }
    }
    if (!hasAlivePassenger || ownerId <= 0) return false;

    if (dest->getOwnerId() == ownerId) {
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

        float targetX = dest->getX();
        float targetZ = dest->getZ();
        const float angle = static_cast<float>(slot++) * 2.39996323f;
        targetX += std::cos(angle) * 4.5f;
        targetZ += std::sin(angle) * 4.5f;
        snapPositionToLand(targetX, targetZ);

        passenger->freezeAt(targetX, dest->getY(), targetZ);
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

        PacketTroopUpdate up = troop_utils::makeTroopUpdatePacket(passenger);
        network.broadcast(MessageType::S2C_TROOP_UPDATE, &up, sizeof(up));
    }

    destroyTroopGroupIfEmpty(transitGroup);

    const int shipId = ship->getId();
    ship->clearTransportArrived();
    entities.erase(shipId);

    PacketEntityDelete ed;
    ed.id = shipId;
    network.broadcast(MessageType::S2C_ENTITY_DELETE, &ed, sizeof(ed));

    network.flushPendingMoves(entities);
    for (int socket : clients) {
        network.sendCampEntities(socket, camps);
    }

    return true;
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

bool Game::isPositionWater(float x, float z) const {
    return water_utils::isPositionWater(generatedMapTiles, entities, x, z);
}

void Game::snapPositionToLand(float& x, float& z) const {
    water_utils::snapPositionToLand(generatedMapTiles, entities, x, z);
}

bool Game::findNearestWaterPosition(float x, float z, float& outX, float& outZ) const {
    return water_utils::findNearestWaterPosition(generatedMapTiles, x, z, outX, outZ);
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

    beginTroopDeath(target);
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

void Game::broadcastTroopStatUpdate(int troopId, int statType, float value) {
    PacketTroopStatUpdate packet;
    packet.id = troopId;
    packet.statType = statType;
    packet.value = value;
    network.broadcast(MessageType::S2C_TROOP_STAT_UPDATE, &packet, sizeof(packet));
}

void Game::registerSkills() {
    skills_.clear();
    skills_.push_back(std::make_unique<Bloodlust>());
    skills_.push_back(std::make_unique<Warhorn>());
    skills_.push_back(std::make_unique<Runemend>());
    skills_.push_back(std::make_unique<Hailstorm>());
    skills_.push_back(std::make_unique<Bulwark>());
    skills_.push_back(std::make_unique<Bonebreaker>());
    skills_.push_back(std::make_unique<Siegefall>());
}

void Game::sendSkillListToClient(int clientSocket) const {
    PacketSkillList packet{};
    packet.count = static_cast<int>(std::min<size_t>(skills_.size(), 32));
    for (int i = 0; i < packet.count; ++i) {
        const SkillDef& def = skills_[i]->getDef();
        PacketSkillEntry& entry = packet.skills[i];
        entry.id = def.id;
        entry.troopType = def.troopType;
        entry.cooldown = def.cooldown;
        std::strncpy(entry.name, def.name.c_str(), sizeof(entry.name) - 1);
        std::strncpy(entry.icon, def.icon.c_str(), sizeof(entry.icon) - 1);
        std::strncpy(entry.color, def.color.c_str(), sizeof(entry.color) - 1);
        std::strncpy(entry.description, def.description.c_str(), sizeof(entry.description) - 1);
    }
    Message::send(clientSocket, MessageType::S2C_SKILL_LIST, &packet, sizeof(packet));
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
        // surveille le timeout du protocole PREPARE/LOADED :
        // si tous les clients n'ont pas confirmé dans le délai, on démarre quand même
        // pour ne pas bloquer la partie (les clients en retard recevront S2C_GAME_START
        // et tenteront de rattraper).
        if (prepareInProgress && std::chrono::steady_clock::now() >= prepareDeadline) {
            int total = 0, ready = 0;
            {
                std::lock_guard<std::mutex> lock(mutex);
                total = (int)clients.size();
                ready = (int)loadedClients.size();
                prepareInProgress = false;
            }
            std::cout << "[GAME] PREPARE timeout for game #" << id << " (" << ready << "/" << total << " ready), starting anyway" << std::endl;
            PacketGameStart packet;
            packet.dummy = 0;
            network.broadcast(MessageType::S2C_GAME_START, &packet, sizeof(packet));
            onGameStarted();
        }
        return -1;
    }

    if (players.getHumanPlayerCount() == 0) {
        endGameWithReason(0, 2);
        return 0;
    }

    std::map<int, int> campCountPerPlayer;
    for (const auto& camp : camps) {
        int owner = camp->getOwnerId();
        if (owner == 0) continue;
        if (camp->getKind() == Camp::Kind::Port) continue;
        campCountPerPlayer[owner]++;
    }

    // compte les troupes vivantes par owner (les troupes survivent à la perte du dernier camp).
    std::map<int, int> troopCountPerPlayer;
    for (const auto& kv : entities) {
        Troop* troop = dynamic_cast<Troop*>(kv.second.get());
        if (!troop || !troop->isAlive()) continue;
        int owner = troop->getOwnerId();
        if (owner <= 0) continue;
        troopCountPerPlayer[owner]++;
    }

    std::set<int> activePlayers;
    for (int pid : players.getAllPlayerIds()) {
        if (pid > 0) activePlayers.insert(pid);
    }

    // notifie l'élimination des joueurs qui n'ont plus ni camp ni troupe.
    for (int pid : activePlayers) {
        if (eliminatedPlayers.count(pid)) continue;
        int campsOwned = campCountPerPlayer.count(pid) ? campCountPerPlayer[pid] : 0;
        int troopsOwned = troopCountPerPlayer.count(pid) ? troopCountPerPlayer[pid] : 0;
        if (campsOwned == 0 && troopsOwned == 0) {
            eliminatedPlayers.insert(pid);
            PacketPlayerEliminated pkt;
            pkt.playerId = pid;
            network.broadcast(MessageType::S2C_PLAYER_ELIMINATED, &pkt, sizeof(pkt));
        }
    }

    // joueurs encore en vie = connectés ET non éliminés
    std::set<int> alivePlayers;
    for (int pid : activePlayers) {
        if (!eliminatedPlayers.count(pid)) alivePlayers.insert(pid);
    }

    if (alivePlayers.size() == 1) {
        int winnerId = *alivePlayers.begin();
        endGameWithReason(winnerId, 0);
        return winnerId;
    }

    return -1;
}

void Game::broadcastPlayerList() {
    PacketLobbyPlayers packet;
    int count = 0;
    
    for (const auto& pair : players.getPlayers()) {
        if (count >= 10) break;
        packet.players[count].id = pair.first;
        std::string pseudo = pair.second->getPseudo();
        std::strncpy(packet.players[count].pseudo, pseudo.c_str(), 31);
        packet.players[count].pseudo[31] = '\0';
        std::string avatar = pair.second->getAvatar();
        std::strncpy(packet.players[count].avatar, avatar.c_str(), 127);
        packet.players[count].avatar[127] = '\0';
        packet.players[count].isAI = pair.second->isAI() ? 1 : 0;
        count++;
    }
    
    packet.count = count;
    network.broadcast(
        MessageType::S2C_LOBBY_PLAYERS,
        &packet,
        static_cast<int>(sizeof(packet.count) + (count * sizeof(PacketLobbyPlayers::PlayerEntry)))
    );
}

void Game::onUseSkill(int clientSocket, PacketUseSkill* packet) {
    std::lock_guard<std::mutex> lock(mutex);
    if (!players.hasPlayer(clientSocket)) return;
    const int playerId = players.getPlayerId(clientSocket);
    const int skillId = packet->skillId;
    if (playerSkillCooldowns[playerId][skillId] > 0.0f) return;

    std::set<int> selectedTroopIds;
    const int troopCount = std::max(0, std::min(packet->troopCount, 50));
    for (int i = 0; i < troopCount; ++i) {
        selectedTroopIds.insert(packet->troopIds[i]);
    }

    Skill* skill = nullptr;
    for (const auto& candidate : skills_) {
        if (candidate->getDef().id == skillId) {
            skill = candidate.get();
            break;
        }
    }
    if (!skill) return;

    if (skill->execute(*this, playerId, selectedTroopIds)) {
        const float cooldown = skill->getDef().cooldown;
        playerSkillCooldowns[playerId][skillId] = cooldown;
        PacketSkillCooldownUpdate res;
        res.skillId = skillId;
        res.remaining = cooldown;
        res.total = cooldown;
        Message::send(clientSocket, MessageType::S2C_SKILL_COOLDOWN_UPDATE, &res, sizeof(res));
    }
}
