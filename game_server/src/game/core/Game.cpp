#include <cmath>
#include "game/core/Game.hpp"
#include "game/core/terrain/Terrain.hpp"
#include "game/core/World.hpp"
#include "game/entities/Troop.hpp"
#include "game/entities/troops/Viking.hpp"
#include "game/entities/troops/Support.hpp"
#include "game/entities/troops/Healer.hpp"
#include "game/entities/TroopGroup.hpp"
#include "game/collision/HitboxData.hpp"
#include "net/Server.hpp"
#include <algorithm>
#include <cstring>
#include <iostream>
#include <cstdlib>
#include <cstring>
#include <queue>
#include <string>
#include <unordered_map>
#include <limits>

namespace {
bool modelContains(const std::string& model, const char* needle) {
    return model.find(needle) != std::string::npos;
}

bool isTerrainTileModel(const std::string& model) {
    return modelContains(model, "/tiles/");
}

bool modelIsWaterLike(const std::string& model) {
    return modelContains(model, "water") ||
           modelContains(model, "coast") ||
           modelContains(model, "river");
}

bool modelIsSlopeLike(const std::string& model) {
    return modelContains(model, "sloped");
}

uint64_t axialKey(int q, int r) {
    return (static_cast<uint64_t>(static_cast<uint32_t>(q)) << 32) |
           static_cast<uint32_t>(r);
}

void axialToWorldPosition(int q, int r, float& x, float& z) {
    using namespace terrain::cst;

    x = kHexSize * std::sqrt(3.0f) * (static_cast<float>(q) + static_cast<float>(r) * 0.5f);
    z = kHexSize * 1.5f * static_cast<float>(r);
}

void worldToAxialRounded(float x, float z, int& q, int& r) {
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

    q = rx;
    r = rz;
}

bool getApproxStaticCollisionBounds(const std::string& model, float scale, float& halfX, float& halfY, float& halfZ) {
    if (modelContains(model, "/buildings/")) {
        halfX = 0.58f * scale;
        halfY = 0.75f * scale;
        halfZ = 0.58f * scale;
        return true;
    }

    if (modelContains(model, "/decoration/nature/tree") || modelContains(model, "Tree")) {
        halfX = 0.28f * scale;
        halfY = 1.00f * scale;
        halfZ = 0.28f * scale;
        return true;
    }

    if (modelContains(model, "/decoration/props/") ||
        modelContains(model, "Rock") ||
        modelContains(model, "Rocks") ||
        modelContains(model, "Stump")) {
        halfX = 0.35f * scale;
        halfY = 0.45f * scale;
        halfZ = 0.35f * scale;
        return true;
    }

    return false;
}
}


