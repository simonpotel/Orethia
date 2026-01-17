#include <cmath>
#include "game/Game.hpp"
#include "game/WorldLoader.hpp"
#include "multiplayer/LobbyManager.hpp"
#include <algorithm>
#include <iostream>
#include <cstring>

Game::Game(LobbyManager* manager, int id, int maxPlayers)
    : manager(manager), id(id), maxPlayers(maxPlayers), nextPlayerId(1), 
      nextEntityId(1), nextCampId(0), isRunning(true) {
    loadWorld();
    gameLoopThread = std::thread(&Game::runAuthoritativeLoop, this);
}

Game::~Game() {
    isRunning = false;
    if (gameLoopThread.joinable()) {
        gameLoopThread.join();
    }
}

void Game::runAuthoritativeLoop() {
    auto lastTime = std::chrono::steady_clock::now();
    
    while (isRunning) {
        auto currentTime = std::chrono::steady_clock::now();
        float deltaTime = std::chrono::duration<float>(currentTime - lastTime).count();
        lastTime = currentTime;



        int winnerId = -1;
        {
            std::lock_guard<std::mutex> lock(mutex);
            

            onTick(deltaTime);
            
            tickCounter++;
            if (tickCounter >= BROADCAST_INTERVAL) {
                tickCounter = 0;
                flushPendingBroadcasts();
            }
            
                if (gameStarted) {
                    winnerId = checkGameEnd();
                }
        }
        
        if (winnerId != -1) {
            manager->onGameEnd(id, winnerId);
            return; 
        }
        
        weatherTimer++;
        if (weatherTimer >= WEATHER_CHANGE_INTERVAL) {
            weatherTimer = 0;
            cyclicWeatherChange();
        }
        
        std::this_thread::sleep_for(std::chrono::milliseconds(16));
    }
}

void Game::onTick(float deltaTime) {
    for (auto& pair : entities) {
        pair.second->onTick(deltaTime);
    }
}

void Game::queueMove(Entity* entity) {
    pendingMoves.insert(entity->getId());
}

void Game::flushPendingBroadcasts() {
    if (clients.empty()) return;

    if (!pendingMoves.empty()) {
        std::vector<PacketEntityMove> packets;
        std::vector<const void*> ptrs;
        packets.reserve(pendingMoves.size());
        
        for (int eid : pendingMoves) {
            auto it = entities.find(eid);
            if (it == entities.end()) continue;
            EntityState s = it->second->getState();
            PacketEntityMove p;
            p.id = eid;
            p.x = s.x; p.y = s.y; p.z = s.z;
            p.rotX = s.rotX; p.rotY = s.rotY; p.rotZ = s.rotZ;
            p.destX = s.destX; p.destY = s.destY; p.destZ = s.destZ;
            p.velX = s.velX; p.velY = s.velY; p.velZ = s.velZ;
            p.moveAnimId = s.animId;
            p.finalAnimId = s.finalAnimId;
            packets.push_back(p);
        }
        for (auto& p : packets) ptrs.push_back(&p);
        
        for (int socket : clients) {
            Message::sendBatches(socket, MessageType::S2C_ENTITY_MOVE, ptrs, sizeof(PacketEntityMove));
        }
        pendingMoves.clear();
    }
}

bool Game::addPlayer(int clientSocket) {
    int playerId;
    {
        std::lock_guard<std::mutex> lock(mutex);
        
        auto it = std::find(clients.begin(), clients.end(), clientSocket);
        if (it != clients.end()) {
            return false;
        }
        
        if ((int)clients.size() >= maxPlayers) {
            return false;
        }
        
    clients.push_back(clientSocket);
        playerId = nextPlayerId++;
        playerIds[clientSocket] = playerId;
        players[playerId] = std::make_unique<Player>(playerId, 0);
    }
    
    PacketLobbyJoined packet;
    packet.lobbyId = id;
    packet.success = true;
    packet.playerId = playerId;
    Message::send(clientSocket, MessageType::S2C_LOBBY_JOINED, &packet, sizeof(packet));
    
    sendInitialState(clientSocket);
    
    std::cout << "Player " << playerId << " joined game " << id << " (" << clients.size() << "/" << maxPlayers << ")" << std::endl;
    
    checkAutoStart();
    
    return true;
}

