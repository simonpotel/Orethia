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
}

Game::~Game() {}

int Game::addPlayer(int clientSocket) {
    std::lock_guard<std::recursive_mutex> lock(mutex);
    clients.push_back(clientSocket);

    // collecte tous les packets EntityCreate pour un envoi batch
    std::vector<PacketEntityCreate> createPackets;
    std::vector<const void*> packetPtrs;
    
    createPackets.reserve(entities.size());
    for (const auto& pair : entities) {
        PacketEntityCreate createPacket;
        createPacket.state = pair.second->getState();
        createPackets.push_back(createPacket);
    }
    
    // crée les pointeurs vers chaque packet
    for (const auto& packet : createPackets) {
        packetPtrs.push_back(&packet);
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
