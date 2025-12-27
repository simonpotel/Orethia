#include <cmath>
#include "../../includes/game/Game.hpp"
#include "../../includes/multiplayer/Lobby.hpp"
#include <algorithm>
#include <iostream>

Game::Game(Lobby* lobby) : lobby(lobby), nextEntityId(1), isRunning(true) {
    addEntity<House>(0.0f, 0.0f, 11.0f, 0.0f, 11.5f, 0.0f, 200.0f);
    addEntity<Whale>(-31.0f, 0.0f, -27.0f, -146.9f, 0.0f, 0.0f, 300.0f);
    addEntity<CampFire>(-2.0f, 0.0f, 0.0f, 0.0f, -22.9f, 0.0f, 0.035f);
    addEntity<Ship>(1.0f, -0.3f, -36.5f, 0.0f, 0.0f, 0.0f, 300.0f);
    addEntity<Island>(61.5f, 0.0f, 0.0f, 0.0f, 0.0f, 0.0f, 0.40f);
    addEntity<Island>(-70.0f, 0.0f, -50.0f, 0.0f, 45.0f, 0.0f, 0.35f);
    addEntity<Island>(20.0f, 0.0f, 85.0f, 0.0f, -30.0f, 0.0f, 0.45f);
    addEntity<Island>(-90.0f, 0.0f, 30.0f, 0.0f, 120.0f, 0.0f, 0.30f);
    addEntity<Island>(100.0f, 0.0f, -100.0f, 0.0f, 0.0f, 0.0f, 0.50f);
    addEntity<Island>(-20.0f, 0.0f, -110.0f, 0.0f, -15.0f, 0.0f, 0.40f);
    
    // positions des îles pour spawner les fighters
    float islandPositions[6][3] = {
        {61.5f, 0.0f, 0.0f},
        {-70.0f, 0.0f, -50.0f},
        {20.0f, 0.0f, 85.0f},
        {-90.0f, 0.0f, 30.0f},
        {100.0f, 0.0f, -100.0f},
        {-20.0f, 0.0f, -110.0f}
    };
    
    // génère 5 fighters par île
    for (int island = 0; island < 6; island++) {
        float islandX = islandPositions[island][0];
        float islandZ = islandPositions[island][2];
        
        for (int i = 0; i < 5; i++) {
            float angle = (float)(rand() % 360) * 3.14159f / 180.0f;
            float dist = 25.0f + (rand() % 150) / 10.0f; 
            float x = islandX + dist * std::cos(angle);
            float z = islandZ + dist * std::sin(angle);
            float rotY = (float)(rand() % 360) * 3.14159f / 180.0f;
            addEntity<Fighter>(x, 2.0f, z, 0.0f, rotY, 0.0f, 1.0f);
        }
    }
    
    addEntity<Shark>(24.5f, 0.0f, -30.5f, -103.1f, 0.0f, 0.0f, 200.0f);
    addEntity<Bridge>(22.0f, 5.0f, -1.0f, 0.0f, 0.0f, 0.0f, 400.0f);
    
    // génère 15 chevaux
    for (int i = 0; i < 15; i++) {
        float angle = (float)(rand() % 360) * 3.14159f / 180.0f;
        float dist = 3.0f + (rand() % 100) / 10.0f;
        float x = dist * std::cos(angle);
        float z = dist * std::sin(angle);
        float rotY = (float)(rand() % 360) * 3.14159f / 180.0f;
        addEntity<Horse>(x, 0.0f, z, 0.0f, rotY, 0.0f, 1.0f);
    }
    
    
    // génération des fleurs
    int flowersToSpawn = 100;
    float grassBaseRadius = 20.0f * 0.92f;
    
    for (int i = 0; i < flowersToSpawn; i++) {
        float angle = (float)(rand() % 3600) / 10.0f * (3.14159f / 180.0f);
        float variation = std::sin(angle * 6.0f) * 0.03f + std::cos(angle * 9.0f) * 0.018f;
        float maxRadius = grassBaseRadius * (1.0f + variation);
        float dist = ((float)(rand() % 1000) / 1000.0f) * (maxRadius - 0.5f);
        
        float x = dist * cos(angle);
        float z = dist * sin(angle);
        
        if (std::sqrt((x + 2.0f) * (x + 2.0f) + z * z) < 2.0f) {
            i--;
            continue;
        }

        float rotY = (float)(rand() % 360);
        addEntity<PinkFlowerCorail>(x, 0.0f, z, 0.0f, rotY, 0.0f, 0.4f);
    }
    
    // lance la boucle de jeu autoritaire APRÈS que toutes les entités soient initialisées
    // (évite une race condition où le thread accède aux entités pendant leur création)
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

void Game::queueRotation(Entity* entity) {
    pendingRotations.insert(entity->getId());
}

void Game::queuePosition(Entity* entity) {
    pendingPositions.insert(entity->getId());
}

void Game::flushPendingBroadcasts() {
    if (clients.empty()) return;

    // batch des moves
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

    // batch des rotations
    if (!pendingRotations.empty()) {
        std::vector<PacketEntityRotation> packets;
        std::vector<const void*> ptrs;
        packets.reserve(pendingRotations.size());
        
        for (int id : pendingRotations) {
            auto it = entities.find(id);
            if (it == entities.end()) continue;
            EntityState s = it->second->getState();
            PacketEntityRotation p;
            p.id = id;
            p.rotX = s.rotX; p.rotY = s.rotY; p.rotZ = s.rotZ;
            packets.push_back(p);
        }
        for (auto& p : packets) ptrs.push_back(&p);
        
        for (int socket : clients) {
            Message::sendBatches(socket, MessageType::S2C_ENTITY_ROTATION, ptrs, sizeof(PacketEntityRotation));
        }
        pendingRotations.clear();
    }

    // batch des positions
    if (!pendingPositions.empty()) {
        std::vector<PacketEntityPosition> packets;
        std::vector<const void*> ptrs;
        packets.reserve(pendingPositions.size());
        
        for (int id : pendingPositions) {
            auto it = entities.find(id);
            if (it == entities.end()) continue;
            EntityState s = it->second->getState();
            PacketEntityPosition p;
            p.id = id;
            p.x = s.x; p.y = s.y; p.z = s.z;
            packets.push_back(p);
        }
        for (auto& p : packets) ptrs.push_back(&p);
        
        for (int socket : clients) {
            Message::sendBatches(socket, MessageType::S2C_ENTITY_POSITION, ptrs, sizeof(PacketEntityPosition));
        }
        pendingPositions.clear();
    }
}

void Game::broadcastEntityScale(Entity* entity) {
    PacketEntityScale packet;
    packet.id = entity->getId();
    packet.scale = entity->getState().scale;
    broadcast(MessageType::S2C_ENTITY_SCALE, &packet, sizeof(packet));
}

void Game::broadcastEntityAnim(Entity* entity) {
    PacketEntityAnim packet;
    packet.id = entity->getId();
    packet.animId = entity->getState().animId;
    broadcast(MessageType::S2C_ENTITY_ANIM, &packet, sizeof(packet));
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