void Game::removePlayer(int clientSocket) {
    int playerId = -1;
    {
        std::lock_guard<std::mutex> lock(mutex);
        
        auto it = std::find(clients.begin(), clients.end(), clientSocket);
        if (it != clients.end()) {
            playerId = playerIds[clientSocket];
            clients.erase(it);
            playerIds.erase(clientSocket);
            players.erase(playerId);
            
            if (playerEntities.find(clientSocket) != playerEntities.end()) {
                int eid = playerEntities[clientSocket];
                entities.erase(eid);
                playerEntities.erase(clientSocket);
                PacketEntityDelete deletePacket;
                deletePacket.id = eid;
                broadcast(MessageType::S2C_ENTITY_DELETE, &deletePacket, sizeof(deletePacket));
            }

            if (vrPlayers.find(playerId) != vrPlayers.end()) {
                vrPlayers.erase(playerId);
                PacketVRPlayerUpdate update;
                memset(&update, 0, sizeof(update));
                update.playerId = playerId;
                update.isActive = false;
                broadcast(MessageType::S2C_VR_PLAYER_UPDATE, &update, sizeof(update));
            }
        }
    }
    
    if (playerId != -1) {
        std::cout << "Player " << playerId << " removed from game " << id << std::endl;
    }
}

bool Game::hasPlayer(int clientSocket) const {
    std::lock_guard<std::mutex> lock(mutex);
    return std::find(clients.begin(), clients.end(), clientSocket) != clients.end();
}

int Game::getPlayerId(int clientSocket) const {
    std::lock_guard<std::mutex> lock(mutex);
    auto it = playerIds.find(clientSocket);
    return (it != playerIds.end()) ? it->second : -1;
}

std::vector<int> Game::getPlayersCopy() const {
    std::lock_guard<std::mutex> lock(mutex);
    return clients;  // Returns a copy
}

int Game::getId() const {
    return id;
}

int Game::getPlayerCount() const {
    std::lock_guard<std::mutex> lock(mutex);
    return clients.size();
}

int Game::getMaxPlayers() const {
    return maxPlayers;
}

bool Game::isGameStarted() const {
    return gameStarted;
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
    
    for (int socket : clients) {
        Message::send(socket, MessageType::S2C_GAME_START, &packet, sizeof(packet));
    }
    
    onGameStarted();
    
    std::cout << "Game " << id << " started" << std::endl;
}

void Game::onGameStarted() {
    gameStarted = true;
    startTime = std::chrono::steady_clock::now();

    // assigne les camps aux joueurs
    int playerIndex = 0;
    for (auto& pair : players) {
        int playerId = pair.first;
        
        // initialise l'or
        pair.second->setGold(100);
        PacketPlayerGoldUpdate p;
        p.playerId = playerId;
        p.gold = pair.second->getGold();
        broadcast(MessageType::S2C_PLAYER_GOLD_UPDATE, &p, sizeof(p));
        
        // assigne un camp à ce joueur
        if (playerIndex < (int)camps.size()) {
            camps[playerIndex]->setOwnerId(playerId);
            std::cout << "Camp " << playerIndex << " assigned to player " << playerId << std::endl;
        }
        playerIndex++;
    }
    
    // envoie les mises à jour de propriété des camps à tous les clients
    for (int socket : clients) {
        sendCampEntities(socket);
    }
}

void Game::sendInitialState(int clientSocket) {
    std::lock_guard<std::mutex> lock(mutex);

    std::vector<PacketEntityCreate> createPackets;
    std::vector<const void*> packetPtrs;
    
    createPackets.resize(entities.size());
    packetPtrs.reserve(entities.size());
    
    int i = 0;
    for (const auto& pair : entities) {
        createPackets[i].state = pair.second->getState();
        packetPtrs.push_back(&createPackets[i]);
        i++;
    }
    
    Message::sendBatches(clientSocket, MessageType::S2C_ENTITY_CREATE, packetPtrs, sizeof(PacketEntityCreate));

    sendCampEntities(clientSocket);

    if (!chatHistory.empty()) {
        PacketChatList chatPacket;
        chatPacket.count = 0;
        int max = 20;
        int start = chatHistory.size() > max ? chatHistory.size() - max : 0;
        for (int j = start; j < (int)chatHistory.size(); ++j) {
            chatPacket.messages[chatPacket.count] = chatHistory[j];
            chatPacket.count++;
        }
        Message::send(clientSocket, MessageType::S2C_CHAT_LIST, &chatPacket, sizeof(chatPacket));
    }

    for (const auto& pair : vrPlayers) {
        if (pair.second.isActive) {
            PacketVRPlayerUpdate update;
            update.playerId = pair.first;
            update.x = pair.second.x;
            update.y = pair.second.y;
            update.z = pair.second.z;
            update.rotX = pair.second.rotX;
            update.rotY = pair.second.rotY;
            update.rotZ = pair.second.rotZ;
            update.isActive = true;
            
            Message::send(clientSocket, MessageType::S2C_VR_PLAYER_UPDATE, &update, sizeof(update));
        }
    }
}

