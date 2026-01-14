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

    createEntity<Entity>(-25.5f, 10.0f, -11.0f, 0.0f, 0.0f, 0.0f, 10.0f, 0, "Assets Nature/Rocks/Moss/1 Color/Round_Rocks/Rock_Round_m_11.glb");
    createEntity<Entity>(-72.5f, 5.5f, -68.0f, 0.0f, 0.0f, 0.0f, 15.0f, 0, "Assets Nature/Rocks/Moss/1 Color/Round_Rocks/Rock_Round_m_16.glb");
    createEntity<Entity>(-61.5f, 7.8f, 113.0f, 0.0f, 0.0f, 0.0f, 4.0f, 0, "Assets Nature/Tree/Automn/Stumps/Oak_Stump_01.glb");
    createEntity<Entity>(-88.5f, 10.0f, 94.5f, 0.0f, 0.6000000000000001f, 0.0f, 20.0f, 0, "Assets Nature/Tree/Automn/Trees/No_Bottoms/Fir_Trees/OneSided/Fir_Tree_OneSided_s_01.glb");
    createEntity<Entity>(-66.5f, 10.0f, 128.0f, 0.0f, 0.6000000000000001f, 0.0f, 20.0f, 0, "Assets Nature/Tree/Automn/Trees/No_Bottoms/Fir_Trees/OneSided/Fir_Tree_OneSided_s_01.glb");
    createEntity<Entity>(-72.5f, 10.0f, 105.5f, 0.0f, -1.0f, 0.0f, 20.0f, 0, "Assets Nature/Tree/Automn/Trees/No_Bottoms/Fir_Trees/OneSided/Fir_Tree_OneSided_s_01.glb");
    createEntity<Entity>(-87.0f, 10.0f, 123.0f, 0.0f, -0.19999999999999996f, 0.0f, 20.0f, 0, "Assets Nature/Tree/Automn/Trees/No_Bottoms/Fir_Trees/OneSided/Fir_Tree_OneSided_s_01.glb");
    createEntity<Entity>(-69.0f, 10.0f, 87.0f, 0.0f, 0.0f, 0.0f, 30.0f, 0, "Assets Nature/Tree/Automn/Trees/No_Bottoms/Fir_Trees/OneSided/Fir_Tree_OneSided_s_06.glb");
    createEntity<Entity>(-93.5f, 7.0f, -118.0f, 0.0f, 0.0f, 0.0f, 3.0f, 0, "Assets Nature/Tree/Normal/Trees_Snow/No_Bottoms/Acacia_Trees/Acacia_Tree_NoLeaves_crk_l_Snow_03.glb");
    createEntity<Entity>(-77.0f, 9.0f, -127.5f, 0.12217303f, 0.2f, 0.0f, 5.0f, 0, "Assets Nature/Tree/Normal/Trees_Snow/No_Bottoms/Acacia_Trees/Acacia_Tree_l_Snow_04.glb");
    createEntity<Entity>(-127.5f, 10.0f, -114.5f, 0.0f, 1.2f, 0.0f, 20.0f, 0, "Assets Nature/Tree/Normal/Trees_Snow/No_Bottoms/Apple_Trees/Apple_Tree_s_Snow_03.glb");
    createEntity<Entity>(-68.0f, 10.0f, -152.5f, 0.0f, -0.4f, 0.0f, 10.0f, 0, "Assets Nature/Tree/Normal/Trees_Snow/With_Bottoms/Fir Trees/Fir_Tree_m_Snow_BT_06.glb");
    createEntity<Entity>(-55.0f, 10.0f, -122.0f, 0.0f, 0.8f, 0.0f, 30.0f, 0, "Assets Nature/Tree/Normal/Trees_Snow/With_Bottoms/Fir Trees/Fir_Tree_s_Snow_BT_06.glb");
    createEntity<Entity>(96.5f, -2.6f, -178.5f, 0.8726645f, -1.9999999999999998f, 0.0f, 1.0f, 0, "Boat.glb");
    createEntity<Entity>(-8.0f, -6.0f, -232.5f, 0.0f, -1.5999999999999999f, 0.0f, 20.0f, 0, "Sail Ship.glb");
    createEntity<Entity>(22.0f, 6.3f, -234.0f, 0.0f, 3.2000000000000006f, 0.0f, 50.0f, 0, "Shipping Port.glb");
    createEntity<Entity>(6.5f, 0.0f, 273.0f, 0.0f, 3.600000000000001f, 0.0f, 8.0f, 0, "Ship.glb");
    createEntity<Entity>(-667.0f, -6.0f, -163.0f, 0.0f, 1.4f, 0.0f, 30.0f, 0, "Sail Ship.glb");
    createEntity<Entity>(-688.0f, -6.0f, -112.0f, 0.0f, 1.4f, 0.0f, 15.0f, 0, "Sail Ship.glb");
    createEntity<Entity>(-665.0f, -6.0f, -217.5f, 0.0f, 1.4f, 0.0f, 15.0f, 0, "Sail Ship.glb");
    createEntity<Entity>(-705.0f, -6.0f, -252.0f, 0.0f, 1.4f, 0.0f, 15.0f, 0, "Sail Ship.glb");
    createEntity<Entity>(-732.0f, -6.0f, -86.5f, 0.0f, 1.4f, 0.0f, 15.0f, 0, "Sail Ship.glb");
    createEntity<Entity>(3.0f, 8.0f, -3.0f, 0.0f, 0.0f, 0.0f, 10.0f, 0, "Assets Nature/Vegetations/Grass/Grass3D/Grass3D_a_05.glb");
    createEntity<Entity>(-39.06474348665298f, 8.0f, -64.89873131775664f, 0.0f, 0.0f, 0.0f, 10.0f, 0, "Assets Nature/Vegetations/Grass/MeshGrass/TwoSided/Grass_c_TwoS_07.glb");
    createEntity<Entity>(44.780529255645895f, 8.0f, 82.0651587999831f, 0.0f, 0.0f, 0.0f, 10.0f, 0, "Assets Nature/Vegetations/Grass/MeshGrass/TwoSided/Grass_d_TwoS_06.glb");
    createEntity<Entity>(48.668747376760116f, 8.0f, -8.864653395629908f, 0.0f, 0.0f, 0.0f, 10.0f, 0, "Assets Nature/Vegetations/Grass/Grass3D/Grass3D_a_01.glb");
    createEntity<Entity>(-113.23720832752133f, 8.0f, 71.22965684165605f, 0.0f, 0.0f, 0.0f, 10.0f, 0, "Assets Nature/Vegetations/Grass/Grass3D/Grass3D_a_07.glb");
    createEntity<Entity>(137.28947898036506f, 8.0f, -37.797305350606706f, 0.0f, 0.0f, 0.0f, 10.0f, 0, "Assets Nature/Vegetations/Grass/MeshGrass/TwoSided/Grass_c_TwoS_07.glb");
    createEntity<Entity>(-101.1610576757532f, 8.0f, 11.559994395198684f, 0.0f, 0.0f, 0.0f, 10.0f, 0, "Assets Nature/Vegetations/Grass/Grass3D/Grass3D_a_07.glb");
    createEntity<Entity>(113.9534920576397f, 8.0f, -12.19649854524315f, 0.0f, 0.0f, 0.0f, 10.0f, 0, "Assets Nature/Vegetations/Grass/MeshGrass/TwoSided/Grass_d_TwoS_06.glb");
    createEntity<Entity>(-81.02823786242774f, 8.0f, 76.39780458953031f, 0.0f, 0.0f, 0.0f, 10.0f, 0, "Assets Nature/Vegetations/Grass/Grass3D/Grass3D_a_04.glb");
    createEntity<Entity>(-17.835820902102338f, 8.0f, -92.89122728509517f, 0.0f, 0.0f, 0.0f, 10.0f, 0, "Assets Nature/Vegetations/Grass/MeshGrass/TwoSided/Grass_c_TwoS_07.glb");
    createEntity<Entity>(-5.77829820468747f, 8.0f, -103.30340126322493f, 0.0f, 0.0f, 0.0f, 10.0f, 0, "Assets Nature/Vegetations/Grass/Grass3D/Grass3D_a_01.glb");
    createEntity<Entity>(-5.679024468556764f, 8.0f, 18.506565234963325f, 0.0f, 0.0f, 0.0f, 10.0f, 0, "Assets Nature/Vegetations/Grass/MeshGrass/TwoSided/Grass_d_TwoS_06.glb");
    createEntity<Entity>(25.71190593690423f, 8.0f, -128.32079536157568f, 0.0f, 0.0f, 0.0f, 10.0f, 0, "Assets Nature/Vegetations/Grass/MeshGrass/TwoSided/Grass_c_TwoS_07.glb");
    createEntity<Entity>(-41.356054991988266f, 8.0f, 138.1589125895627f, 0.0f, 0.0f, 0.0f, 10.0f, 0, "Assets Nature/Vegetations/Grass/Grass3D/Grass3D_a_01.glb");
    createEntity<Entity>(21.849670644360614f, 8.0f, 15.078443204676685f, 0.0f, 0.0f, 0.0f, 10.0f, 0, "Assets Nature/Vegetations/Grass/MeshGrass/TwoSided/Grass_c_TwoS_07.glb");
    createEntity<Entity>(138.71491165021115f, 8.0f, 0.824013310979596f, 0.0f, 0.0f, 0.0f, 10.0f, 0, "Assets Nature/Vegetations/Grass/Grass3D/Grass3D_a_07.glb");
    createEntity<Entity>(81.22719863743417f, 8.0f, -29.316196680886655f, 0.0f, 0.0f, 0.0f, 10.0f, 0, "Assets Nature/Vegetations/Grass/MeshGrass/TwoSided/Grass_d_TwoS_06.glb");
    createEntity<Entity>(119.61538813232166f, 8.0f, 53.57042574180958f, 0.0f, 0.0f, 0.0f, 10.0f, 0, "Assets Nature/Vegetations/Grass/Grass3D/Grass3D_a_07.glb");
    createEntity<Entity>(-22.99801451165832f, 8.0f, -79.78915703256489f, 0.0f, 0.0f, 0.0f, 10.0f, 0, "Assets Nature/Vegetations/Grass/MeshGrass/TwoSided/Grass_d_TwoS_06.glb");
    createEntity<Entity>(-27.390593048779305f, 8.0f, -56.34209507963064f, 0.0f, 0.0f, 0.0f, 10.0f, 0, "Assets Nature/Vegetations/Grass/Grass3D/Grass3D_a_07.glb");
    createEntity<Entity>(-32.96468361642581f, 8.0f, -18.171420037577573f, 0.0f, 0.0f, 0.0f, 10.0f, 0, "Assets Nature/Vegetations/Grass/MeshGrass/TwoSided/Grass_c_TwoS_07.glb");
    createEntity<Entity>(-85.39293336084688f, 8.0f, 121.34921995300299f, 0.0f, 0.0f, 0.0f, 10.0f, 0, "Assets Nature/Vegetations/Grass/Grass3D/Grass3D_a_07.glb");
    createEntity<Entity>(103.38098813548542f, 8.0f, 49.42408048155789f, 0.0f, 0.0f, 0.0f, 10.0f, 0, "Assets Nature/Vegetations/Grass/MeshGrass/TwoSided/Grass_c_TwoS_07.glb");
    createEntity<Entity>(-24.04353188366535f, 8.0f, -133.8122107621385f, 0.0f, 0.0f, 0.0f, 10.0f, 0, "Assets Nature/Vegetations/Grass/MeshGrass/TwoSided/Grass_d_TwoS_06.glb");
    createEntity<Entity>(-55.49849408692913f, 8.0f, -126.37085100069453f, 0.0f, 0.0f, 0.0f, 10.0f, 0, "Assets Nature/Vegetations/Grass/Grass3D/Grass3D_a_04.glb");
    createEntity<Entity>(-82.98831770397521f, 8.0f, -37.746930619227555f, 0.0f, 0.0f, 0.0f, 10.0f, 0, "Assets Nature/Vegetations/Grass/MeshGrass/TwoSided/Grass_c_TwoS_07.glb");
    createEntity<Entity>(-45.220218204343695f, 8.0f, 105.67308839332397f, 0.0f, 0.0f, 0.0f, 10.0f, 0, "Assets Nature/Vegetations/Grass/MeshGrass/TwoSided/Grass_d_TwoS_06.glb");
    createEntity<Entity>(41.240063152374546f, 8.0f, -25.150464234114455f, 0.0f, 0.0f, 0.0f, 10.0f, 0, "Assets Nature/Vegetations/Grass/MeshGrass/TwoSided/Grass_d_TwoS_06.glb");
    createEntity<Entity>(-95.25060332845725f, 8.0f, 10.891989616285754f, 0.0f, 0.0f, 0.0f, 10.0f, 0, "Assets Nature/Vegetations/Grass/Grass3D/Grass3D_a_04.glb");
    createEntity<Entity>(28.796540535142455f, 8.0f, 73.9842889750612f, 0.0f, 0.0f, 0.0f, 10.0f, 0, "Assets Nature/Vegetations/Grass/MeshGrass/TwoSided/Grass_c_TwoS_07.glb");
    createEntity<Entity>(-130.22429597289445f, 8.0f, -59.928945631777346f, 0.0f, 0.0f, 0.0f, 10.0f, 0, "Assets Nature/Vegetations/Grass/MeshGrass/TwoSided/Grass_d_TwoS_06.glb");
    createEntity<Entity>(128.42071229393565f, 8.0f, 76.15507387775952f, 0.0f, 0.0f, 0.0f, 10.0f, 0, "Assets Nature/Vegetations/Grass/Grass3D/Grass3D_a_07.glb");
    createEntity<Entity>(-114.95978927224014f, 8.0f, 73.44699055938925f, 0.0f, 0.0f, 0.0f, 10.0f, 0, "Assets Nature/Vegetations/Grass/MeshGrass/TwoSided/Grass_d_TwoS_06.glb");
    createEntity<Entity>(-36.15269455675297f, 8.0f, 82.9287312271736f, 0.0f, 0.0f, 0.0f, 10.0f, 0, "Assets Nature/Vegetations/Grass/Grass3D/Grass3D_a_04.glb");
    createEntity<Entity>(119.32511786458518f, 8.0f, -14.92712227906353f, 0.0f, 0.0f, 0.0f, 10.0f, 0, "Assets Nature/Vegetations/Grass/MeshGrass/TwoSided/Grass_d_TwoS_06.glb");
    createEntity<Entity>(109.08466737604014f, 8.0f, 99.4971207087884f, 0.0f, 0.0f, 0.0f, 10.0f, 0, "Assets Nature/Vegetations/Grass/MeshGrass/TwoSided/Grass_c_TwoS_07.glb");
    createEntity<Entity>(-72.60394507360003f, 8.0f, -50.217219619743425f, 0.0f, 0.0f, 0.0f, 10.0f, 0, "Assets Nature/Vegetations/Grass/Grass3D/Grass3D_a_01.glb");
    createEntity<Entity>(-14.195500661872671f, 8.0f, -66.53648343320617f, 0.0f, 0.0f, 0.0f, 10.0f, 0, "Assets Nature/Vegetations/Grass/Grass3D/Grass3D_a_04.glb");
    createEntity<Entity>(-80.52738126702914f, 8.0f, 107.38415505201203f, 0.0f, 0.0f, 0.0f, 10.0f, 0, "Assets Nature/Vegetations/Grass/Grass3D/Grass3D_a_01.glb");
    createEntity<Entity>(131.35785479288566f, 8.0f, -1.167881675685733f, 0.0f, 0.0f, 0.0f, 10.0f, 0, "Assets Nature/Vegetations/Grass/Grass3D/Grass3D_a_04.glb");
    createEntity<Entity>(44.653542052292174f, 8.0f, 140.09584518735153f, 0.0f, 0.0f, 0.0f, 10.0f, 0, "Assets Nature/Vegetations/Grass/Grass3D/Grass3D_a_01.glb");
    createEntity<Entity>(-78.40151901832184f, 8.0f, 39.86457378963608f, 0.0f, 0.0f, 0.0f, 10.0f, 0, "Assets Nature/Vegetations/Grass/Grass3D/Grass3D_a_04.glb");
    createEntity<Entity>(103.07982351157735f, 8.0f, -25.484358043131596f, 0.0f, 0.0f, 0.0f, 10.0f, 0, "Assets Nature/Vegetations/Grass/Grass3D/Grass3D_a_07.glb");
    createEntity<Entity>(30.147561750522208f, 8.0f, -29.657088611354972f, 0.0f, 0.0f, 0.0f, 10.0f, 0, "Assets Nature/Vegetations/Grass/MeshGrass/TwoSided/Grass_d_TwoS_06.glb");
    createEntity<Entity>(-14.665665753936779f, 8.0f, 92.59324033891927f, 0.0f, 0.0f, 0.0f, 10.0f, 0, "Assets Nature/Vegetations/Grass/Grass3D/Grass3D_a_07.glb");
    createEntity<Entity>(52.74313899089253f, 8.0f, -53.60673568112809f, 0.0f, 0.0f, 0.0f, 10.0f, 0, "Assets Nature/Vegetations/Grass/MeshGrass/TwoSided/Grass_d_TwoS_06.glb");
    createEntity<Entity>(-88.14277506140117f, 8.0f, -102.89277322525263f, 0.0f, 0.0f, 0.0f, 10.0f, 0, "Assets Nature/Vegetations/Grass/Grass3D/Grass3D_a_07.glb");
    createEntity<Entity>(-13.900072754640307f, 8.0f, -26.580421695857698f, 0.0f, 0.0f, 0.0f, 10.0f, 0, "Assets Nature/Vegetations/Grass/Grass3D/Grass3D_a_04.glb");
    createEntity<Entity>(-14.889658410907078f, 8.0f, 37.757956351340574f, 0.0f, 0.0f, 0.0f, 10.0f, 0, "Assets Nature/Vegetations/Grass/Grass3D/Grass3D_a_01.glb");
    createEntity<Entity>(21.04024972918629f, 8.0f, -125.82059579982482f, 0.0f, 0.0f, 0.0f, 10.0f, 0, "Assets Nature/Vegetations/Grass/Grass3D/Grass3D_a_01.glb");
    createEntity<Entity>(-84.08142321344722f, 8.0f, -101.77402007190732f, 0.0f, 0.0f, 0.0f, 10.0f, 0, "Assets Nature/Vegetations/Grass/MeshGrass/TwoSided/Grass_d_TwoS_06.glb");
    createEntity<Entity>(82.90482289810016f, 8.0f, -61.1288002295326f, 0.0f, 0.0f, 0.0f, 10.0f, 0, "Assets Nature/Vegetations/Grass/MeshGrass/TwoSided/Grass_d_TwoS_06.glb");
    createEntity<Entity>(93.50165793038245f, 8.0f, 115.11852944110338f, 0.0f, 0.0f, 0.0f, 10.0f, 0, "Assets Nature/Vegetations/Grass/Grass3D/Grass3D_a_04.glb");
    createEntity<Entity>(66.22608570848084f, 8.0f, -105.4654878961242f, 0.0f, 0.0f, 0.0f, 10.0f, 0, "Assets Nature/Vegetations/Grass/Grass3D/Grass3D_a_07.glb");
    createEntity<Entity>(-101.08861043596204f, 8.0f, -65.45880393007056f, 0.0f, 0.0f, 0.0f, 10.0f, 0, "Assets Nature/Vegetations/Grass/MeshGrass/TwoSided/Grass_c_TwoS_07.glb");
    createEntity<Entity>(106.48065366655577f, 8.0f, -58.873685309786346f, 0.0f, 0.0f, 0.0f, 10.0f, 0, "Assets Nature/Vegetations/Grass/MeshGrass/TwoSided/Grass_c_TwoS_07.glb");
    createEntity<Entity>(-0.13550952705079808f, 8.0f, 73.73933520975368f, 0.0f, 0.0f, 0.0f, 10.0f, 0, "Assets Nature/Vegetations/Grass/MeshGrass/TwoSided/Grass_d_TwoS_06.glb");
    createEntity<Entity>(-39.08818167379334f, 8.0f, 120.9121031371036f, 0.0f, 0.0f, 0.0f, 10.0f, 0, "Assets Nature/Vegetations/Grass/MeshGrass/TwoSided/Grass_c_TwoS_07.glb");
    createEntity<Entity>(-77.18128447179936f, 8.0f, 54.58839194714972f, 0.0f, 0.0f, 0.0f, 10.0f, 0, "Assets Nature/Vegetations/Grass/Grass3D/Grass3D_a_04.glb");
    createEntity<Entity>(4.197639683029074f, 8.0f, -59.86800971730592f, 0.0f, 0.0f, 0.0f, 10.0f, 0, "Assets Nature/Vegetations/Grass/Grass3D/Grass3D_a_07.glb");
    createEntity<Entity>(9.077287576492047f, 8.0f, 78.61023533731698f, 0.0f, 0.0f, 0.0f, 10.0f, 0, "Assets Nature/Vegetations/Grass/MeshGrass/TwoSided/Grass_c_TwoS_07.glb");
    createEntity<Entity>(33.91310971551248f, 8.0f, 121.52567754820646f, 0.0f, 0.0f, 0.0f, 10.0f, 0, "Assets Nature/Vegetations/Grass/MeshGrass/TwoSided/Grass_d_TwoS_06.glb");
    createEntity<Entity>(64.06732813973015f, 8.0f, 20.76210726923659f, 0.0f, 0.0f, 0.0f, 10.0f, 0, "Assets Nature/Vegetations/Grass/Grass3D/Grass3D_a_07.glb");
    createEntity<Entity>(-133.26311818795295f, 8.0f, 59.556003827640964f, 0.0f, 0.0f, 0.0f, 10.0f, 0, "Assets Nature/Vegetations/Grass/Grass3D/Grass3D_a_07.glb");
    createEntity<Entity>(-75.81315661977331f, 8.0f, -92.28089464201439f, 0.0f, 0.0f, 0.0f, 10.0f, 0, "Assets Nature/Vegetations/Grass/Grass3D/Grass3D_a_04.glb");
    createEntity<Entity>(-49.47366104016061f, 8.0f, 126.98267649915091f, 0.0f, 0.0f, 0.0f, 10.0f, 0, "Assets Nature/Vegetations/Grass/MeshGrass/TwoSided/Grass_c_TwoS_07.glb");
    createEntity<Entity>(35.24320177679163f, 8.0f, -88.73066885435121f, 0.0f, 0.0f, 0.0f, 10.0f, 0, "Assets Nature/Vegetations/Grass/Grass3D/Grass3D_a_01.glb");
    createEntity<Entity>(98.3896063176019f, 8.0f, 11.93054923734572f, 0.0f, 0.0f, 0.0f, 10.0f, 0, "Assets Nature/Vegetations/Grass/Grass3D/Grass3D_a_04.glb");
    createEntity<Entity>(-113.02366366724563f, 8.0f, -7.576366767631147f, 0.0f, 0.0f, 0.0f, 10.0f, 0, "Assets Nature/Vegetations/Grass/Grass3D/Grass3D_a_04.glb");
    createEntity<Entity>(0.3312871048671777f, 8.0f, -3.3011825139974262f, 0.0f, 0.0f, 0.0f, 10.0f, 0, "Assets Nature/Vegetations/Grass/Grass3D/Grass3D_a_01.glb");
    createEntity<Entity>(-115.99791952107003f, 8.0f, -1.1034564983644106f, 0.0f, 0.0f, 0.0f, 10.0f, 0, "Assets Nature/Vegetations/Grass/Grass3D/Grass3D_a_04.glb");
    createEntity<Entity>(94.2501363981145f, 8.0f, -42.620983066683245f, 0.0f, 0.0f, 0.0f, 10.0f, 0, "Assets Nature/Vegetations/Grass/Grass3D/Grass3D_a_01.glb");
    createEntity<Entity>(90.03865326772913f, 8.0f, 19.66150129481357f, 0.0f, 0.0f, 0.0f, 10.0f, 0, "Assets Nature/Vegetations/Grass/Grass3D/Grass3D_a_07.glb");
    createEntity<Entity>(54.08110112784248f, 8.0f, -86.34928295905637f, 0.0f, 0.0f, 0.0f, 10.0f, 0, "Assets Nature/Vegetations/Grass/MeshGrass/TwoSided/Grass_d_TwoS_06.glb");
    createEntity<Entity>(-26.19572943054194f, 8.0f, -40.90683863154398f, 0.0f, 0.0f, 0.0f, 10.0f, 0, "Assets Nature/Vegetations/Grass/Grass3D/Grass3D_a_04.glb");
    createEntity<Entity>(-103.95419213728763f, 8.0f, 48.09734955190098f, 0.0f, 0.0f, 0.0f, 10.0f, 0, "Assets Nature/Vegetations/Grass/MeshGrass/TwoSided/Grass_d_TwoS_06.glb");
    createEntity<Entity>(22.718748453177298f, 8.0f, -61.18392131486406f, 0.0f, 0.0f, 0.0f, 10.0f, 0, "Assets Nature/Vegetations/Grass/MeshGrass/TwoSided/Grass_c_TwoS_07.glb");
    createEntity<Entity>(60.22688711017226f, 8.0f, 53.46432202370419f, 0.0f, 0.0f, 0.0f, 10.0f, 0, "Assets Nature/Vegetations/Grass/Grass3D/Grass3D_a_04.glb");
    createEntity<Entity>(-39.02047223744069f, 8.0f, 113.57647786389911f, 0.0f, 0.0f, 0.0f, 10.0f, 0, "Assets Nature/Vegetations/Grass/Grass3D/Grass3D_a_07.glb");
    createEntity<Entity>(-92.71429368370204f, 8.0f, -62.31717027785974f, 0.0f, 0.0f, 0.0f, 10.0f, 0, "Assets Nature/Vegetations/Grass/Grass3D/Grass3D_a_04.glb");
    createEntity<Entity>(133.47170543712375f, 8.0f, -36.976498297815766f, 0.0f, 0.0f, 0.0f, 10.0f, 0, "Assets Nature/Vegetations/Grass/MeshGrass/TwoSided/Grass_c_TwoS_07.glb");
    createEntity<Entity>(78.47902921043828f, 8.0f, -0.5960640957196434f, 0.0f, 0.0f, 0.0f, 10.0f, 0, "Assets Nature/Vegetations/Grass/MeshGrass/TwoSided/Grass_d_TwoS_06.glb");
    createEntity<Entity>(42.1240099247875f, 8.0f, -73.57246403246982f, 0.0f, 0.0f, 0.0f, 10.0f, 0, "Assets Nature/Vegetations/Grass/MeshGrass/TwoSided/Grass_c_TwoS_07.glb");
    createEntity<Entity>(2.6812265985327097f, 8.0f, 5.466894110067638f, 0.0f, 0.0f, 0.0f, 10.0f, 0, "Assets Nature/Vegetations/Grass/Grass3D/Grass3D_a_04.glb");
    createEntity<Entity>(126.2207073109862f, 8.0f, -34.56923273609218f, 0.0f, 0.0f, 0.0f, 10.0f, 0, "Assets Nature/Vegetations/Grass/Grass3D/Grass3D_a_01.glb");
    createEntity<Entity>(-73.91944354958734f, 8.0f, -61.37809601697497f, 0.0f, 0.0f, 0.0f, 10.0f, 0, "Assets Nature/Vegetations/Grass/MeshGrass/TwoSided/Grass_d_TwoS_06.glb");
    createEntity<Entity>(-89.9193289972849f, 8.0f, 106.41940317093f, 0.0f, 0.0f, 0.0f, 10.0f, 0, "Assets Nature/Vegetations/Grass/MeshGrass/TwoSided/Grass_d_TwoS_06.glb");
    createEntity<Entity>(-86.38908008137224f, 8.0f, -97.6811694320598f, 0.0f, 0.0f, 0.0f, 10.0f, 0, "Assets Nature/Vegetations/Grass/MeshGrass/TwoSided/Grass_d_TwoS_06.glb");
    createEntity<Entity>(74.0980479364611f, 8.0f, -2.0308341212865058f, 0.0f, 0.0f, 0.0f, 10.0f, 0, "Assets Nature/Vegetations/Grass/Grass3D/Grass3D_a_07.glb");
    createEntity<Entity>(-82.68536243166243f, 8.0f, -85.83355790938069f, 0.0f, 0.0f, 0.0f, 10.0f, 0, "Assets Nature/Vegetations/Grass/Grass3D/Grass3D_a_01.glb");
    createEntity<Entity>(-47.96030589245563f, 8.0f, 11.636008547292645f, 0.0f, 0.0f, 0.0f, 10.0f, 0, "Assets Nature/Vegetations/Grass/MeshGrass/TwoSided/Grass_d_TwoS_06.glb");
    createEntity<Entity>(-85.9134192510742f, 8.0f, 71.40275086565347f, 0.0f, 0.0f, 0.0f, 10.0f, 0, "Assets Nature/Vegetations/Grass/MeshGrass/TwoSided/Grass_c_TwoS_07.glb");
    createEntity<Entity>(54.12873052068837f, 8.0f, -42.05180459147104f, 0.0f, 0.0f, 0.0f, 10.0f, 0, "Assets Nature/Vegetations/Grass/MeshGrass/TwoSided/Grass_d_TwoS_06.glb");
    createEntity<Entity>(-43.950710590670305f, 8.0f, 94.7640822309165f, 0.0f, 0.0f, 0.0f, 10.0f, 0, "Assets Nature/Vegetations/Grass/Grass3D/Grass3D_a_01.glb");
    createEntity<Entity>(-118.24566134589408f, 8.0f, -11.569865844365173f, 0.0f, 0.0f, 0.0f, 10.0f, 0, "Assets Nature/Vegetations/Grass/MeshGrass/TwoSided/Grass_d_TwoS_06.glb");
    createEntity<Entity>(20.286085457115206f, 8.0f, -109.9124018996397f, 0.0f, 0.0f, 0.0f, 10.0f, 0, "Assets Nature/Vegetations/Grass/MeshGrass/TwoSided/Grass_c_TwoS_07.glb");
    createEntity<Entity>(0.02372113083328826f, 8.0f, 43.75338050298751f, 0.0f, 0.0f, 0.0f, 10.0f, 0, "Assets Nature/Vegetations/Grass/Grass3D/Grass3D_a_01.glb");
    createEntity<Entity>(1.148244984186896f, 8.0f, 86.99520135036627f, 0.0f, 0.0f, 0.0f, 10.0f, 0, "Assets Nature/Vegetations/Grass/Grass3D/Grass3D_a_04.glb");
    createEntity<Entity>(-22.467436843188025f, 8.0f, -108.0864778922126f, 0.0f, 0.0f, 0.0f, 10.0f, 0, "Assets Nature/Vegetations/Grass/Grass3D/Grass3D_a_04.glb");
    createEntity<Entity>(-82.03832106175875f, 8.0f, 110.9798007678718f, 0.0f, 0.0f, 0.0f, 10.0f, 0, "Assets Nature/Vegetations/Grass/Grass3D/Grass3D_a_01.glb");
    createEntity<Entity>(72.81930263166774f, 8.0f, -85.25747261018422f, 0.0f, 0.0f, 0.0f, 10.0f, 0, "Assets Nature/Vegetations/Grass/Grass3D/Grass3D_a_07.glb");
    createEntity<Entity>(28.089633328787812f, 8.0f, 50.925090651735175f, 0.0f, 0.0f, 0.0f, 10.0f, 0, "Assets Nature/Vegetations/Grass/MeshGrass/TwoSided/Grass_d_TwoS_06.glb");
    createEntity<Entity>(-78.73630307495492f, 8.0f, 119.13139050745642f, 0.0f, 0.0f, 0.0f, 10.0f, 0, "Assets Nature/Vegetations/Grass/Grass3D/Grass3D_a_07.glb");
    createEntity<Entity>(64.69835079565598f, 8.0f, -8.916416233280636f, 0.0f, 0.0f, 0.0f, 10.0f, 0, "Assets Nature/Vegetations/Grass/MeshGrass/TwoSided/Grass_c_TwoS_07.glb");
    createEntity<Entity>(-84.28886218436811f, 8.0f, 71.91686920053273f, 0.0f, 0.0f, 0.0f, 10.0f, 0, "Assets Nature/Vegetations/Grass/MeshGrass/TwoSided/Grass_d_TwoS_06.glb");
    createEntity<Entity>(25.086335997563367f, 8.0f, 109.70563958697487f, 0.0f, 0.0f, 0.0f, 10.0f, 0, "Assets Nature/Vegetations/Grass/Grass3D/Grass3D_a_07.glb");
    createEntity<Entity>(38.04590227602496f, 8.0f, -106.61077049768102f, 0.0f, 0.0f, 0.0f, 10.0f, 0, "Assets Nature/Vegetations/Grass/Grass3D/Grass3D_a_04.glb");
    createEntity<Entity>(17.954661155811266f, 8.0f, -126.98723341669357f, 0.0f, 0.0f, 0.0f, 10.0f, 0, "Assets Nature/Vegetations/Grass/Grass3D/Grass3D_a_07.glb");
    createEntity<Entity>(10.799257073205405f, 8.0f, -46.92498416262134f, 0.0f, 0.0f, 0.0f, 10.0f, 0, "Assets Nature/Vegetations/Grass/Grass3D/Grass3D_a_01.glb");
    createEntity<Entity>(-9.565263716190291f, 8.0f, -119.2223540513713f, 0.0f, 0.0f, 0.0f, 10.0f, 0, "Assets Nature/Vegetations/Grass/MeshGrass/TwoSided/Grass_c_TwoS_07.glb");
    createEntity<Entity>(-88.36793075716689f, 8.0f, 96.43428494412689f, 0.0f, 0.0f, 0.0f, 10.0f, 0, "Assets Nature/Vegetations/Grass/Grass3D/Grass3D_a_01.glb");
    createEntity<Entity>(-103.12939935711054f, 8.0f, -72.8844973259699f, 0.0f, 0.0f, 0.0f, 10.0f, 0, "Assets Nature/Vegetations/Grass/MeshGrass/TwoSided/Grass_d_TwoS_06.glb");
    createEntity<Entity>(74.26529084576187f, 8.0f, 9.398805213826742f, 0.0f, 0.0f, 0.0f, 10.0f, 0, "Assets Nature/Vegetations/Grass/Grass3D/Grass3D_a_04.glb");
    createEntity<Entity>(-37.96168902115793f, 8.0f, 80.32201921514688f, 0.0f, 0.0f, 0.0f, 10.0f, 0, "Assets Nature/Vegetations/Grass/Grass3D/Grass3D_a_04.glb");
    createEntity<Entity>(143.93032545494765f, 8.0f, -10.356754233817536f, 0.0f, 0.0f, 0.0f, 10.0f, 0, "Assets Nature/Vegetations/Grass/MeshGrass/TwoSided/Grass_d_TwoS_06.glb");
    createEntity<Entity>(23.44768215889928f, 8.0f, -4.97916677599825f, 0.0f, 0.0f, 0.0f, 10.0f, 0, "Assets Nature/Vegetations/Grass/MeshGrass/TwoSided/Grass_c_TwoS_07.glb");
    createEntity<Entity>(-104.02341524030264f, 8.0f, -45.446189977404224f, 0.0f, 0.0f, 0.0f, 10.0f, 0, "Assets Nature/Vegetations/Grass/Grass3D/Grass3D_a_01.glb");
    createEntity<Entity>(-106.7178031666474f, 8.0f, -44.964657796198374f, 0.0f, 0.0f, 0.0f, 10.0f, 0, "Assets Nature/Vegetations/Grass/MeshGrass/TwoSided/Grass_c_TwoS_07.glb");
    createEntity<Entity>(-120.11863240349967f, 8.0f, 30.028182675943558f, 0.0f, 0.0f, 0.0f, 10.0f, 0, "Assets Nature/Vegetations/Grass/Grass3D/Grass3D_a_04.glb");
    createEntity<Entity>(7.263725321982876f, 8.0f, -128.51693135861044f, 0.0f, 0.0f, 0.0f, 10.0f, 0, "Assets Nature/Vegetations/Grass/Grass3D/Grass3D_a_07.glb");
    createEntity<Entity>(-100.22209980694373f, 8.0f, -52.94327915710101f, 0.0f, 0.0f, 0.0f, 10.0f, 0, "Assets Nature/Vegetations/Grass/Grass3D/Grass3D_a_01.glb");
    createEntity<Entity>(101.88003051720841f, 8.0f, -87.57931949733538f, 0.0f, 0.0f, 0.0f, 10.0f, 0, "Assets Nature/Vegetations/Grass/MeshGrass/TwoSided/Grass_d_TwoS_06.glb");
    createEntity<Entity>(-95.61623968064718f, 8.0f, -112.355001032842f, 0.0f, 0.0f, 0.0f, 10.0f, 0, "Assets Nature/Vegetations/Grass/Grass3D/Grass3D_a_01.glb");
    createEntity<Entity>(7.073118290593419f, 8.0f, -133.39235661479685f, 0.0f, 0.0f, 0.0f, 10.0f, 0, "Assets Nature/Vegetations/Grass/Grass3D/Grass3D_a_04.glb");
    createEntity<Entity>(-71.6708899356401f, 8.0f, 129.31448063520222f, 0.0f, 0.0f, 0.0f, 10.0f, 0, "Assets Nature/Vegetations/Grass/Grass3D/Grass3D_a_04.glb");
    createEntity<Entity>(-39.127423190173744f, 8.0f, -15.421370658266895f, 0.0f, 0.0f, 0.0f, 10.0f, 0, "Assets Nature/Vegetations/Grass/Grass3D/Grass3D_a_07.glb");
    createEntity<Entity>(9.26300661754352f, 8.0f, 134.33258013926294f, 0.0f, 0.0f, 0.0f, 10.0f, 0, "Assets Nature/Vegetations/Grass/Grass3D/Grass3D_a_04.glb");
    createEntity<Entity>(1.8589334016109709f, 8.0f, -72.54178402447522f, 0.0f, 0.0f, 0.0f, 10.0f, 0, "Assets Nature/Vegetations/Grass/MeshGrass/TwoSided/Grass_d_TwoS_06.glb");
    createEntity<Entity>(73.16006998839616f, 8.0f, -119.0314679343805f, 0.0f, 0.0f, 0.0f, 10.0f, 0, "Assets Nature/Vegetations/Grass/MeshGrass/TwoSided/Grass_d_TwoS_06.glb");
    createEntity<Entity>(-71.59517611341806f, 8.0f, -55.214799059779054f, 0.0f, 0.0f, 0.0f, 10.0f, 0, "Assets Nature/Vegetations/Grass/MeshGrass/TwoSided/Grass_c_TwoS_07.glb");
    createEntity<Entity>(-24.144909961663885f, 8.0f, 75.7641889109877f, 0.0f, 0.0f, 0.0f, 10.0f, 0, "Assets Nature/Vegetations/Grass/MeshGrass/TwoSided/Grass_d_TwoS_06.glb");
    createEntity<Entity>(-122.50581681625832f, 8.0f, -16.893015870873963f, 0.0f, 0.0f, 0.0f, 10.0f, 0, "Assets Nature/Vegetations/Grass/Grass3D/Grass3D_a_04.glb");
    createEntity<Entity>(-16.353655014199802f, 8.0f, -128.45363628643165f, 0.0f, 0.0f, 0.0f, 10.0f, 0, "Assets Nature/Vegetations/Grass/Grass3D/Grass3D_a_07.glb");
    createEntity<Entity>(7.652837118666806f, 8.0f, 92.75455040739844f, 0.0f, 0.0f, 0.0f, 10.0f, 0, "Assets Nature/Vegetations/Grass/Grass3D/Grass3D_a_07.glb");
    createEntity<Entity>(-93.03899192311259f, 8.0f, -85.69528525393456f, 0.0f, 0.0f, 0.0f, 10.0f, 0, "Assets Nature/Vegetations/Grass/MeshGrass/TwoSided/Grass_d_TwoS_06.glb");
    createEntity<Entity>(49.90054675288634f, 8.0f, -0.9824262405846017f, 0.0f, 0.0f, 0.0f, 10.0f, 0, "Assets Nature/Vegetations/Grass/MeshGrass/TwoSided/Grass_d_TwoS_06.glb");
    createEntity<Entity>(-29.933906454602617f, 8.0f, -39.375389172739865f, 0.0f, 0.0f, 0.0f, 10.0f, 0, "Assets Nature/Vegetations/Grass/Grass3D/Grass3D_a_01.glb");
    createEntity<Entity>(4.693261894292596f, 8.0f, 26.951243622771447f, 0.0f, 0.0f, 0.0f, 10.0f, 0, "Assets Nature/Vegetations/Grass/Grass3D/Grass3D_a_07.glb");
    createEntity<Entity>(75.13720717139442f, 8.0f, 6.8290798805950645f, 0.0f, 0.0f, 0.0f, 10.0f, 0, "Assets Nature/Vegetations/Grass/Grass3D/Grass3D_a_01.glb");
    createEntity<Entity>(-143.94907318868042f, 8.0f, -31.21884094641538f, 0.0f, 0.0f, 0.0f, 10.0f, 0, "Assets Nature/Vegetations/Grass/Grass3D/Grass3D_a_04.glb");
    createEntity<Entity>(-25.179965260267736f, 8.0f, 81.70812651199337f, 0.0f, 0.0f, 0.0f, 10.0f, 0, "Assets Nature/Vegetations/Grass/Grass3D/Grass3D_a_01.glb");
    createEntity<Entity>(-53.20265173492013f, 8.0f, 14.91706904421419f, 0.0f, 0.0f, 0.0f, 10.0f, 0, "Assets Nature/Vegetations/Grass/Grass3D/Grass3D_a_07.glb");
    createEntity<Entity>(-62.092505117495044f, 8.0f, 12.144582970536467f, 0.0f, 0.0f, 0.0f, 10.0f, 0, "Assets Nature/Vegetations/Grass/Grass3D/Grass3D_a_04.glb");
    createEntity<Entity>(51.622848736646155f, 8.0f, 43.60197328126664f, 0.0f, 0.0f, 0.0f, 10.0f, 0, "Assets Nature/Vegetations/Grass/MeshGrass/TwoSided/Grass_c_TwoS_07.glb");
    createEntity<Entity>(137.49732517359223f, 8.0f, 24.587065847477767f, 0.0f, 0.0f, 0.0f, 10.0f, 0, "Assets Nature/Vegetations/Grass/MeshGrass/TwoSided/Grass_d_TwoS_06.glb");
    createEntity<Entity>(-100.96444692691787f, 8.0f, 47.43464155212879f, 0.0f, 0.0f, 0.0f, 10.0f, 0, "Assets Nature/Vegetations/Grass/Grass3D/Grass3D_a_01.glb");
    createEntity<Entity>(-126.59468422428832f, 8.0f, 66.17905467164485f, 0.0f, 0.0f, 0.0f, 10.0f, 0, "Assets Nature/Vegetations/Grass/Grass3D/Grass3D_a_01.glb");
    createEntity<Entity>(112.55119105033047f, 8.0f, 85.86452895360598f, 0.0f, 0.0f, 0.0f, 10.0f, 0, "Assets Nature/Vegetations/Grass/MeshGrass/TwoSided/Grass_c_TwoS_07.glb");
    createEntity<Entity>(-49.494223283344205f, 8.0f, 56.89028882083601f, 0.0f, 0.0f, 0.0f, 10.0f, 0, "Assets Nature/Vegetations/Grass/MeshGrass/TwoSided/Grass_d_TwoS_06.glb");
    createEntity<Entity>(68.97655384661637f, 8.0f, 28.038586310885815f, 0.0f, 0.0f, 0.0f, 10.0f, 0, "Assets Nature/Vegetations/Grass/MeshGrass/TwoSided/Grass_c_TwoS_07.glb");
    createEntity<Entity>(-2.619429401302981f, 8.0f, -47.571556382555016f, 0.0f, 0.0f, 0.0f, 10.0f, 0, "Assets Nature/Vegetations/Grass/Grass3D/Grass3D_a_01.glb");
    createEntity<Entity>(139.5f, 9.0f, -94.0f, 0.0f, 0.0f, 0.0f, 7.0f, 0, "Assets Nature/Tree/Automn/Trees/No_Bottoms/Apple_Trees/Apple_Tree_m_01.glb");
    createEntity<Entity>(153.5f, 9.0f, -57.0f, 0.0f, -0.2f, 0.0f, 10.0f, 0, "Assets Nature/Tree/Automn/Trees/No_Bottoms/Apple_Trees/Apple_Tree_crk_m_04.glb");
    createEntity<Entity>(0.0f, 0.0f, 0.0f, 0.0f, 0.0f, 0.0f, 1.0f, 0, "Assets Nature/Tree/Automn/Trees/No_Bottoms/Apple_Trees/Apple_Tree_crk_s_01.glb");
    
    const std::vector<std::string> flowerModels = {
        "Mushroom.glb",
        "Assets Nature/Vegetations/Flowers/OneSided/Flower_a_OneS_01.glb",
        "Assets Nature/Vegetations/Flowers/OneSided/Flower_a_OneS_02.glb",
        "Assets Nature/Vegetations/Flowers/OneSided/Flower_a_OneS_03.glb",
        "Assets Nature/Vegetations/Flowers/OneSided/Flower_a_OneS_04.glb",
        "Assets Nature/Vegetations/Flowers/OneSided/Flower_a_OneS_05.glb",
        "Assets Nature/Vegetations/Flowers/OneSided/Flower_a_OneS_06.glb",
        "Assets Nature/Vegetations/Flowers/OneSided/Flower_a_OneS_07.glb",
        "Assets Nature/Vegetations/Flowers/OneSided/Flower_a_OneS_08.glb",
        "Assets Nature/Vegetations/Flowers/OneSided/Flower_a_OneS_09.glb",
        "Assets Nature/Vegetations/Flowers/OneSided/Flower_a_OneS_10.glb",
        "Assets Nature/Vegetations/Flowers/OneSided/Flower_a_OneS_11.glb",
        "Assets Nature/Vegetations/Flowers/OneSided/Flower_b_OneS_01.glb",
        "Assets Nature/Vegetations/Flowers/OneSided/Flower_b_OneS_02.glb",
        "Assets Nature/Vegetations/Flowers/OneSided/Flower_b_OneS_03.glb",
        "Assets Nature/Vegetations/Flowers/OneSided/Flower_b_OneS_04.glb",
        "Assets Nature/Vegetations/Flowers/OneSided/Flower_b_OneS_05.glb",
        "Assets Nature/Vegetations/Flowers/OneSided/Flower_b_OneS_06.glb",
        "Assets Nature/Vegetations/Flowers/OneSided/Flower_b_OneS_07.glb",
        "Assets Nature/Vegetations/Flowers/OneSided/Flower_b_OneS_08.glb",
        "Assets Nature/Vegetations/Flowers/OneSided/Flower_b_OneS_09.glb",
        "Assets Nature/Vegetations/Flowers/OneSided/Flower_c_OneS_01.glb",
        "Assets Nature/Vegetations/Flowers/OneSided/Flower_c_OneS_02.glb",
        "Assets Nature/Vegetations/Flowers/OneSided/Flower_c_OneS_03.glb",
        "Assets Nature/Vegetations/Flowers/OneSided/Flower_c_OneS_04.glb",
        "Assets Nature/Vegetations/Flowers/OneSided/Flower_c_OneS_05.glb",
        "Assets Nature/Vegetations/Flowers/OneSided/Flower_c_OneS_06.glb",
        "Assets Nature/Vegetations/Flowers/OneSided/Flower_c_OneS_07.glb",
        "Assets Nature/Vegetations/Flowers/OneSided/Flower_c_OneS_08.glb",
        "Assets Nature/Vegetations/Flowers/OneSided/Flower_c_OneS_09.glb",
        "Assets Nature/Vegetations/Flowers/OneSided/Flower_c_OneS_10.glb",
        "Assets Nature/Vegetations/Flowers/OneSided/Flower_c_OneS_11.glb",
        "Assets Nature/Vegetations/Flowers/OneSided/Flower_c_OneS_12.glb",
        "Assets Nature/Vegetations/Flowers/OneSided/Flower_c_OneS_13.glb",
        "Assets Nature/Vegetations/Flowers/OneSided/Flower_c_OneS_14.glb",
        "Assets Nature/Vegetations/Flowers/OneSided/Flower_c_OneS_15.glb",
        "Assets Nature/Vegetations/Flowers/OneSided/Flower_c_OneS_16.glb",
        "Assets Nature/Vegetations/Flowers/OneSided/Flower_d_OneS_01.glb",
        "Assets Nature/Vegetations/Flowers/OneSided/Flower_d_OneS_02.glb",
        "Assets Nature/Vegetations/Flowers/OneSided/Flower_d_OneS_03.glb",
        "Assets Nature/Vegetations/Flowers/OneSided/Flower_d_OneS_04.glb",
        "Assets Nature/Vegetations/Flowers/OneSided/Flower_d_OneS_05.glb",
        "Assets Nature/Vegetations/Flowers/OneSided/Flower_d_OneS_06.glb",
        "Assets Nature/Vegetations/Flowers/OneSided/Flower_d_OneS_07.glb",
        "Assets Nature/Vegetations/Flowers/OneSided/Flower_d_OneS_08.glb",
        "Assets Nature/Vegetations/Flowers/OneSided/Flower_e_OneS_01.glb",
        "Assets Nature/Vegetations/Flowers/OneSided/Flower_e_OneS_02.glb",
        "Assets Nature/Vegetations/Flowers/OneSided/Flower_e_OneS_03.glb",
        "Assets Nature/Vegetations/Flowers/OneSided/Flower_e_OneS_04.glb",
        "Assets Nature/Vegetations/Flowers/OneSided/Flower_e_OneS_05.glb",
        "Assets Nature/Vegetations/Flowers/OneSided/Flower_e_OneS_06.glb",
        "Assets Nature/Vegetations/Flowers/OneSided/Flower_e_OneS_07.glb",
        "Assets Nature/Vegetations/Flowers/OneSided/Flower_e_OneS_08.glb",
        "Assets Nature/Vegetations/Flowers/OneSided/Flower_e_OneS_09.glb",
        "Assets Nature/Vegetations/Flowers/OneSided/Flower_e_OneS_10.glb"
    };

    for(int i = 0; i < 150; i++) {
        float radius = 150.0f;
        float angle = (float)(rand() % 360) * (3.14159f / 180.0f);
        float dist = (float)(rand() % (int)radius);
        float x = cos(angle) * dist;
        float z = sin(angle) * dist;

        float rotY = ((rand() % 360) / 180.0f) * 3.14159f;
        int modelIdx = rand() % flowerModels.size();
        createEntity<Entity>(x, 8.0f, z, 0.0f, rotY, 0.0f, 7.5f, 0, flowerModels[modelIdx].c_str());
    }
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
