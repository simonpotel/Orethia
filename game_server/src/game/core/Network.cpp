#include "game/core/Network.hpp"
#include "game/entities/Entity.hpp"
#include "game/entities/Troop.hpp"
#include "game/camps/Camp.hpp"
#include "game/camps/Region.hpp"
#include "game/entities/TroopGroup.hpp"
#include <algorithm>
#include <cstring>
#include <iostream>

void Network::queueMove(Entity* entity) {
    pendingMoves.insert(entity->getId());
}

void Network::broadcast(MessageType type, const void* data, int size) {
    for (int socket : clientSockets) {
        if (!Message::send(socket, type, data, size)) {
            std::cerr << "[NET_BROADCAST] ERROR socket=" << socket
                      << " type=" << static_cast<int>(type)
                      << " size=" << size
                      << std::endl;
        }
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
        
        if (packets.size() >= 40) {
            std::cout << "[NET_MOVES] flushing moves count=" << packets.size()
                      << " clients=" << clientSockets.size()
                      << " packetSize=" << sizeof(PacketEntityMove)
                      << std::endl;
        }

        // envoie tous les mouvements en batch à chaque client
        for (int socket : clientSockets) {
            if (!Message::sendBatches(socket, MessageType::S2C_ENTITY_MOVE, ptrs, sizeof(PacketEntityMove))) {
                std::cerr << "[NET_MOVES] ERROR socket=" << socket
                          << " count=" << packets.size()
                          << std::endl;
            }
        }
        pendingMoves.clear();
    }
}

void Network::sendInitialState(int clientSocket, const std::map<int, std::unique_ptr<Entity>>& entities,
                                     const std::vector<ChatMessageData>& chatHistory,
                                     const std::map<int, PacketVRPosition>& vrPlayers) {
    Message::send(clientSocket, MessageType::S2C_START_LOAD, nullptr, 0);

    // sépare les entités normales et les troupes
    std::vector<PacketEntityCreate> entityPackets;
    std::vector<const void*> entityPtrs;
    std::vector<PacketTroopCreate> troopPackets;
    std::vector<const void*> troopPtrs;
    
    for (const auto& pair : entities) {
        Troop* troop = dynamic_cast<Troop*>(pair.second.get());
        if (troop) {
            PacketTroopCreate tp;
            tp.entityState = troop->getState();
            tp.troopState.id = troop->getId();
            tp.troopState.troopType = static_cast<int>(troop->getTroopType());
            tp.troopState.campId = troop->getCampId();
            tp.troopState.price = troop->getPrice();
            tp.troopState.hp = troop->getHp();
            tp.troopState.maxHp = troop->getMaxHp();
            tp.troopState.damage = troop->getDamage();
            tp.troopState.hitSpeed = troop->getHitSpeed();
            tp.troopState.buildTime = troop->getBuildTime();
            tp.troopState.walkSpeed = troop->getWalkSpeed();
            tp.troopState.range = troop->getRange();
            tp.troopState.ownerId = troop->getOwnerId();
            troopPackets.push_back(tp);
        } else {
            PacketEntityCreate ep;
            ep.state = pair.second->getState();
            entityPackets.push_back(ep);
        }
    }
    
    for (auto& p : entityPackets) entityPtrs.push_back(&p);
    for (auto& p : troopPackets) troopPtrs.push_back(&p);
    
    // envoie les entités normales
    if (!entityPtrs.empty()) {
        Message::sendBatches(clientSocket, MessageType::S2C_ENTITY_CREATE, entityPtrs, sizeof(PacketEntityCreate));
    }
    
    // envoie les troupes
    if (!troopPtrs.empty()) {
        Message::sendBatches(clientSocket, MessageType::S2C_TROOP_CREATE, troopPtrs, sizeof(PacketTroopCreate));
    }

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

void Network::sendCampEntity(int clientSocket, const Camp& camp) {
    PacketCampEntities packet;
    memset(&packet, 0, sizeof(packet));

    packet.campId = camp.getCampId();
    packet.x = camp.getX();
    packet.y = camp.getY();
    packet.z = camp.getZ();
    packet.ownerId = camp.getOwnerId();

    packet.troopCount = 0;
    packet.otherCount = 0;
    packet.captureProgress = camp.getCaptureProgress();
    packet.capturingPlayerId = camp.getCapturingPlayerId();
    packet.campType = static_cast<int>(camp.getKind());
    packet.recruitmentCooldownRemaining = camp.getRecruitmentCooldownRemaining();
    packet.recruitmentCooldownTotal = camp.getRecruitmentCooldownDuration();
    packet.troopPriceMultiplier = camp.getTroopPriceMultiplier();

    for (Entity* entity : camp.getStaticEntities()) {
        if (!entity) continue;
        if (packet.otherCount < 50) {
            packet.otherIds[packet.otherCount++] = entity->getId();
        }
    }

    for (TroopGroup* group : camp.getGroups()) {
        if (!group) continue;
        for (Troop* troop : group->troops) {
            if (!troop) continue;
            if (packet.troopCount < 50) {
                packet.troopIds[packet.troopCount++] = troop->getId();
            }
        }
    }

    Message::send(clientSocket, MessageType::S2C_CAMP_ENTITIES, &packet, sizeof(packet));
}

void Network::sendCampEntities(int clientSocket, const std::vector<std::unique_ptr<Camp>>& camps) {
    for (const auto& camp : camps) {
        sendCampEntity(clientSocket, *camp);
    }
}

void Network::sendRegions(int clientSocket, const std::vector<Region>& regions) {
    // un packet par region (taille fixe). simple et lisible côté client.
    for (const Region& region : regions) {
        PacketRegion packet;
        std::memset(&packet, 0, sizeof(packet));
        packet.regionId = region.id;
        // borne stricte pour ne pas dépasser le buffer fixe (16 camps max par region)
        const int maxIds = static_cast<int>(sizeof(packet.campIds) / sizeof(packet.campIds[0]));
        packet.campCount = std::min(static_cast<int>(region.campIds.size()), maxIds);
        for (int i = 0; i < packet.campCount; ++i) {
            packet.campIds[i] = region.campIds[i];
        }
        packet.colorR = region.colorR;
        packet.colorG = region.colorG;
        packet.colorB = region.colorB;
        packet.centerX = region.centerX;
        packet.centerZ = region.centerZ;
        packet.controllingPlayerId = region.controllingPlayerId;
        Message::send(clientSocket, MessageType::S2C_REGION_LIST, &packet, sizeof(packet));
    }
}
