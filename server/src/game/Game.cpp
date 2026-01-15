#include <cmath>
#include "game/Game.hpp"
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

        if (!gameStarted) {
            std::this_thread::sleep_for(std::chrono::milliseconds(100));
            continue;
        }

        int winnerId = -1;
        {
            std::lock_guard<std::mutex> lock(mutex);
            
            if (gameStarted) {
            onTick(deltaTime);
            
            tickCounter++;
            if (tickCounter >= BROADCAST_INTERVAL) {
                tickCounter = 0;
                flushPendingBroadcasts();
            }
            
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

const std::vector<int>& Game::getPlayers() const {
    return clients;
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
}

void Game::broadcast(MessageType type, const void* data, int size) {
    for (int socket : clients) {
        Message::send(socket, type, data, size);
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
    addCamp<Seasonic>(0.0f, 8.0f, 0.0f);
    addCamp<Seasonic>(0.0f, 8.0f, -140.0f);
    addCamp<Seasonic>(0.0f, 8.0f, 140.0f);
    addCamp<Seasonic>(-140.0f, 8.0f, 0.0f);
    addCamp<Seasonic>(140.0f, 8.0f, 0.0f);

    createEntity<Entity>(-25.5f, 10.0f, -11.0f, 0.0f, 0.0f, 0.0f, 10.0f, -1, "Assets Nature/Rocks/Moss/1 Color/Round_Rocks/Rock_Round_m_11.glb");
    createEntity<Entity>(-72.5f, 5.5f, -68.0f, 0.0f, 0.0f, 0.0f, 15.0f, -1, "Assets Nature/Rocks/Moss/1 Color/Round_Rocks/Rock_Round_m_16.glb");
    createEntity<Entity>(-61.5f, 7.8f, 113.0f, 0.0f, 0.0f, 0.0f, 4.0f, -1, "Assets Nature/Tree/Automn/Stumps/Oak_Stump_01.glb");
    createEntity<Entity>(-88.5f, 10.0f, 94.5f, 0.0f, 0.6000000000000001f, 0.0f, 20.0f, -1, "Assets Nature/Tree/Automn/Trees/No_Bottoms/Fir_Trees/OneSided/Fir_Tree_OneSided_s_01.glb");
    createEntity<Entity>(-66.5f, 10.0f, 128.0f, 0.0f, 0.6000000000000001f, 0.0f, 20.0f, -1, "Assets Nature/Tree/Automn/Trees/No_Bottoms/Fir_Trees/OneSided/Fir_Tree_OneSided_s_01.glb");
    createEntity<Entity>(-72.5f, 10.0f, 105.5f, 0.0f, -1.0f, 0.0f, 20.0f, -1, "Assets Nature/Tree/Automn/Trees/No_Bottoms/Fir_Trees/OneSided/Fir_Tree_OneSided_s_01.glb");
    createEntity<Entity>(-87.0f, 10.0f, 123.0f, 0.0f, -0.19999999999999996f, 0.0f, 20.0f, -1, "Assets Nature/Tree/Automn/Trees/No_Bottoms/Fir_Trees/OneSided/Fir_Tree_OneSided_s_01.glb");
    createEntity<Entity>(-69.0f, 10.0f, 87.0f, 0.0f, 0.0f, 0.0f, 30.0f, -1, "Assets Nature/Tree/Automn/Trees/No_Bottoms/Fir_Trees/OneSided/Fir_Tree_OneSided_s_06.glb");
    createEntity<Entity>(-93.5f, 7.0f, -118.0f, 0.0f, 0.0f, 0.0f, 3.0f, -1, "Assets Nature/Tree/Normal/Trees_Snow/No_Bottoms/Acacia_Trees/Acacia_Tree_NoLeaves_crk_l_Snow_03.glb");
    createEntity<Entity>(-77.0f, 9.0f, -127.5f, 0.12217303f, 0.2f, 0.0f, 5.0f, -1, "Assets Nature/Tree/Normal/Trees_Snow/No_Bottoms/Acacia_Trees/Acacia_Tree_l_Snow_04.glb");
    createEntity<Entity>(-127.5f, 10.0f, -114.5f, 0.0f, 1.2f, 0.0f, 20.0f, -1, "Assets Nature/Tree/Normal/Trees_Snow/No_Bottoms/Apple_Trees/Apple_Tree_s_Snow_03.glb");
    createEntity<Entity>(-68.0f, 10.0f, -152.5f, 0.0f, -0.4f, 0.0f, 10.0f, -1, "Assets Nature/Tree/Normal/Trees_Snow/With_Bottoms/Fir Trees/Fir_Tree_m_Snow_BT_06.glb");
    createEntity<Entity>(-55.0f, 10.0f, -122.0f, 0.0f, 0.8f, 0.0f, 30.0f, -1, "Assets Nature/Tree/Normal/Trees_Snow/With_Bottoms/Fir Trees/Fir_Tree_s_Snow_BT_06.glb");
    createEntity<Entity>(96.5f, -2.6f, -178.5f, 0.8726645f, -1.9999999999999998f, 0.0f, 1.0f, -1, "Boat.glb");
    createEntity<Entity>(22.0f, 6.3f, -234.0f, 0.0f, 3.2000000000000006f, 0.0f, 50.0f, -1, "Shipping Port.glb");
    createEntity<Entity>(18.5f, 0.0f, 273.0f, 0.0f, 3.600000000000001f, 0.0f, 8.0f, -1, "Ship.glb");
    createEntity<Entity>(-667.0f, -6.0f, -163.0f, 0.0f, 1.4f, 0.0f, 30.0f, -1, "Sail Ship.glb");
    createEntity<Entity>(-688.0f, -6.0f, -112.0f, 0.0f, 1.4f, 0.0f, 15.0f, -1, "Sail Ship.glb");
    createEntity<Entity>(-665.0f, -6.0f, -217.5f, 0.0f, 1.4f, 0.0f, 15.0f, -1, "Sail Ship.glb");
    createEntity<Entity>(-705.0f, -6.0f, -252.0f, 0.0f, 1.4f, 0.0f, 15.0f, -1, "Sail Ship.glb");
    createEntity<Entity>(-732.0f, -6.0f, -86.5f, 0.0f, 1.4f, 0.0f, 15.0f, -1, "Sail Ship.glb");
    createEntity<Entity>(139.5f, 9.0f, -94.0f, 0.0f, 0.0f, 0.0f, 7.0f, -1, "Assets Nature/Tree/Automn/Trees/No_Bottoms/Apple_Trees/Apple_Tree_m_01.glb");
    createEntity<Entity>(153.5f, 9.0f, -57.0f, 0.0f, -0.2f, 0.0f, 10.0f, -1, "Assets Nature/Tree/Automn/Trees/No_Bottoms/Apple_Trees/Apple_Tree_crk_m_04.glb");
    createEntity<Entity>(0.0f, 0.0f, 0.0f, 0.0f, 0.0f, 0.0f, 1.0f, -1, "Assets Nature/Tree/Automn/Trees/No_Bottoms/Apple_Trees/Apple_Tree_crk_s_01.glb");
    
    const std::vector<std::string> flowerModels = {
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
        createEntity<Entity>(x, 8.0f, z, 0.0f, rotY, 0.0f, 7.5f, -1, flowerModels[modelIdx].c_str());
    }

    const std::vector<std::string> grassModels = {
        "Assets Nature/Vegetations/Grass/Grass3D/Grass3D_a_01.glb",
        "Assets Nature/Vegetations/Grass/Grass3D/Grass3D_a_02.glb",
        "Assets Nature/Vegetations/Grass/Grass3D/Grass3D_a_03.glb",
        "Assets Nature/Vegetations/Grass/Grass3D/Grass3D_a_04.glb",
        "Assets Nature/Vegetations/Grass/Grass3D/Grass3D_a_05.glb",
        "Assets Nature/Vegetations/Grass/Grass3D/Grass3D_a_06.glb",
        "Assets Nature/Vegetations/Grass/Grass3D/Grass3D_a_07.glb",
        "Assets Nature/Vegetations/Grass/Grass3D/Grass3D_a_08.glb",
        "Assets Nature/Vegetations/Grass/Grass3D/Grass3D_b_01.glb",
        "Assets Nature/Vegetations/Grass/Grass3D/Grass3D_b_02.glb",
        "Assets Nature/Vegetations/Grass/Grass3D/Grass3D_b_03.glb",
        "Assets Nature/Vegetations/Grass/Grass3D/Grass3D_b_04.glb",
        "Assets Nature/Vegetations/Grass/Grass3D/Grass3D_b_05.glb",
        "Assets Nature/Vegetations/Grass/Grass3D/Grass3D_b_06.glb",
        "Assets Nature/Vegetations/Grass/Grass3D/Grass3D_b_07.glb",
        "Assets Nature/Vegetations/Grass/Grass3D/Grass3D_b_08.glb"
    };

    for(int i = 0; i < 600; i++) {
        float radius = 150.0f;
        float angle = (float)(rand() % 360) * (3.14159f / 180.0f);
        float dist = (float)(rand() % (int)radius);
        float x = cos(angle) * dist;
        float z = sin(angle) * dist;

        float rotY = ((rand() % 360) / 180.0f) * 3.14159f;
        int modelIdx = rand() % grassModels.size();
        createEntity<Entity>(x, 8.0f, z, 0.0f, rotY, 0.0f, 3.5f, -1, grassModels[modelIdx].c_str());
    }

    createEntity<Entity>(67.0f, 0.0f, 0.0f, 0.0f, 0.0f, 0.0f, 6.0f, -1, "lamp1.glb");
    createEntity<Entity>(-79.0f, 0.0f, 0.0f, 0.0f, 0.0f, 0.0f, 6.0f, -1, "lamp3.glb");
    createEntity<Entity>(0.0f, 0.0f, 60.0f, 0.0f, 0.0f, 0.0f, 6.0f, -1, "lamp1.glb");
    createEntity<Entity>(0.0f, 0.0f, -71.0f, 0.0f, 0.0f, 0.0f, 6.0f, -1, "lamp3.glb");

    SailShip* patrolShip = createEntity<SailShip>(-280.0f, -6.0f, -250.0f, 0.0f, 0.0f, 0.0f, 20.0f, 0, "Sail Ship.glb");
    patrolShip->setOnMove([this](Entity* e) { queueMove(e); });
    patrolShip->setSquareRoute(0.0f, 0.0f, 500.0f);

    const char* animalModels[] = { "Bull.glb", "Cow.glb", "Stag.glb"};
    float animalPositions[][2] = {
        {60.0f, 40.0f}, {30.0f, 80.0f}, {90.0f, 20.0f},
        {-60.0f, 40.0f}, {-30.0f, 80.0f}, {-90.0f, 20.0f},
        {60.0f, -40.0f}, {30.0f, -80.0f}, {90.0f, -20.0f},
        {-60.0f, -40.0f}, {-30.0f, -80.0f}, {-90.0f, -20.0f}
    };

    for (int type = 0; type < 3; type++) {
        for (int i = 0; i < 3; i++) {
            int idx = type * 3 + i;
            float x = animalPositions[idx][0];
            float z = animalPositions[idx][1];
            Animal* animal = createEntity<Animal>(x, 8.0f, z, 0.0f, 0.0f, 0.0f, 2.0f, 10, animalModels[type]);
            animal->setOnMove([this](Entity* e) { queueMove(e); });
            animal->startRandomPatrol(x, z, 80.0f);
        }
    }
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
    if (!gameStarted) return -1;
    
    auto now = std::chrono::steady_clock::now();
    auto elapsed = std::chrono::duration_cast<std::chrono::seconds>(now - startTime).count();
    
    if (elapsed >= GAME_DURATION_SECONDS) {
        int winnerId = 0;
        if (!players.empty()) {
            winnerId = players.begin()->first;
        }
        
        PacketGameEnd packet;
        packet.winnerId = winnerId;
        broadcast(MessageType::S2C_GAME_END, &packet, sizeof(packet));
        
        gameStarted = false;
        return winnerId;
}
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
