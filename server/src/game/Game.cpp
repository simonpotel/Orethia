#include <cmath>
#include "game/Game.hpp"
#include "multiplayer/Lobby.hpp"
#include <algorithm>
#include <iostream>
#include <cstring>

Game::Game(Lobby* lobby) : lobby(lobby), nextEntityId(1), nextCampId(0), isRunning(true) {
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

        {
            std::lock_guard<std::recursive_mutex> lock(mutex);
            onTick(deltaTime);
            
            tickCounter++;
            if (tickCounter >= BROADCAST_INTERVAL) {
                tickCounter = 0;
                flushPendingBroadcasts();
            }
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
        
        for (int id : pendingMoves) {
            auto it = entities.find(id);
            if (it == entities.end()) continue;
            EntityState s = it->second->getState();
            PacketEntityMove p;
            p.id = id;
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

int Game::addPlayer(int clientSocket) {
    std::lock_guard<std::recursive_mutex> lock(mutex);
    clients.push_back(clientSocket);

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
        for (int i = start; i < (int)chatHistory.size(); ++i) {
            chatPacket.messages[chatPacket.count] = chatHistory[i];
            chatPacket.count++;
        }
        Message::send(clientSocket, MessageType::S2C_CHAT_LIST, &chatPacket, sizeof(chatPacket));
    }

    std::cout << "Player added. Socket: " << clientSocket << " (sent " << createPackets.size() << " entities)" << std::endl;
    return 0;
}

void Game::removePlayer(int clientSocket) {
    std::lock_guard<std::recursive_mutex> lock(mutex);
    auto it = std::find(clients.begin(), clients.end(), clientSocket);
    if (it != clients.end()) {
        clients.erase(it);
        if (playerEntities.find(clientSocket) != playerEntities.end()) {
            int id = playerEntities[clientSocket];
            entities.erase(id);
            playerEntities.erase(clientSocket);
            PacketEntityDelete deletePacket;
            deletePacket.id = id;
            broadcast(MessageType::S2C_ENTITY_DELETE, &deletePacket, sizeof(deletePacket));
        }
        std::cout << "Player removed. Socket: " << clientSocket << std::endl;
    }
}

void Game::broadcast(MessageType type, const void* data, int size) {
    for (int socket : clients) {
        Message::send(socket, type, data, size);
    }
}

void Game::onChatReceive(int clientSocket, const char* message) {
    std::lock_guard<std::recursive_mutex> lock(mutex);
    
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
    
    int id = entity->getId();
    pendingMoves.erase(id);
    entities.erase(id);
    
    PacketEntityDelete deletePacket;
    deletePacket.id = id;
    broadcast(MessageType::S2C_ENTITY_DELETE, &deletePacket, sizeof(deletePacket));
}

void Game::loadWorld() {
    addCamp<Seasonic>(0.0f, 8.0f, 0.0f);
    addCamp<Seasonic>(0.0f, 8.0f, -140.0f);
    addCamp<Seasonic>(0.0f, 8.0f, 140.0f);
    addCamp<Seasonic>(-140.0f, 8.0f, 0.0f);
    addCamp<Seasonic>(140.0f, 8.0f, 0.0f);
}

void Game::sendCampEntities(int clientSocket) {
    std::lock_guard<std::recursive_mutex> lock(mutex);
    
    for (const auto& camp : camps) {
        PacketCampEntities packet;
        memset(&packet, 0, sizeof(packet));
        
        packet.campId = camp->getCampId();
        packet.adventurerCount = 0;
        packet.otherCount = 0;
        
        const auto& entities = camp->getEntities();
        for (Entity* entity : entities) {
            const EntityState state = entity->getState();
            std::string modelPath(state.modelPath);
            
            if (modelPath.find("Adventurer (1).glb") != std::string::npos) {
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
