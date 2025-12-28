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
    
    // génère 5 fighters par île (6 îles = 30 fighters)
    for (int island = 0; island < 6; island++) {
        float islandX = islandPositions[island][0];
        float islandY = islandPositions[island][1];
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
    
    // génère 15 chevaux à des positions aléatoires sur l'île
    for (int i = 0; i < 15; i++) {
        float angle = (float)(rand() % 360) * 3.14159f / 180.0f;
        float dist = 3.0f + (rand() % 100) / 10.0f; // distance 3 à 13 du centre
        float x = dist * std::cos(angle);
        float z = dist * std::sin(angle);
        float rotY = (float)(rand() % 360) * 3.14159f / 180.0f;
        addEntity<Horse>(x, 0.0f, z, 0.0f, rotY, 0.0f, 1.0f);
    }
    
    // génération d'un champ de fleurs sur l'herbe
    int flowersToSpawn = 100;
    float islandRadius = 20.0f;
    float grassBaseRadius = islandRadius * 0.92f;
    float varScale = 6.0f;
    float varAmp = 0.03f;
    
    for (int i = 0; i < flowersToSpawn; i++) {
        float angle = (float)(rand() % 3600) / 10.0f * (3.14159f / 180.0f);
        float variation = std::sin(angle * varScale) * varAmp + std::cos(angle * (varScale + 3.0f)) * (varAmp * 0.6f);
        float maxRadiusAtAngle = grassBaseRadius * (1.0f + variation);
        float dist = ((float)(rand() % 1000) / 1000.0f) * (maxRadiusAtAngle - 0.5f);
        
        float x = dist * cos(angle);
        float z = dist * sin(angle);
        
        // exclure la zone du campfire
        float distToCampfire = std::sqrt(std::pow(x - (-2.0f), 2) + std::pow(z, 2));
        if (distToCampfire < 2.0f) {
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

        // met à jour les systèmes autoritaires (mouvements, IA, etc.)
        updateAuthoritativeSystems(deltaTime);

        // environ 60 FPS
        std::this_thread::sleep_for(std::chrono::milliseconds(16));
    }
}

void Game::updateAuthoritativeSystems(float deltaTime) {
    std::lock_guard<std::recursive_mutex> lock(mutex);
    
    // timer pour sync périodique des positions (toutes les 500ms)
    syncTimer += deltaTime;
    
    bool shouldSync = syncTimer >= 0.5f;
    if (shouldSync) {
        syncTimer = 0.0f;
    }

    // met à jour toutes les entités
    onTick(deltaTime);
    
    // broadcast périodique des positions pour synchronisation autoritaire
    if (shouldSync) {
        for (auto& pair : entities) {
            // on envoie la position actuelle du serveur
            broadcastEntityPosition(pair.second.get());
        }
    }
}

void Game::onTick(float deltaTime) {
    for (auto& pair : entities) {
        pair.second->onTick(deltaTime);
    }
}

void Game::broadcastEntityPosition(Entity* entity) {
    PacketEntityPosition packet;
    packet.id = entity->getId();
    EntityState state = entity->getState();
    packet.x = state.x;
    packet.y = state.y;
    packet.z = state.z;
    broadcast(MessageType::S2C_ENTITY_POSITION, &packet, sizeof(packet));
}

void Game::broadcastEntityRotation(Entity* entity) {
    PacketEntityRotation packet;
    packet.id = entity->getId();
    EntityState state = entity->getState();
    packet.rotX = state.rotX;
    packet.rotY = state.rotY;
    packet.rotZ = state.rotZ;
    broadcast(MessageType::S2C_ENTITY_ROTATION, &packet, sizeof(packet));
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

void Game::broadcastEntityMove(Entity* entity) {
    PacketEntityMove packet;
    packet.id = entity->getId();
    EntityState state = entity->getState();
    packet.destX = state.destX;
    packet.destY = state.destY;
    packet.destZ = state.destZ;
    packet.velX = state.velX;
    packet.velY = state.velY;
    packet.velZ = state.velZ;
    packet.moveAnimId = state.animId;
    packet.finalAnimId = state.finalAnimId;
    broadcast(MessageType::S2C_ENTITY_MOVE, &packet, sizeof(packet));
}

int Game::addPlayer(int clientSocket) {
    std::lock_guard<std::recursive_mutex> lock(mutex);
    clients.push_back(clientSocket);

    // collecte tous les packets EntityCreate pour un envoi batch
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
    
    // envoie tous les packets en un seul batch
    Message::sendBatches(clientSocket, MessageType::S2C_ENTITY_CREATE, packetPtrs, sizeof(PacketEntityCreate));

    std::cout << "Player added. Socket: " << clientSocket << " (sent " << createPackets.size() << " entities in batch)" << std::endl;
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
    std::lock_guard<std::recursive_mutex> lock(mutex);
    for (int socket : clients) {
        Message::send(socket, type, data, size);
    }
}
