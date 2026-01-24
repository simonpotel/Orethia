#include "game/core/Network.hpp"
#include "game/entities/Entity.hpp"
#include "game/camps/Camp.hpp"
#include <cstring>
#include <iostream>

void Network::queueMove(Entity* entity) {
    pendingMoves.insert(entity->getId());
}

void Network::broadcast(MessageType type, const void* data, int size) {
    for (int socket : clientSockets) {
        Message::send(socket, type, data, size);
    }
}

void Network::flushPendingMoves(const std::map<int, std::unique_ptr<Entity>>& entities) {
    if (clientSockets.empty()) return;

    if (!pendingMoves.empty()) {
        // prépare les paquets de mouvement pour toutes les entités qui ont bougé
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
        
        // envoie tous les mouvements en batch à chaque client
        for (int socket : clientSockets) {
            Message::sendBatches(socket, MessageType::S2C_ENTITY_MOVE, ptrs, sizeof(PacketEntityMove));
        }
        pendingMoves.clear();
    }
}

void Network::sendInitialState(int clientSocket, const std::map<int, std::unique_ptr<Entity>>& entities,
                                     const std::vector<ChatMessageData>& chatHistory,
                                     const std::map<int, PacketVRPosition>& vrPlayers) {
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

void Network::sendCampEntities(int clientSocket, const std::vector<std::unique_ptr<Camp>>& camps) {
    for (const auto& camp : camps) {
        PacketCampEntities packet;
        memset(&packet, 0, sizeof(packet));
        
        packet.campId = camp->getCampId();
        packet.x = camp->getX();
        packet.y = camp->getY();
        packet.z = camp->getZ();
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