void Game::broadcast(MessageType type, const void* data, int size) {
    for (int socket : clients) {
        Message::send(socket, type, data, size);
    }
}

void Game::onVRPositionReceive(int clientSocket, PacketVRPosition* position) {
    std::lock_guard<std::mutex> lock(mutex);
    
    int playerId = -1;
    auto it = playerIds.find(clientSocket);
    if (it != playerIds.end()) {
        playerId = it->second;
    } else {
        return; 
    }
    
    vrPlayers[playerId] = *position;
    
    PacketVRPlayerUpdate update;
    update.playerId = playerId;
    update.x = position->x;
    update.y = position->y;
    update.z = position->z;
    update.rotX = position->rotX;
    update.rotY = position->rotY;
    update.rotZ = position->rotZ;
    update.isActive = position->isActive;
    
    for (int socket : clients) {
        if (socket != clientSocket) {
            Message::send(socket, MessageType::S2C_VR_PLAYER_UPDATE, &update, sizeof(update));
        }
    }
}

void Game::onChatReceive(int clientSocket, const char* message) {
    std::lock_guard<std::mutex> lock(mutex);
    
    ChatMessageData chatMsg;
    memset(&chatMsg, 0, sizeof(chatMsg));
    snprintf(chatMsg.sender, 64, "@[Client %d]", clientSocket);
    strncpy(chatMsg.message, message, 256);
    chatMsg.message[255] = '\0';
    
    chatHistory.push_back(chatMsg);
    
    PacketChatNew packet;
    packet.message = chatMsg;
    
    broadcast(MessageType::S2C_CHAT_NEW, &packet, sizeof(packet));
}

void Game::removeEntity(Entity* entity) {
    if (!entity) return;
    
    int eid = entity->getId();
    pendingMoves.erase(eid);
    entities.erase(eid);
    
    PacketEntityDelete deletePacket;
    deletePacket.id = eid;
    broadcast(MessageType::S2C_ENTITY_DELETE, &deletePacket, sizeof(deletePacket));
}

Camp* Game::getCamp(size_t index) {
    return index < camps.size() ? camps[index].get() : nullptr;
}

size_t Game::getCampCount() const {
    return camps.size();
}

void Game::loadWorld() {
    WorldLoader::loadDefault(*this);
}

Entity* Game::createStaticEntity(float x, float y, float z, 
                                  float rotX, float rotY, float rotZ, 
                                  float scale, int animId, const std::string& model) {
    return createEntityInternal<Entity>(x, y, z, rotX, rotY, rotZ, scale, animId, model);
}

void Game::sendCampEntities(int clientSocket) {
    for (const auto& camp : camps) {
        PacketCampEntities packet;
        memset(&packet, 0, sizeof(packet));
        
        packet.campId = camp->getCampId();
        packet.ownerId = camp->getOwnerId();
        packet.adventurerCount = 0;
        packet.otherCount = 0;
        
        const auto& campEntities = camp->getEntities();
        for (Entity* entity : campEntities) {
            const EntityState state = entity->getState();
            std::string modelPath(state.modelPath);
            
            if (modelPath.find("Adventurer_1.glb") != std::string::npos) {
                if (packet.adventurerCount < 50) {
                    packet.adventurerIds[packet.adventurerCount++] = entity->getId();
                }
            } else {
                if (packet.otherCount < 50) {
                    packet.otherIds[packet.otherCount++] = entity->getId();
                }
            }
        }
        
        Message::send(clientSocket, MessageType::S2C_CAMP_ENTITIES, &packet, sizeof(packet));
    }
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

void Game::cyclicWeatherChange() {
    std::lock_guard<std::mutex> lock(mutex);
    currentWeather = (currentWeather + 1) % 3;
    PacketWeatherChange packet;
    memset(&packet, 0, sizeof(packet));
    packet.weatherId = currentWeather;
    broadcast(MessageType::S2C_WEATHER_CHANGE, &packet, sizeof(packet));
}