Game::Game(LobbyManager* manager, int id, int maxPlayers, int seed, int radius, int waterPercent)
    : manager(manager), id(id), maxPlayers(maxPlayers),
      mapRadius(radius), mapWaterPercent(waterPercent),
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
    for (auto& pair : entities) {
        if (Troop* troop = dynamic_cast<Troop*>(pair.second.get())) {
            previousTroopStates[pair.first] = troop->getState();
        }
    }

    // tick de toutes les entités (mouvement, anim, etc)
    for (auto& pair : entities) {
        pair.second->onTick(deltaTime);
    }

    for (auto& pair : entities) {
        Troop* troop = dynamic_cast<Troop*>(pair.second.get());
        if (!troop || !troop->isAlive()) continue;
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

        resolveTroopStaticCollisions(troop);
    }

    // tick logique des troupes (attaque/soin/etc géré par les classes de troupes)
    std::vector<Troop*> troops;
    troops.reserve(entities.size());
    for (auto& pair : entities) {
        if (Troop* t = dynamic_cast<Troop*>(pair.second.get())) {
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

    // tick capture des camps (si des troupes ennemies sont présentes)
    for (Troop* troop : troops) {
        resolveTroopStaticCollisions(troop);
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
        for (Troop* t : troops) {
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
            campChanged = true;
        } else {
            camp->setCaptureProgress(progress);
            campChanged = true;
        }
    }
    
    // gère les revenus périodiques des joueurs
    handleIncome(deltaTime);
    
    if (campChanged) {
        for (int socket : clients) {
            network.sendCampEntities(socket, camps);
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
        
        for (auto& pair : players.getPlayers()) {
            int playerId = pair.first;
            int campCount = playerCamps[playerId];
            if (campCount > 0) {
                int income = campCount * goldPerCamp; // gold par camp configuré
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
    if (owner == 0) return;

    const float ax = self.getState().x;
    const float az = self.getState().z;

    for (const auto& pair : entities) {
        Troop* other = dynamic_cast<Troop*>(pair.second.get());
        if (!other || other == &self) continue;
        if (!other->isAlive()) continue;
        if (other->getOwnerId() == 0) continue;

        const float dx = other->getState().x - ax;
        const float dz = other->getState().z - az;
        const float distSq = dx * dx + dz * dz;
        if (distSq > rSq) continue;

        if (other->getOwnerId() == owner) {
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
    
    // démarre la partie si tous les joueurs sont là (désactivé pour lancement manuel par le créateur)
    // checkAutoStart();
    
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
    // attribue un camp à chaque joueur et initialise leur or
    players.assignCampsToPlayers(camps);
    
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
        if (campOwner != playerId && campOwner != 0) {
            return;
        }

        // vérifie si le joueur a assez d'or pour spawn la troupe
        bool shouldClaimNeutralCamp = false;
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
            shouldClaimNeutralCamp = (campOwner == 0);
        }
        if (shouldClaimNeutralCamp) {
            camp->setOwnerId(playerId);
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

void Game::onCampSendTroops(int clientSocket, PacketCampSendTroops* packet) {
    std::lock_guard<std::mutex> lock(mutex);

    if (!players.hasPlayer(clientSocket)) return;
    const int playerId = players.getPlayerId(clientSocket);

    auto findCampById = [this](int campId) -> Camp* {
        auto it = std::find_if(camps.begin(), camps.end(), [campId](const std::unique_ptr<Camp>& c) {
            return c->getCampId() == campId;
        });
        return it != camps.end() ? it->get() : nullptr;
    };

    Camp* fromCamp = findCampById(packet->fromCampId);
    Camp* toCamp = findCampById(packet->toCampId);
    if (!fromCamp || !toCamp) return;
    if (fromCamp == toCamp) return;

    const int fromOwner = fromCamp->getOwnerId();
    if (fromOwner != playerId) return;

    // sélection des troupes à envoyer
    std::vector<Troop*> troopsToSend;
    for (TroopGroup* group : fromCamp->getGroups()) {
        if (!group) continue;
        for (Troop* t : group->troops) {
            if (t && t->isAlive()) troopsToSend.push_back(t);
        }
    }

    if (troopsToSend.empty()) return;

    // mode 0 = toutes les troupes (pour l'instant)
    if (packet->mode != 0) {
        // si on supporte un jour un mode "count", on prendra les N premières
        int count = packet->count;
        if (count < 0) count = 0;
        if (count < (int)troopsToSend.size()) {
            troopsToSend.resize(count);
        }
    }

    auto broadcastTroopState = [this](Troop* troop) {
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
        network.broadcast(MessageType::S2C_TROOP_UPDATE, &up, sizeof(up));
    };

    // crée un groupe de transit et un groupe de destination
    TroopGroup* transitGroup = createTroopGroup(playerId, -1);
    TroopGroup* destGroup = createTroopGroup(playerId, toCamp->getCampId());
    toCamp->attachGroup(destGroup);

    // détache les troupes de leur groupe actuel et les ajoute au groupe de transit
    for (Troop* t : troopsToSend) {
        removeTroopFromGroup(t);
        transitGroup->troops.push_back(t);
        t->setGroupId(transitGroup->id);
    }

    // déclenche les mouvements des troupes
    for (Troop* troop : troopsToSend) {
        troop->setCampId(-1); // en transit
        broadcastTroopState(troop);

        troop->setPendingDestinationCamp(toCamp->getCampId());
        const float jx = static_cast<float>((troop->getId() % 7) - 3) * 0.45f;
        const float jz = static_cast<float>((troop->getId() % 5) - 2) * 0.4f;
        float targetX = toCamp->getX() + 10.0f + jx;
        float targetZ = toCamp->getZ() + 5.0f + jz;
        snapPositionToLand(targetX, targetZ);
        troop->setCampMarchRally(targetX, targetZ);
        const int destGroupId = destGroup->id;
        const int transitGroupId = transitGroup->id;
        troop->setArriveCallback([this, destGroupId, transitGroupId](Troop* t, int arrivedCampId) {
            // arrive callback executes inside game tick thread -> same mutex context as caller (safe)
            Camp* dest = nullptr;
            for (const auto& c : camps) {
                if (c->getCampId() == arrivedCampId) { dest = c.get(); break; }
            }
            if (!dest) return;

            TroopGroup* dg = findTroopGroupById(destGroupId);
            TroopGroup* tg = findTroopGroupById(transitGroupId);
            if (!dg) return;

            // retire la troupe du groupe de transit (si elle y est encore) et l'ajoute au groupe de destination
            if (tg) {
                auto it = std::find(tg->troops.begin(), tg->troops.end(), t);
                if (it != tg->troops.end()) tg->troops.erase(it);
                destroyTroopGroupIfEmpty(tg);
            }

            dg->attachedCampId = arrivedCampId;
            dg->troops.push_back(t);
            t->setGroupId(dg->id);
            t->setCampId(arrivedCampId);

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

            for (int socket : clients) {
                network.sendCampEntities(socket, camps);
            }
        });

        float nextX = targetX;
        float nextZ = targetZ;
        if (!findTroopNavigationTarget(troop->getState().x, troop->getState().z, targetX, targetZ, nextX, nextZ)) {
            const EntityState st = troop->getState();
            troop->freezeAt(st.x, st.y, st.z);
            continue;
        }
        troop->moveTo(nextX, nextZ, troop->getWalkSpeed(), troop->getAnimRun(), troop->getAnimIdle());
    }

    // rafraîchit la composition immédiatement pour que l'interface utilisateur reflète "en route"
    for (int socket : clients) {
        network.sendCampEntities(socket, camps);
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

void Game::resolveTroopStaticCollisions(Troop* troop) {
    if (!troop || !troop->isAlive()) return;

    EntityState st = troop->getState();
    float x = st.x;
    float z = st.z;
    bool collided = false;
    const float troopHalfX = std::max(st.bbHalfX, 0.45f);
    const float troopHalfZ = std::max(st.bbHalfZ, 0.45f);

    for (int pass = 0; pass < 3; ++pass) {
        bool passCollided = false;

        for (const auto& pair : entities) {
            Entity* otherEntity = pair.second.get();
            if (!otherEntity || otherEntity == troop) continue;
            if (dynamic_cast<Troop*>(otherEntity)) continue;

            EntityState other = otherEntity->getState();
            if (isTerrainTileModel(other.modelPath)) continue;
            if (!other.collision || other.bbHalfX <= 0.0f || other.bbHalfZ <= 0.0f) continue;

            const float diffX = x - other.x;
            const float diffZ = z - other.z;
            const float overlapX = (troopHalfX + other.bbHalfX) - std::abs(diffX);
            const float overlapZ = (troopHalfZ + other.bbHalfZ) - std::abs(diffZ);
            if (overlapX <= 0.0f || overlapZ <= 0.0f) continue;

            if (overlapX < overlapZ) {
                x += (diffX < 0.0f ? -overlapX : overlapX);
            } else {
                z += (diffZ < 0.0f ? -overlapZ : overlapZ);
            }
            passCollided = true;
            collided = true;
        }

        if (!passCollided) break;
    }

    if (collided) {
        troop->freezeAt(x, st.y, z);
    }
}

bool Game::isTroopSpawnPositionClear(float x, float z, float radius) const {
    if (isPositionWater(x, z)) return false;

    for (const auto& pair : entities) {
        const Entity* entity = pair.second.get();
        if (!entity) continue;
        if (dynamic_cast<const Troop*>(entity)) continue;

        EntityState other = entity->getState();
        if (isTerrainTileModel(other.modelPath)) continue;
        if (!other.collision || other.bbHalfX <= 0.0f || other.bbHalfZ <= 0.0f) continue;

        const float dx = std::abs(x - other.x);
        const float dz = std::abs(z - other.z);
        if (dx < radius + other.bbHalfX && dz < radius + other.bbHalfZ) {
            return false;
        }
    }

    return true;
}

bool Game::isTroopTerrainStepBlocked(float fromX, float fromZ, float toX, float toZ) const {
    struct TerrainInfo {
        bool found = false;
        bool water = true;
        bool sloped = false;
        int level = 0;
    };

    auto sampleTerrain = [this](float x, float z) {
        TerrainInfo info;
        int q = 0;
        int r = 0;
        worldToAxialRounded(x, z, q, r);

        for (const auto& t : generatedMapTiles) {
            if (t.q == q && t.r == r) {
                const std::string name = t.mesh;
                info.found = true;
                info.water = modelIsWaterLike(name);
                info.sloped = modelIsSlopeLike(name);
                info.level = static_cast<int>(t.level);
                return info;
            }
        }

        constexpr float kStaticTileRadiusSq = 1.35f * 1.35f;
        for (const auto& pair : entities) {
            const Entity* entity = pair.second.get();
            if (!entity) continue;

            EntityState state = entity->getState();
            if (!isTerrainTileModel(state.modelPath)) continue;

            const float dx = x - state.x;
            const float dz = z - state.z;
            if (dx * dx + dz * dz <= kStaticTileRadiusSq) {
                info.found = true;
                info.water = modelIsWaterLike(state.modelPath);
                info.sloped = modelIsSlopeLike(state.modelPath);
                info.level = static_cast<int>(std::round((state.y + 1.0f) / 0.5f));
                return info;
            }
        }

        return info;
    };

    const TerrainInfo from = sampleTerrain(fromX, fromZ);
    const TerrainInfo to = sampleTerrain(toX, toZ);
    if (!from.found || !to.found || from.water || to.water) return true;

    const int levelDelta = std::abs(to.level - from.level);
    if (levelDelta == 0) return false;

    return !(from.sloped || to.sloped);
}

bool Game::isTroopMoveSegmentClear(float fromX, float fromZ, float toX, float toZ, float radius) const {
    const float dx = toX - fromX;
    const float dz = toZ - fromZ;
    const float dist = std::sqrt(dx * dx + dz * dz);
    const int steps = std::max(1, static_cast<int>(std::ceil(dist / 0.45f)));

    float prevX = fromX;
    float prevZ = fromZ;
    for (int i = 1; i <= steps; ++i) {
        const float t = static_cast<float>(i) / static_cast<float>(steps);
        const float x = fromX + dx * t;
        const float z = fromZ + dz * t;

        if (isTroopTerrainStepBlocked(prevX, prevZ, x, z)) return false;
        if (!isTroopSpawnPositionClear(x, z, radius)) return false;

        prevX = x;
        prevZ = z;
    }

    return true;
}

bool Game::findTroopNavigationTarget(float fromX, float fromZ, float destX, float destZ, float& outX, float& outZ, float radius) const {
    const float dx = destX - fromX;
    const float dz = destZ - fromZ;
    const float dist = std::sqrt(dx * dx + dz * dz);
    if (dist < 0.2f) {
        outX = destX;
        outZ = destZ;
        return true;
    }

    if (isTroopMoveSegmentClear(fromX, fromZ, destX, destZ, radius)) {
        outX = destX;
        outZ = destZ;
        return true;
    }

    struct NavCell {
        int q = 0;
        int r = 0;
        int level = 0;
        bool water = true;
        bool slope = false;
        float x = 0.0f;
        float z = 0.0f;
    };

    std::unordered_map<uint64_t, NavCell> cells;
    cells.reserve(generatedMapTiles.size() + 64);

    for (const auto& t : generatedMapTiles) {
        NavCell cell;
        cell.q = static_cast<int>(t.q);
        cell.r = static_cast<int>(t.r);
        cell.level = static_cast<int>(t.level);
        const std::string name = t.mesh;
        cell.water = modelIsWaterLike(name);
        cell.slope = modelIsSlopeLike(name);
        axialToWorldPosition(cell.q, cell.r, cell.x, cell.z);
        cells[axialKey(cell.q, cell.r)] = cell;
    }

    for (const auto& pair : entities) {
        const Entity* entity = pair.second.get();
        if (!entity) continue;

        EntityState state = entity->getState();
        if (!isTerrainTileModel(state.modelPath)) continue;

        NavCell cell;
        worldToAxialRounded(state.x, state.z, cell.q, cell.r);
        cell.level = static_cast<int>(std::round((state.y + 1.0f) / 0.5f));
        cell.water = modelIsWaterLike(state.modelPath);
        cell.slope = modelIsSlopeLike(state.modelPath);
        cell.x = state.x;
        cell.z = state.z;
        cells[axialKey(cell.q, cell.r)] = cell;
    }

    int startQ = 0;
    int startR = 0;
    int goalQ = 0;
    int goalR = 0;
    worldToAxialRounded(fromX, fromZ, startQ, startR);
    worldToAxialRounded(destX, destZ, goalQ, goalR);

    const uint64_t startKey = axialKey(startQ, startR);
    uint64_t goalKey = axialKey(goalQ, goalR);
    if (cells.find(startKey) == cells.end()) return false;

    auto isCellWalkable = [&](int q, int r, bool allowEndpoint) {
        auto it = cells.find(axialKey(q, r));
        if (it == cells.end()) return false;
        const NavCell& cell = it->second;
        if (cell.water) return false;
        if (allowEndpoint) return true;
        return isTroopSpawnPositionClear(cell.x, cell.z, radius);
    };

    if (!isCellWalkable(goalQ, goalR, false)) {
        int bestQ = goalQ;
        int bestR = goalR;
        int bestDist = std::numeric_limits<int>::max();
        bool foundGoal = false;
        for (int rq = -8; rq <= 8; ++rq) {
            for (int rr = std::max(-8, -rq - 8); rr <= std::min(8, -rq + 8); ++rr) {
                const int q = goalQ + rq;
                const int r = goalR + rr;
                if (!isCellWalkable(q, r, false)) continue;
                const int d = hexDist(q - startQ, r - startR);
                if (d < bestDist) {
                    bestDist = d;
                    bestQ = q;
                    bestR = r;
                    foundGoal = true;
                }
            }
        }
        if (!foundGoal) return false;
        goalQ = bestQ;
        goalR = bestR;
        goalKey = axialKey(goalQ, goalR);
    }

    auto canStep = [&](const NavCell& from, const NavCell& to) {
        if (to.water) return false;
        const int levelDelta = std::abs(to.level - from.level);
        if (levelDelta == 0) return true;
        return from.slope || to.slope;
    };

    struct OpenNode {
        int q = 0;
        int r = 0;
        float f = 0.0f;
        float g = 0.0f;
    };
    struct WorseOpenNode {
        bool operator()(const OpenNode& a, const OpenNode& b) const {
            return a.f > b.f;
        }
    };

    std::priority_queue<OpenNode, std::vector<OpenNode>, WorseOpenNode> open;
    std::unordered_map<uint64_t, uint64_t> cameFrom;
    std::unordered_map<uint64_t, float> gScore;
    cameFrom.reserve(1024);
    gScore.reserve(1024);

    const float startHeuristic = static_cast<float>(hexDist(startQ - goalQ, startR - goalR));
    open.push({startQ, startR, startHeuristic, 0.0f});
    gScore[startKey] = 0.0f;

    bool foundPath = false;
    int iterations = 0;
    constexpr int kMaxPathIterations = 9000;
    while (!open.empty() && iterations++ < kMaxPathIterations) {
        const OpenNode current = open.top();
        open.pop();
        const uint64_t currentKey = axialKey(current.q, current.r);

        auto currentScoreIt = gScore.find(currentKey);
        if (currentScoreIt != gScore.end() && current.g > currentScoreIt->second + 0.001f) continue;

        if (currentKey == goalKey) {
            foundPath = true;
            break;
        }

        auto currentCellIt = cells.find(currentKey);
        if (currentCellIt == cells.end()) continue;
        const NavCell& currentCell = currentCellIt->second;

        for (const AxialCell& dir : kAxialDirs) {
            const int nq = current.q + dir.q;
            const int nr = current.r + dir.r;
            const uint64_t nk = axialKey(nq, nr);
            auto nextCellIt = cells.find(nk);
            if (nextCellIt == cells.end()) continue;
            const NavCell& nextCell = nextCellIt->second;

            if (!canStep(currentCell, nextCell)) continue;
            if (!isTroopSpawnPositionClear(nextCell.x, nextCell.z, radius)) continue;

            const float stepCost = 1.0f + (nextCell.slope ? 0.35f : 0.0f) + (std::abs(nextCell.level - currentCell.level) * 0.4f);
            const float tentativeG = current.g + stepCost;
            auto oldScore = gScore.find(nk);
            if (oldScore != gScore.end() && tentativeG >= oldScore->second) continue;

            cameFrom[nk] = currentKey;
            gScore[nk] = tentativeG;
            const float h = static_cast<float>(hexDist(nq - goalQ, nr - goalR));
            open.push({nq, nr, tentativeG + h, tentativeG});
        }
    }

    if (!foundPath) return false;

    std::vector<uint64_t> path;
    uint64_t cursor = goalKey;
    path.push_back(cursor);
    while (cursor != startKey) {
        auto it = cameFrom.find(cursor);
        if (it == cameFrom.end()) return false;
        cursor = it->second;
        path.push_back(cursor);
    }
    std::reverse(path.begin(), path.end());

    if (path.size() <= 1) {
        outX = destX;
        outZ = destZ;
        return true;
    }

    size_t bestIndex = 1;
    const size_t maxLookAhead = std::min(path.size() - 1, static_cast<size_t>(5));
    for (size_t i = 1; i <= maxLookAhead; ++i) {
        auto cellIt = cells.find(path[i]);
        if (cellIt == cells.end()) break;
        if (!isTroopMoveSegmentClear(fromX, fromZ, cellIt->second.x, cellIt->second.z, radius)) break;
        bestIndex = i;
    }

    const NavCell& next = cells[path[bestIndex]];
    outX = next.x;
    outZ = next.z;
    return true;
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
            return modelIsWaterLike(name);
        }
    }

    // Les tuiles de camp sont retirées de generatedMapTiles et recréées comme
    // entités statiques. Elles doivent quand même compter comme terrain valide.
    constexpr float kStaticTileRadiusSq = 1.35f * 1.35f;
    for (const auto& pair : entities) {
        const Entity* entity = pair.second.get();
        if (!entity) continue;

        EntityState state = entity->getState();
        if (!isTerrainTileModel(state.modelPath)) continue;

        const float dx = x - state.x;
        const float dz = z - state.z;
        if (dx * dx + dz * dz <= kStaticTileRadiusSq) {
            return modelIsWaterLike(state.modelPath);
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

void Game::removeEntity(Entity* entity) {
    if (!entity) return;
    
    int eid = entity->getId();
    entities.erase(eid);
    
    PacketEntityDelete deletePacket;
    deletePacket.id = eid;
    network.broadcast(MessageType::S2C_ENTITY_DELETE, &deletePacket, sizeof(deletePacket));
}


Entity* Game::createStaticEntity(float x, float y, float z, 
                                  float rotX, float rotY, float rotZ, 
                                  float scale, int animId, const std::string& model) {
    Entity* entity = createEntityInternal<Entity>(x, y, z, rotX, rotY, rotZ, scale, animId, model);
    float approxHalfX = 0.0f;
    float approxHalfY = 0.0f;
    float approxHalfZ = 0.0f;
    const bool hasApproxCollision = getApproxStaticCollisionBounds(model, scale, approxHalfX, approxHalfY, approxHalfZ);
    const bool isTerrainTile = isTerrainTileModel(model);
    
    // calcul de la collision (ignore les objets décoratifs)
    // Terrain tiles are walkable; water blocking is handled from the generated map.
    bool isDecorative = (isTerrainTile ||
                         model.find("Vegetations") != std::string::npos ||
                         model.find("Flowers") != std::string::npos ||
                         model.find("Grass") != std::string::npos ||
                         model.find("Campfire") != std::string::npos ||
                         model.find("Camp fire") != std::string::npos ||
                         model.find("campfire") != std::string::npos ||
                         model == "Boat.glb" ||
                         model == "Ship.glb" ||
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
