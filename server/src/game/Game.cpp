#include "../../includes/game/Game.hpp"
#include "../../includes/multiplayer/Lobby.hpp"
#include <algorithm>
#include <iostream>
#include <cmath>

Game::Game(Lobby* lobby) : lobby(lobby), nextEntityId(1) {
    addStaticEntity(EntityType::TREE, 0.0f, 0.0f, 0.0f, 0.0f, 0);
    addStaticEntity(EntityType::TREE, 2.0f, 0.0f, 0.0f, 0.0f, 0);
    addStaticEntity(EntityType::TREE, 4.0f, 0.0f, 0.0f, 0.0f, 0);

    // Add flowers around the tree
    for (int i = 0; i < 20; i++) {
        float angle = (float)i * (360.0f / 5.0f);
        float rad = angle * (3.14159f / 180.0f);
        float dist = 2.0f + ((float)(rand() % 100) / 100.0f);
        addStaticEntity(EntityType::PINK_FLOWER_CORAIL, sin(rad) * dist, 0.0f, cos(rad) * dist, (float)(rand() % 360), 0);
    }
    
    for (int i = 0; i < 20; i++) {
        float angle = (float)i * (360.0f / 5.0f) + 36.0f;
        float rad = angle * (3.14159f / 180.0f);
        float dist = 3.0f + ((float)(rand() % 100) / 100.0f);
        addStaticEntity(EntityType::BLUE_FLOWERS, sin(rad) * dist, 0.0f, cos(rad) * dist, (float)(rand() % 360), 0);
    }

    // Add random grass
    for (int i = 0; i < 10000; i++) {
        float angle = (float)(rand() % 360);
        float rad = angle * (3.14159f / 180.0f);
        float dist = 1.0f + ((float)(rand() % 700) / 100.0f); // 1.0 to 8.0 distance
        addStaticEntity(EntityType::GRASS, sin(rad) * dist, 0.0f, cos(rad) * dist, (float)(rand() % 360), 0);
    }
}

Game::~Game() {}

int Game::addPlayer(int clientSocket) {
    std::lock_guard<std::mutex> lock(mutex);
    
    clients.push_back(clientSocket);

    // Create player entity (Horse)
    int id = nextEntityId++;
    float startAngle = (float)(rand() % 360);
    float rad = startAngle * (3.14159f / 180.0f);
    float dist = 5.0f;
    
    entities[id] = Entity::create(id, EntityType::HORSE, sin(rad) * dist, 0.0f, cos(rad) * dist, startAngle + 180.0f, 0); // animId 0 = Idle
    playerEntities[clientSocket] = id;
    
    for (const auto& pair : entities) {
        PacketEntityCreate createPacket;
        createPacket.state = pair.second->getState();
        Message::send(clientSocket, MessageType::S2C_ENTITY_CREATE, &createPacket, sizeof(createPacket));
    }

    // Broadcast new player entity to others
    PacketEntityCreate newPlayerPacket;
    newPlayerPacket.state = entities[id]->getState();
    
    for (int otherSocket : clients) {
        if (otherSocket != clientSocket) {
            Message::send(otherSocket, MessageType::S2C_ENTITY_CREATE, &newPlayerPacket, sizeof(newPlayerPacket));
        }
    }
    
    std::cout << "Player added. Socket: " << clientSocket << " Entity ID: " << id << std::endl;
    return id;
}

void Game::removePlayer(int clientSocket) {
    std::lock_guard<std::mutex> lock(mutex);
    
    auto it = std::find(clients.begin(), clients.end(), clientSocket);
    if (it != clients.end()) {
        clients.erase(it);

        // Remove player entity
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

void Game::addStaticEntity(EntityType type, float x, float y, float z, float rotY, int animId) {
    int id = nextEntityId++;
    entities[id] = Entity::create(id, type, x, y, z, rotY, animId);
}

void Game::broadcast(MessageType type, const void* data, int size) {
    for (int socket : clients) {
        Message::send(socket, type, data, size);
    }
}
