#include <cmath>
#include "game/core/Game.hpp"
#include "game/core/World.hpp"
#include "game/entities/Troop.hpp"
#include "game/entities/troops/Infantry.hpp"
#include "game/entities/troops/Support.hpp"
#include "game/entities/troops/Healer.hpp"
#include "game/entities/troops/Range.hpp"
#include "game/entities/troops/Heavy.hpp"
#include "game/entities/troops/AntiArmor.hpp"
#include "game/entities/troops/Mortar.hpp"
#include "multiplayer/LobbyManager.hpp"
#include <algorithm>
#include <cstring>
#include <iostream>

Game::Game(LobbyManager* manager, int id, int maxPlayers)
    : manager(manager), id(id), maxPlayers(maxPlayers),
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
      }) {
    // charge le monde (arbres, camps, animaux, etc.)
    loadWorld();
    // démarre la boucle de jeu dans un thread séparé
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
                
                // vérifie si la partie est terminée
                if (gameStarted) {
                    winnerId = checkGameEnd();
                }
            }
            
            // si quelqu'un a gagné, termine la partie
            if (winnerId != -1) {
                manager->onGameEnd(id, winnerId);
                return; 
            }
            
            // met à jour la météo
            weather.tick();
            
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
    // appelle onTick sur chaque entité pour qu'elle se mette à jour
    for (auto& pair : entities) {
        pair.second->onTick(deltaTime);
    }
}

void Game::queueMove(Entity* entity) {
    // quand une entité bouge, on la met en file pour broadcast réseau
    network.queueMove(entity);
}

bool Game::addPlayer(int clientSocket) {
    int playerId;
    {
        std::lock_guard<std::mutex> lock(mutex);
        
        // vérifie que le joueur n'est pas déjà connecté
        if (players.hasPlayer(clientSocket)) {
            return false;
        }
        
        // vérifie qu'il reste de la place
        if ((int)clients.size() >= maxPlayers) {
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
    Message::send(clientSocket, MessageType::S2C_LOBBY_JOINED, &packet, sizeof(packet));
    
    // envoie l'état complet du monde au nouveau joueur
    network.sendInitialState(clientSocket, entities, chat.getChatHistory(), vr.getVRPlayers());
    network.sendCampEntities(clientSocket, camps);
    
    // démarre la partie si tous les joueurs sont là
    checkAutoStart();
    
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
            }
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

std::vector<int> Game::getPlayersCopy() const {
    std::lock_guard<std::mutex> lock(mutex);
    return clients;
}

void Game::checkAutoStart() {
    std::lock_guard<std::mutex> lock(mutex);
    if (gameStarted) return;
    if ((int)clients.size() >= maxPlayers) {
        startGame();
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
    startTime = std::chrono::steady_clock::now();

    // attribue un camp à chaque joueur et initialise leur or
    players.assignCampsToPlayers(camps);
    
    // informe tous les clients de qui possède quel camp
    for (int socket : clients) {
        network.sendCampEntities(socket, camps);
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
        if (campOwner != playerId && campOwner != 0) {
            return;
        }
        
        int entityIdBefore = nextEntityId;
        
        camp->onInteract(packet->actionType, packet->troopType);
        
        // envoie les nouvelles entités créées à tous les clients
        for (auto& entityPair : entities) {
            if (entityPair.first >= entityIdBefore) {
                Troop* troop = dynamic_cast<Troop*>(entityPair.second.get());
                if (troop) {
                    // rattache la troupe au camp
                    troop->setCampId(camp->getCampId());
                    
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
        
        for (int socket : clients) {
            network.sendCampEntities(socket, camps);
        }
    }
}

Entity* Game::spawnTroop(float x, float y, float z, int troopType) {
    switch (static_cast<TroopType>(troopType)) {
        case TroopType::INFANTRY:
            return createMovingEntity<Infantry>(x, y, z);
        case TroopType::SUPPORT:
            return createMovingEntity<Support>(x, y, z);
        case TroopType::HEALER:
            return createMovingEntity<Healer>(x, y, z);
        case TroopType::RANGE:
            return createMovingEntity<Range>(x, y, z);
        case TroopType::HEAVY:
            return createMovingEntity<Heavy>(x, y, z);
        case TroopType::ANTI_ARMOR:
            return createMovingEntity<AntiArmor>(x, y, z);
        case TroopType::MORTAR:
            return createMovingEntity<Mortar>(x, y, z);
        default:
            return createMovingEntity<Infantry>(x, y, z);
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

void Game::loadWorld() {
    World::loadDefault(*this);
}

Entity* Game::createStaticEntity(float x, float y, float z, 
                                  float rotX, float rotY, float rotZ, 
                                  float scale, int animId, const std::string& model) {
    return createEntityInternal<Entity>(x, y, z, rotX, rotY, rotZ, scale, animId, model);
}


int Game::checkGameEnd() {
//if (!gameStarted) return -1;
//
//auto now = std::chrono::steady_clock::now();
//auto elapsed = std::chrono::duration_cast<std::chrono::seconds>(now - startTime).count();
//
//if (elapsed >= GAME_DURATION_SECONDS) {
//    int winnerId = 0;
//    if (!players.empty()) {
//        winnerId = players.begin()->first;
//    }
//    
//    PacketGameEnd packet;
//    packet.winnerId = winnerId;
//    broadcast(MessageType::S2C_GAME_END, &packet, sizeof(packet));
//    
//    gameStarted = false;
//    return winnerId;
//
    return -1;
}

