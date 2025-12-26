#include <cmath>
#include "../../includes/game/Game.hpp"
#include "../../includes/multiplayer/Lobby.hpp"
#include <algorithm>
#include <iostream>

Game::Game(Lobby* lobby) : lobby(lobby), nextEntityId(1) {
    entities[nextEntityId++] = std::make_unique<House>(1, 0.0f, 0.0f, 11.0f, 0.0f, 11.5f, 0.0f, 200.0f);
    entities[nextEntityId++] = std::make_unique<Whale>(2, -31.0f, 0.0f, -27.0f, -146.9f, 0.0f, 0.0f, 300.0f);
    entities[nextEntityId++] = std::make_unique<CampFire>(3, -2.0f, 0.0f, 0.0f, 0.0f, -22.9f, 0.0f, 0.035f);
    entities[nextEntityId++] = std::make_unique<Ship>(4, 1.0f, -0.3f, -36.5f, 0.0f, 0.0f, 0.0f, 300.0f);
    entities[nextEntityId++] = std::make_unique<Island>(5, 61.5f, 0.0f, 0.0f, 0.0f, 0.0f, 0.0f, 0.40f);
    entities[nextEntityId++] = std::make_unique<Shark>(6, 24.5f, 0.0f, -30.5f, -103.1f, 0.0f, 0.0f, 200.0f);
    entities[nextEntityId++] = std::make_unique<Bridge>(8, 22.0f, 5.0f, -1.0f, 0.0f, 0.0f, 0.0f, 400.0f);
    entities[nextEntityId++] = std::make_unique<Horse>(9, 2.5f, 0.0f, -4.5f, 0.0f, 0.0f, 0.0f, 1.0f, 9);
    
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
        
        float distToCampfire = std::sqrt(std::pow(x - (-2.0f), 2) + std::pow(z - 0.0f, 2));
        if (distToCampfire < 2.0f) {
            i--; // on réessaie cette itération
            continue;
        }

        float rotY = (float)(rand() % 360);
        
        int id = nextEntityId++;
        entities[id] = std::make_unique<PinkFlowerCorail>(id, x, 0.0f, z, 0.0f, rotY, 0.0f, 0.4f);
    }
}

Game::~Game() {}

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
    for (int socket : clients) {
        Message::send(socket, type, data, size);
    }
}
