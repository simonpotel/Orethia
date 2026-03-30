#include <cmath>
#include "game/core/Game.hpp"
#include "game/core/World.hpp"
#include "game/entities/Troop.hpp"
#include "game/entities/troops/Viking.hpp"
#include "game/entities/troops/Support.hpp"
#include "game/entities/troops/Healer.hpp"
#include "game/entities/TroopGroup.hpp"
#include "game/collision/HitboxData.hpp"
#include "multiplayer/LobbyManager.hpp"
#include <algorithm>
#include <cstring>
#include <iostream>
#include <cstdlib>
#include <array>
#include <functional>
#include <unordered_set>
#include <unordered_map>
#include <queue>
#if defined(__GLIBC__)
#include <malloc.h>
#endif

namespace {
    struct AxialCell { int q; int r; };

    static const AxialCell kDirs[6] = {
        { 1, -1 }, { 1, 0 }, { 0, 1 }, { -1, 1 }, { -1, 0 }, { 0, -1 }
    };

    static inline std::string cellKey(int q, int r) {
        return std::to_string(q) + "," + std::to_string(r);
    }

    static inline float clamp01(float v) {
        if (v < 0.0f) return 0.0f;
        if (v > 1.0f) return 1.0f;
        return v;
    }

    static inline float lerp(float a, float b, float t) {
        return a + (b - a) * t;
    }

    static inline float smoothstep(float t) {
        return t * t * (3.0f - 2.0f * t);
    }

    static inline int hexDist(int q, int r) {
        return (std::abs(q) + std::abs(r) + std::abs(-q - r)) / 2;
    }

    static float hash2(int seed, int x, int y) {
        uint32_t h = static_cast<uint32_t>(seed);
        h ^= static_cast<uint32_t>(x) * 0x27d4eb2dU;
        h ^= static_cast<uint32_t>(y) * 0x165667b1U;
        h = (h ^ (h >> 15)) * 0x85ebca6bU;
        h = (h ^ (h >> 13)) * 0xc2b2ae35U;
        h ^= (h >> 16);
        return static_cast<float>(h) / static_cast<float>(0xFFFFFFFFU);
    }

    static float valueNoise2D(int seed, float x, float y) {
        const int x0 = static_cast<int>(std::floor(x));
        const int y0 = static_cast<int>(std::floor(y));
        const int x1 = x0 + 1;
        const int y1 = y0 + 1;
        const float sx = smoothstep(x - static_cast<float>(x0));
        const float sy = smoothstep(y - static_cast<float>(y0));
        const float n00 = hash2(seed, x0, y0);
        const float n10 = hash2(seed, x1, y0);
        const float n01 = hash2(seed, x0, y1);
        const float n11 = hash2(seed, x1, y1);
        const float ix0 = lerp(n00, n10, sx);
        const float ix1 = lerp(n01, n11, sx);
        return lerp(ix0, ix1, sy);
    }

    static float fbm(int seed, float x, float y, int octaves = 4) {
        float amp = 0.5f;
        float freq = 1.0f;
        float sum = 0.0f;
        float norm = 0.0f;
        for (int i = 0; i < octaves; i++) {
            sum += valueNoise2D(seed + i * 1013, x * freq, y * freq) * amp;
            norm += amp;
            amp *= 0.5f;
            freq *= 2.0f;
        }
        return norm > 0.0f ? sum / norm : 0.0f;
    }

    static std::vector<AxialCell> makeAxialCoords(int radius) {
        std::vector<AxialCell> out;
        out.reserve((radius * 2 + 1) * (radius * 2 + 1));
        for (int q = -radius; q <= radius; q++) {
            const int rMin = std::max(-radius, -q - radius);
            const int rMax = std::min(radius, -q + radius);
            for (int r = rMin; r <= rMax; r++) out.push_back({ q, r });
        }
        return out;
    }
}

Game::Game(LobbyManager* manager, int id, int maxPlayers)
    : manager(manager), id(id), maxPlayers(maxPlayers),
      nextEntityId(1), nextCampId(0), isRunning(true),
      // initialise les systèmes avec des lambdas pour éviter les dépendances circulaires
      network(clients),
      players([this](MessageType type, const void* data, int size) {
          network.broadcast(type, data, size);
      }),
      chat([this](MessageType type, const void* data, int size) {
          network.broadcast(type, data, size);
      }),
      vr([this](MessageType type, const void* data, int size) {
          network.broadcast(type, data, size);
      }, [this](int clientSocket) {
          return players.getPlayerId(clientSocket);
      }),
      weather([this](MessageType type, const void* data, int size) {
          network.broadcast(type, data, size);
      }),
      time([this](MessageType type, const void* data, int size) {
          network.broadcast(type, data, size);
      }) {
    const auto now = (long long)std::chrono::steady_clock::now().time_since_epoch().count();
    mapSeed = static_cast<int>((now ^ (static_cast<long long>(id) * 0x9e3779b97f4a7c15ULL)) & 0x7fffffff);
    if (mapSeed == 0) mapSeed = 1;

    if (const char* env = std::getenv("CLIMATIC_WATER_PERCENT")) {
        int v = std::atoi(env);
        if (v < 0) v = 0;
        if (v > 100) v = 100;
        mapWaterPercent = v;
    }

    // charge le monde (arbres, camps, animaux, etc.)
    loadWorld();
    
    // démarre la boucle de jeu dans un thread séparé
    gameLoopThread = std::thread(&Game::runAuthoritativeLoop, this);
}

Game::~Game() {
    isRunning = false;
    if (gameLoopThread.joinable()) {
        gameLoopThread.join();
    }
}

void Game::runAuthoritativeLoop() {
    try {
        auto lastTime = std::chrono::steady_clock::now();
        
        // boucle principale qui tourne à 60 FPS (16ms par frame)
        while (isRunning) {
            auto currentTime = std::chrono::steady_clock::now();
            float deltaTime = std::chrono::duration<float>(currentTime - lastTime).count();
            lastTime = currentTime;

            int winnerId = -1;
            {
                std::lock_guard<std::mutex> lock(mutex);
                
                // met à jour toutes les entités (mouvements, animations)
                onTick(deltaTime);
                
                // envoie les mouvements aux clients toutes les 15 frames
                network.incrementTickCounter();
                if (network.shouldBroadcast()) {
                    network.resetTickCounter();
                    network.flushPendingMoves(entities);
                }
                
                // vérifie si la partie doit s'arrêter (victoire ou abandon de tous les joueurs)
                winnerId = checkGameEnd();
            }
            
            // si la partie est finie (victoire ou plus aucun joueur), on demande au manager de la recréer
            if (winnerId != -1) {
                isRunning = false; // arrête la boucle de mise à jour
                manager->onGameEnd(id, winnerId);
                return; 
            }
            
            // met à jour la météo et le temps
            weather.tick();
            time.tick(deltaTime);
            
            // attend 16ms pour maintenir 60 FPS
            std::this_thread::sleep_for(std::chrono::milliseconds(16));
        }
    } catch (const std::exception& e) {
        std::cerr << "[GAME CRASH] Game #" << id << " crashed: " << e.what() << std::endl;
        isRunning = false;
    } catch (...) {
        std::cerr << "[GAME CRASH] Game #" << id << " crashed: Unknown error" << std::endl;
        isRunning = false;
    }
}

void Game::onTick(float deltaTime) {
    // tick de toutes les entités (mouvement, anim, etc)
    for (auto& pair : entities) {
        pair.second->onTick(deltaTime);
    }

    // tick logique des troupes (attaque/soin/etc géré par les classes de troupes)
    std::vector<Troop*> troops;
    troops.reserve(entities.size());
    for (auto& pair : entities) {
        if (Troop* t = dynamic_cast<Troop*>(pair.second.get())) {
            if (t->isAlive()) troops.push_back(t);
        }
    }

    Troop::CombatCallbacks cb;
    cb.onHpChanged = [this](Troop* troop) {
        PacketTroopStatUpdate p;
        p.id = troop->getId();
        p.statType = 1; // hp
        p.value = (float)troop->getHp();
        network.broadcast(MessageType::S2C_TROOP_STAT_UPDATE, &p, sizeof(p));
    };
    cb.onKilled = [this](Troop* troop) {
        const int id = troop->getId();
        removeTroopFromGroup(troop);
        entities.erase(id);

        PacketTroopDelete td;
        td.id = id;
        network.broadcast(MessageType::S2C_TROOP_DELETE, &td, sizeof(td));

        PacketEntityDelete ed;
        ed.id = id;
        network.broadcast(MessageType::S2C_ENTITY_DELETE, &ed, sizeof(ed));

        for (int socket : clients) {
            network.sendCampEntities(socket, camps);
        }
    };

    for (Troop* t : troops) {
        t->onTick(*this, deltaTime, cb);
    }

    // tick capture des camps (si des troupes ennemies sont présentes)
    bool campChanged = false;
    for (auto& camp : camps) {
        const float captureRadius = 15.0f;
        const float captureRadiusSq = captureRadius * captureRadius;
        const float captureSpeed = 0.25f; // 4 secondes pour capturer (0.25 * 4 = 1.0)
        
        const float cx = camp->getX();
        const float cz = camp->getZ();
        const int currentOwner = camp->getOwnerId();
        
        // compte les troupes de chaque joueur dans le rayon de capture
        std::map<int, int> playerTroopCount;
        for (Troop* t : troops) {
            if (!t->isAlive()) continue;
            const int owner = t->getOwnerId();
            if (owner == 0) continue;
            
            const float dx = t->getState().x - cx;
            const float dz = t->getState().z - cz;
            const float distSq = dx * dx + dz * dz;
            if (distSq > captureRadiusSq) continue;
            
            playerTroopCount[owner]++;
        }
        
        // détermine qui devrait capturer
        int capturingPlayer = 0;
        int maxCount = 0;
        for (const auto& pair : playerTroopCount) {
            if (pair.first != currentOwner && pair.second > maxCount) {
                capturingPlayer = pair.first;
                maxCount = pair.second;
            }
        }
        
        // si personne ne capture ou si le propriétaire a des troupes, reset
        if (capturingPlayer == 0 || (currentOwner != 0 && playerTroopCount[currentOwner] > 0)) {
            if (camp->getCaptureProgress() > 0.0f) {
                camp->setCaptureProgress(0.0f);
                camp->setCapturingPlayerId(0);
                campChanged = true;
            }
            continue;
        }
        
        // progression de la capture
        if (camp->getCapturingPlayerId() != capturingPlayer) {
            camp->setCapturingPlayerId(capturingPlayer);
            camp->setCaptureProgress(0.0f);
            campChanged = true;
        }
        
        float progress = camp->getCaptureProgress();
        progress += captureSpeed * deltaTime;
        
        if (progress >= 1.0f) {
            // capture complète
            camp->setOwnerId(capturingPlayer);
            camp->setCaptureProgress(0.0f);
            camp->setCapturingPlayerId(0);
            campChanged = true;
        } else {
            camp->setCaptureProgress(progress);
            campChanged = true;
        }
    }
    
    if (campChanged) {
        for (int socket : clients) {
            network.sendCampEntities(socket, camps);
        }
    }
}

void Game::queryNearbyTroops(const Troop& self, float radius, std::vector<Troop*>& outAllies, std::vector<Troop*>& outEnemies) const {
    outAllies.clear();
    outEnemies.clear();
    if (radius <= 0.0f) return;
    const float rSq = radius * radius;

    const int owner = self.getOwnerId();
    if (owner == 0) return;

    const float ax = self.getState().x;
    const float az = self.getState().z;

    for (const auto& pair : entities) {
        Troop* other = dynamic_cast<Troop*>(pair.second.get());
        if (!other || other == &self) continue;
        if (!other->isAlive()) continue;
        if (other->getOwnerId() == 0) continue;

        const float dx = other->getState().x - ax;
        const float dz = other->getState().z - az;
        const float distSq = dx * dx + dz * dz;
        if (distSq > rSq) continue;

        if (other->getOwnerId() == owner) outAllies.push_back(other);
        else outEnemies.push_back(other);
    }
}

void Game::queueMove(Entity* entity) {
    // quand une entité bouge, on la met en file pour broadcast réseau
    network.queueMove(entity);
}

bool Game::addPlayer(int clientSocket) {
    int playerId;
    {
        std::lock_guard<std::mutex> lock(mutex);
        
        // vérifie que le joueur n'est pas déjà connecté
        if (players.hasPlayer(clientSocket)) {
            return false;
        }
        
        // vérifie qu'il reste de la place
        if ((int)clients.size() >= maxPlayers) {
            return false;
        }
        
        // ajoute le joueur
        clients.push_back(clientSocket);
        if (!players.addPlayer(clientSocket, playerId)) {
            clients.pop_back();
            return false;
        }
    }
    
    // envoie la confirmation au joueur
    PacketLobbyJoined packet;
    packet.lobbyId = id;
    packet.success = true;
    packet.playerId = playerId;
    Message::send(clientSocket, MessageType::S2C_LOBBY_JOINED, &packet, sizeof(packet));

    {
        std::lock_guard<std::mutex> lock(mutex);
        if (generatedMapTiles.empty()) {
            generateMapTiles();
        }
    }

    PacketMapConfig mapCfg;
    mapCfg.seed = mapSeed;
    mapCfg.radius = mapRadius;
    mapCfg.waterPercent = mapWaterPercent;
    Message::send(clientSocket, MessageType::S2C_MAP_CONFIG, &mapCfg, sizeof(mapCfg));

    if (!generatedMapTiles.empty()) {
        std::vector<const void*> packets;
        packets.reserve(generatedMapTiles.size());
        for (const auto& t : generatedMapTiles) packets.push_back(&t);
        Message::sendBatches(clientSocket, MessageType::S2C_MAP_TILE, packets, sizeof(PacketMapTile));
    }
    // envoie l'état complet du monde au nouveau joueur
    network.sendInitialState(clientSocket, entities, chat.getChatHistory(), vr.getVRPlayers());
    network.sendCampEntities(clientSocket, camps);
    Message::send(clientSocket, MessageType::S2C_START_END, nullptr, 0);
    
    // démarre la partie si tous les joueurs sont là
    checkAutoStart();
    
    return true;
}

void Game::generateMapTiles() {
    generatedMapTiles.clear();

    const auto coords = makeAxialCoords(mapRadius);
    if (coords.empty()) return;

    struct Rng {
        uint32_t state;
        explicit Rng(uint32_t seed) : state(seed ? seed : 1u) {}
        uint32_t nextU32() {
            state = state * 1664525u + 1013904223u;
            return state;
        }
        float next01() {
            return static_cast<float>(nextU32()) / static_cast<float>(0xFFFFFFFFu);
        }
    };

    struct TileDef {
        std::string name;
        std::string mesh;
        std::array<std::string, 6> edges;
        int weight;
        std::vector<int> highEdges;
        int levelIncrement;
        bool preventChaining;
    };
    struct TileState {
        int type;
        int rotation;
        int level;
    };
    struct EdgeInfo {
        std::string type;
        int level;
    };
    struct Cell {
        std::unordered_set<std::string> possibilities;
        bool collapsed = false;
        TileState tile{ 0, 0, 0 };
    };
    struct TrailEntry {
        std::string key;
        std::string stateKey;
    };
    struct Decision {
        std::string targetKey;
        std::unordered_set<std::string> prevPossibilities;
        size_t trailStart = 0;
        std::unordered_set<std::string> triedStates;
    };

    static constexpr int LEVELS_COUNT = 5;

    const std::vector<TileDef> tileList = {
        { "GRASS", "hex_grass", { "grass","grass","grass","grass","grass","grass" }, 500, {}, 0, false },
        { "WATER", "hex_water", { "water","water","water","water","water","water" }, 500, {}, 0, false },
        { "ROAD_A", "hex_road_A", { "grass","road","grass","grass","road","grass" }, 30, {}, 0, false },
        { "ROAD_B", "hex_road_B", { "road","grass","grass","grass","road","grass" }, 8, {}, 0, false },
        { "ROAD_D", "hex_road_D", { "road","grass","road","grass","road","grass" }, 2, {}, 0, true },
        { "ROAD_E", "hex_road_E", { "road","road","grass","grass","road","grass" }, 2, {}, 0, true },
        { "ROAD_F", "hex_road_F", { "grass","road","road","grass","road","grass" }, 2, {}, 0, true },
        { "ROAD_END", "hex_road_M", { "grass","grass","grass","grass","road","grass" }, 1, {}, 0, true },
        { "COAST_A", "hex_coast_A", { "grass","coast","water","coast","grass","grass" }, 20, {}, 0, false },
        { "COAST_B", "hex_coast_B", { "grass","coast","water","water","coast","grass" }, 15, {}, 0, false },
        { "COAST_C", "hex_coast_C", { "coast","water","water","water","coast","grass" }, 15, {}, 0, false },
        { "COAST_D", "hex_coast_D", { "water","water","water","water","coast","coast" }, 15, {}, 0, true },
        { "COAST_E", "hex_coast_E", { "grass","grass","coast","coast","grass","grass" }, 10, {}, 0, true },
        { "GRASS_SLOPE_HIGH", "hex_grass_sloped_high", { "grass","grass","grass","grass","grass","grass" }, 20, { 0, 1, 2 }, 2, false },
        { "ROAD_A_SLOPE_HIGH", "hex_road_A_sloped_high", { "grass","road","grass","grass","road","grass" }, 12, { 0, 1, 2 }, 2, false },
        { "GRASS_SLOPE_LOW", "hex_grass_sloped_low", { "grass","grass","grass","grass","grass","grass" }, 20, { 0, 1, 2 }, 1, false },
        { "ROAD_A_SLOPE_LOW", "hex_road_A_sloped_low", { "grass","road","grass","grass","road","grass" }, 12, { 0, 1, 2 }, 1, false },
    };

    auto stateKey = [](const TileState& s) {
        return std::to_string(s.type) + "_" + std::to_string(s.rotation) + "_" + std::to_string(s.level);
    };
    auto parseStateKey = [](const std::string& key) {
        TileState s{};
        size_t p1 = key.find('_');
        size_t p2 = key.find('_', p1 + 1);
        s.type = std::stoi(key.substr(0, p1));
        s.rotation = std::stoi(key.substr(p1 + 1, p2 - p1 - 1));
        s.level = std::stoi(key.substr(p2 + 1));
        return s;
    };

    std::unordered_map<std::string, int> tileIndexByName;
    for (int i = 0; i < static_cast<int>(tileList.size()); i++) {
        tileIndexByName[tileList[i].name] = i;
    }

    std::vector<TileState> allStates;
    for (int type = 0; type < static_cast<int>(tileList.size()); type++) {
        const auto& def = tileList[type];
        const bool isSlope = !def.highEdges.empty();
        for (int rot = 0; rot < 6; rot++) {
            if (isSlope) {
                const int inc = def.levelIncrement > 0 ? def.levelIncrement : 1;
                const int maxBase = LEVELS_COUNT - 1 - inc;
                for (int level = 0; level <= maxBase; level++) allStates.push_back({ type, rot, level });
            } else {
                for (int level = 0; level < LEVELS_COUNT; level++) allStates.push_back({ type, rot, level });
            }
        }
    }

    std::unordered_set<std::string> allStateKeys;
    allStateKeys.reserve(allStates.size());
    for (const auto& s : allStates) allStateKeys.insert(stateKey(s));

    using DirLevelStates = std::array<std::unordered_map<int, std::unordered_set<std::string>>, 6>;
    std::unordered_map<std::string, std::array<EdgeInfo, 6>> stateEdges;
    std::unordered_map<std::string, DirLevelStates> byEdge;

    auto rotatedEdgeType = [&](const TileDef& def, int rotation, int dir) {
        std::array<std::string, 6> out{};
        for (int i = 0; i < 6; i++) out[(i + rotation) % 6] = def.edges[i];
        return out[dir];
    };
    auto getEdgeLevel = [&](const TileDef& def, int rotation, int dir, int baseLevel) {
        if (def.highEdges.empty()) return baseLevel;
        const int inc = def.levelIncrement > 0 ? def.levelIncrement : 1;
        for (int hd : def.highEdges) {
            if ((hd + rotation) % 6 == dir) return baseLevel + inc;
        }
        return baseLevel;
    };

    for (const auto& s : allStates) {
        const auto key = stateKey(s);
        std::array<EdgeInfo, 6> edges{};
        for (int dir = 0; dir < 6; dir++) {
            edges[dir] = { rotatedEdgeType(tileList[s.type], s.rotation, dir), getEdgeLevel(tileList[s.type], s.rotation, dir, s.level) };
            byEdge[edges[dir].type][dir][edges[dir].level].insert(key);
        }
        stateEdges[key] = edges;
    }

    std::unordered_map<std::string, Cell> cells;
    cells.reserve(coords.size());
    for (const auto& c : coords) {
        Cell cell{};
        cell.possibilities = allStateKeys;
        cells[cellKey(c.q, c.r)] = std::move(cell);
    }

    const int tGrass = tileIndexByName.count("GRASS") ? tileIndexByName["GRASS"] : 0;

    // Masque macro de relief pour éviter les mini montagnes isolées.
    // On garde la logique WFC, mais on limite les états "slope" aux zones crédibles.
    std::unordered_set<int> slopeLowTypes;
    std::unordered_set<int> slopeHighTypes;
    for (int i = 0; i < static_cast<int>(tileList.size()); i++) {
        const auto& n = tileList[i].name;
        if (n.find("SLOPE_LOW") != std::string::npos) slopeLowTypes.insert(i);
        if (n.find("SLOPE_HIGH") != std::string::npos) slopeHighTypes.insert(i);
    }
    std::unordered_set<int> allSlopeTypes = slopeLowTypes;
    allSlopeTypes.insert(slopeHighTypes.begin(), slopeHighTypes.end());

    auto applySlopePolicy = [&](Cell& cell, int policy) {
        // policy: 0 = no slopes, 1 = low only, 2 = low+high
        std::vector<std::string> toRemove;
        toRemove.reserve(cell.possibilities.size());
        for (const auto& sKey : cell.possibilities) {
            const auto s = parseStateKey(sKey);
            const bool isLow = slopeLowTypes.find(s.type) != slopeLowTypes.end();
            const bool isHigh = slopeHighTypes.find(s.type) != slopeHighTypes.end();
            if (policy == 0 && (isLow || isHigh)) {
                toRemove.push_back(sKey);
            } else if (policy == 1 && isHigh) {
                toRemove.push_back(sKey);
            }
        }
        for (const auto& k : toRemove) cell.possibilities.erase(k);
        if (cell.possibilities.empty()) {
            // Fallback de sécurité: au moins GRASS reste possible.
            for (const auto& s : allStates) {
                if (s.type != tGrass) continue;
                cell.possibilities.insert(stateKey(s));
            }
        }
    };

    for (const auto& c : coords) {
        auto it = cells.find(cellKey(c.q, c.r));
        if (it == cells.end()) continue;
        auto& cell = it->second;

        const float dNorm = static_cast<float>(hexDist(c.q, c.r)) / static_cast<float>(std::max(1, mapRadius));
        const float inland = 1.0f - clamp01(dNorm); // 1 vers centre, 0 vers bord
        const float broad = fbm(mapSeed + 8201, c.q * 0.055f, c.r * 0.055f, 3);
        const float ridge = std::abs(fbm(mapSeed + 8202, c.q * 0.11f, c.r * 0.11f, 2) - 0.5f) * 2.0f;
        const float mountainPotential = inland * 0.62f + broad * 0.26f + ridge * 0.12f;

        if (mountainPotential < 0.53f) {
            applySlopePolicy(cell, 0); // pas de pente
        } else if (mountainPotential < 0.72f) {
            applySlopePolicy(cell, 1); // seulement pentes low
        } else {
            applySlopePolicy(cell, 2); // zone montagneuse principale
        }
    }

    std::unordered_set<int> noChainTypes;
    for (int i = 0; i < static_cast<int>(tileList.size()); i++) {
        if (tileList[i].preventChaining) noChainTypes.insert(i);
    }

    std::vector<std::string> propagationStack;
    std::vector<TrailEntry> trail;
    std::vector<Decision> decisions;
    int backtracks = 0;
    const int maxBacktracks = 600;
    Rng rng(static_cast<uint32_t>(mapSeed) ^ 0x9e3779b9u);

    auto parseCellKey = [](const std::string& key) {
        const auto p = key.find(',');
        return AxialCell{ std::stoi(key.substr(0, p)), std::stoi(key.substr(p + 1)) };
    };

    auto pruneChaining = [&](const std::string& key, int type) {
        const AxialCell c = parseCellKey(key);
        const std::string prefix = std::to_string(type) + "_";
        for (int di = 0; di < 6; di++) {
            const auto nk = cellKey(c.q + kDirs[di].q, c.r + kDirs[di].r);
            auto it = cells.find(nk);
            if (it == cells.end() || it->second.collapsed) continue;
            bool changed = false;
            std::vector<std::string> toRemove;
            toRemove.reserve(it->second.possibilities.size());
            for (const auto& sKey : it->second.possibilities) {
                if (sKey.rfind(prefix, 0) == 0) toRemove.push_back(sKey);
            }
            for (const auto& rem : toRemove) {
                it->second.possibilities.erase(rem);
                trail.push_back({ nk, rem });
                changed = true;
            }
            if (changed && !it->second.possibilities.empty()) propagationStack.push_back(nk);
        }
    };

    auto weightedPick = [&](const std::unordered_set<std::string>& possibilities, const std::unordered_set<std::string>& excluded) -> std::string {
        std::vector<std::string> available;
        available.reserve(possibilities.size());
        int totalWeight = 0;
        std::vector<int> weights;
        for (const auto& sKey : possibilities) {
            if (excluded.find(sKey) != excluded.end()) continue;
            const auto s = parseStateKey(sKey);
            const int w = std::max(1, tileList[s.type].weight);
            available.push_back(sKey);
            weights.push_back(w);
            totalWeight += w;
        }
        if (available.empty()) return {};
        int r = static_cast<int>(rng.next01() * static_cast<float>(totalWeight));
        if (r >= totalWeight) r = totalWeight - 1;
        for (size_t i = 0; i < available.size(); i++) {
            r -= weights[i];
            if (r < 0) return available[i];
        }
        return available.back();
    };

    auto propagate = [&]() {
        while (!propagationStack.empty()) {
            const std::string key = propagationStack.back();
            propagationStack.pop_back();
            const auto srcIt = cells.find(key);
            if (srcIt == cells.end()) continue;
            const auto& srcCell = srcIt->second;
            const AxialCell c = parseCellKey(key);

            for (int di = 0; di < 6; di++) {
                const auto nk = cellKey(c.q + kDirs[di].q, c.r + kDirs[di].r);
                auto dstIt = cells.find(nk);
                if (dstIt == cells.end() || dstIt->second.collapsed) continue;
                auto& dst = dstIt->second;

                std::unordered_set<std::string> allowed;
                std::unordered_set<std::string> looked;
                for (const auto& sKey : srcCell.possibilities) {
                    const auto eIt = stateEdges.find(sKey);
                    if (eIt == stateEdges.end()) continue;
                    const auto& edge = eIt->second[di];
                    const std::string lk = edge.type + "#" + std::to_string(edge.level);
                    if (looked.find(lk) != looked.end()) continue;
                    looked.insert(lk);
                    const int opposite = (di + 3) % 6;
                    auto typeIt = byEdge.find(edge.type);
                    if (typeIt == byEdge.end()) continue;
                    auto levelIt = typeIt->second[opposite].find(edge.level);
                    if (levelIt == typeIt->second[opposite].end()) continue;
                    for (const auto& k : levelIt->second) allowed.insert(k);
                }

                bool changed = false;
                std::vector<std::string> toRemove;
                toRemove.reserve(dst.possibilities.size());
                for (const auto& sKey : dst.possibilities) {
                    if (allowed.find(sKey) == allowed.end()) toRemove.push_back(sKey);
                }
                for (const auto& rem : toRemove) {
                    dst.possibilities.erase(rem);
                    trail.push_back({ nk, rem });
                    changed = true;
                }

                if (dst.possibilities.empty()) return false;
                if (changed) propagationStack.push_back(nk);
            }
        }
        return true;
    };

    auto applyCollapse = [&](const std::string& key, const std::string& selected) {
        auto it = cells.find(key);
        if (it == cells.end()) return false;
        auto& cell = it->second;
        if (cell.possibilities.find(selected) == cell.possibilities.end()) return false;
        cell.possibilities.clear();
        cell.possibilities.insert(selected);
        cell.collapsed = true;
        cell.tile = parseStateKey(selected);
        propagationStack.push_back(key);
        if (noChainTypes.find(cell.tile.type) != noChainTypes.end()) pruneChaining(key, cell.tile.type);
        return true;
    };

    auto chooseLowestEntropy = [&]() -> std::string {
        float best = 1e9f;
        std::string key;
        for (auto& it : cells) {
            if (it.second.collapsed || it.second.possibilities.empty()) continue;
            const float entropy = std::log(static_cast<float>(it.second.possibilities.size())) + rng.next01() * 0.001f;
            if (entropy < best) {
                best = entropy;
                key = it.first;
            }
        }
        return key;
    };

    std::function<bool()> undoLastDecision = [&]() -> bool {
        if (decisions.empty()) return false;
        auto decision = decisions.back();
        decisions.pop_back();
        for (size_t i = trail.size(); i > decision.trailStart; i--) {
            const auto& entry = trail[i - 1];
            cells[entry.key].possibilities.insert(entry.stateKey);
        }
        trail.resize(decision.trailStart);
        auto& cell = cells[decision.targetKey];
        cell.possibilities = decision.prevPossibilities;
        cell.collapsed = false;
        propagationStack.clear();

        const std::string selected = weightedPick(cell.possibilities, decision.triedStates);
        if (selected.empty()) return undoLastDecision();
        decision.triedStates.insert(selected);
        decisions.push_back(decision);
        if (!applyCollapse(decision.targetKey, selected)) return undoLastDecision();
        return propagate() || undoLastDecision();
    };

    auto forceCollapse = [&](const std::string& key, int type, int rotation, int level) {
        const std::string wanted = stateKey({ type, rotation, level });
        auto it = cells.find(key);
        if (it == cells.end()) return false;
        if (it->second.possibilities.find(wanted) == it->second.possibilities.end()) return false;
        return applyCollapse(key, wanted);
    };

    const int tWater = tileIndexByName.count("WATER") ? tileIndexByName["WATER"] : 1;
    forceCollapse(cellKey(0, 0), tGrass, 0, 0);
    if (!propagate()) {
        generatedMapTiles.clear();
        for (const auto& c : coords) {
            PacketMapTile t{};
            t.q = static_cast<int16_t>(c.q);
            t.r = static_cast<int16_t>(c.r);
            t.rotation = 0;
            t.level = 0;
            std::memset(t.mesh, 0, sizeof(t.mesh));
            std::strncpy(t.mesh, "hex_grass", sizeof(t.mesh) - 1);
            generatedMapTiles.push_back(t);
        }
        return;
    }

    const int waterSide = static_cast<int>(hash2(mapSeed + 91, 13, 29) * 6.0f) % 6;
    int bestProj = -1e9;
    std::vector<AxialCell> edgeCandidates;
    for (const auto& c : coords) {
        if (hexDist(c.q, c.r) != mapRadius) continue;
        const int proj = c.q * kDirs[waterSide].q + c.r * kDirs[waterSide].r;
        if (proj > bestProj) {
            bestProj = proj;
            edgeCandidates.clear();
            edgeCandidates.push_back(c);
        } else if (proj == bestProj) {
            edgeCandidates.push_back(c);
        }
    }
    if (!edgeCandidates.empty()) {
        const size_t pick = static_cast<size_t>(rng.nextU32() % static_cast<uint32_t>(edgeCandidates.size()));
        forceCollapse(cellKey(edgeCandidates[pick].q, edgeCandidates[pick].r), tWater, 0, 0);
        if (!propagate()) {
            generatedMapTiles.clear();
            for (const auto& c : coords) {
                PacketMapTile t{};
                t.q = static_cast<int16_t>(c.q);
                t.r = static_cast<int16_t>(c.r);
                t.rotation = 0;
                t.level = 0;
                std::memset(t.mesh, 0, sizeof(t.mesh));
                std::strncpy(t.mesh, "hex_grass", sizeof(t.mesh) - 1);
                generatedMapTiles.push_back(t);
            }
            return;
        }
    }

    bool solved = false;
    while (true) {
        const std::string target = chooseLowestEntropy();
        if (target.empty()) {
            solved = true;
            break;
        }

        decisions.push_back({ target, cells[target].possibilities, trail.size(), {} });
        auto& decision = decisions.back();
        const std::string selected = weightedPick(cells[target].possibilities, decision.triedStates);
        if (selected.empty()) {
            if (++backtracks > maxBacktracks || !undoLastDecision()) break;
            continue;
        }
        decision.triedStates.insert(selected);

        if (!applyCollapse(target, selected)) {
            if (++backtracks > maxBacktracks || !undoLastDecision()) break;
            continue;
        }
        if (!propagate()) {
            if (++backtracks > maxBacktracks || !undoLastDecision()) break;
        }
    }

    generatedMapTiles.reserve(coords.size());

    for (const auto& c : coords) {
        const auto k = cellKey(c.q, c.r);
        auto it = cells.find(k);
        TileState s{ tGrass, 0, 0 };
        if (solved && it != cells.end() && it->second.collapsed) {
            s = it->second.tile;
        } else if (it != cells.end() && !it->second.possibilities.empty()) {
            s = parseStateKey(*it->second.possibilities.begin());
        }
        const auto& def = tileList[s.type];

        PacketMapTile t{};
        t.q = static_cast<int16_t>(c.q);
        t.r = static_cast<int16_t>(c.r);
        t.rotation = static_cast<uint8_t>((s.rotation % 6 + 6) % 6);
        t.level = static_cast<uint8_t>(std::clamp(s.level, 0, 255));
        std::memset(t.mesh, 0, sizeof(t.mesh));
        std::strncpy(t.mesh, def.mesh.c_str(), sizeof(t.mesh) - 1);
        generatedMapTiles.push_back(t);

    }

    // Rayon x3 + WFC => gros pic temporaire d'allocation.
    // On force un trim pour rendre la RAM au système après génération.
#if defined(__GLIBC__)
    malloc_trim(0);
#endif
}

void Game::removePlayer(int clientSocket) {
    int playerId = -1;
    {
        std::lock_guard<std::mutex> lock(mutex);
        
        auto it = std::find(clients.begin(), clients.end(), clientSocket);
        if (it != clients.end()) {
            clients.erase(it);
            
            bool removedEntity = false;
            int entityId = -1;
            players.removePlayer(clientSocket, playerId, removedEntity, entityId);
            
            if (removedEntity && entityId != -1) {
                entities.erase(entityId);
                PacketEntityDelete deletePacket;
                deletePacket.id = entityId;
                network.broadcast(MessageType::S2C_ENTITY_DELETE, &deletePacket, sizeof(deletePacket));
            }
            
            if (playerId != -1) {
                vr.removeVRPlayer(playerId);
            }
        }
    }
}

bool Game::hasPlayer(int clientSocket) const {
    std::lock_guard<std::mutex> lock(mutex);
    return players.hasPlayer(clientSocket);
}

int Game::getPlayerId(int clientSocket) const {
    std::lock_guard<std::mutex> lock(mutex);
    return players.getPlayerId(clientSocket);
}

std::vector<int> Game::getPlayersCopy() const {
    std::lock_guard<std::mutex> lock(mutex);
    return clients;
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
    
    network.broadcast(MessageType::S2C_GAME_START, &packet, sizeof(packet));
    
    onGameStarted();
}

void Game::onGameStarted() {
    gameStarted = true;
    startTime = std::chrono::steady_clock::now();

    // attribue un camp à chaque joueur et initialise leur or
    players.assignCampsToPlayers(camps);
    
    // informe tous les clients de qui possède quel camp
    for (int socket : clients) {
        network.sendCampEntities(socket, camps);
    }
}


void Game::onVRPositionReceive(int clientSocket, PacketVRPosition* position) {
    std::lock_guard<std::mutex> lock(mutex);
    vr.onVRPositionReceive(clientSocket, position);
}

void Game::onChatReceive(int clientSocket, const char* message) {
    std::lock_guard<std::mutex> lock(mutex);
    chat.onChatReceive(clientSocket, message);
}

void Game::onCampInteract(int clientSocket, PacketCampInteract* packet) {
    std::lock_guard<std::mutex> lock(mutex);
    
    if (!players.hasPlayer(clientSocket)) return;
    int playerId = players.getPlayerId(clientSocket);
    
    auto it = std::find_if(camps.begin(), camps.end(), [packet](const std::unique_ptr<Camp>& camp) {
        return camp->getCampId() == packet->campId;
    });
    
    if (it != camps.end()) {
        Camp* camp = it->get();
        
        int campOwner = camp->getOwnerId();
        if (campOwner != playerId && campOwner != 0) {
            return;
        }
        
        int entityIdBefore = nextEntityId;
        
        camp->onInteract(packet->actionType, packet->troopType);
        
        // envoie les nouvelles entités créées à tous les clients
        std::vector<Troop*> newlyCreatedTroops;
        for (auto& entityPair : entities) {
            if (entityPair.first >= entityIdBefore) {
                Troop* troop = dynamic_cast<Troop*>(entityPair.second.get());
                if (troop) {
                    // rattache la troupe au camp
                    troop->setCampId(camp->getCampId());
                    // propriétaire logique (pour le combat), même si le camp est neutre
                    troop->setOwnerId(playerId);
                    newlyCreatedTroops.push_back(troop);
                    
                    PacketTroopCreate troopPacket;
                    troopPacket.entityState = troop->getState();
                    troopPacket.troopState.id = troop->getId();
                    troopPacket.troopState.troopType = static_cast<int>(troop->getTroopType());
                    troopPacket.troopState.campId = troop->getCampId();
                    troopPacket.troopState.price = troop->getPrice();
                    troopPacket.troopState.hp = troop->getHp();
                    troopPacket.troopState.maxHp = troop->getMaxHp();
                    troopPacket.troopState.damage = troop->getDamage();
                    troopPacket.troopState.hitSpeed = troop->getHitSpeed();
                    troopPacket.troopState.buildTime = troop->getBuildTime();
                    troopPacket.troopState.walkSpeed = troop->getWalkSpeed();
                    troopPacket.troopState.range = troop->getRange();
                    network.broadcast(MessageType::S2C_TROOP_CREATE, &troopPacket, sizeof(troopPacket));
                } else {
                    PacketEntityCreate createPacket;
                    createPacket.state = entityPair.second->getState();
                    network.broadcast(MessageType::S2C_ENTITY_CREATE, &createPacket, sizeof(createPacket));
                }
            }
        }

        if (!newlyCreatedTroops.empty()) {
            TroopGroup* group = createTroopGroup(playerId, camp->getCampId());
            camp->attachGroup(group);
            for (Troop* t : newlyCreatedTroops) {
                group->troops.push_back(t);
                t->setGroupId(group->id);
            }
        }
        
        for (int socket : clients) {
            network.sendCampEntities(socket, camps);
        }
    }
}

void Game::onCampSendTroops(int clientSocket, PacketCampSendTroops* packet) {
    std::lock_guard<std::mutex> lock(mutex);

    if (!players.hasPlayer(clientSocket)) return;
    const int playerId = players.getPlayerId(clientSocket);

    auto findCampById = [this](int campId) -> Camp* {
        auto it = std::find_if(camps.begin(), camps.end(), [campId](const std::unique_ptr<Camp>& c) {
            return c->getCampId() == campId;
        });
        return it != camps.end() ? it->get() : nullptr;
    };

    Camp* fromCamp = findCampById(packet->fromCampId);
    Camp* toCamp = findCampById(packet->toCampId);
    if (!fromCamp || !toCamp) return;
    if (fromCamp == toCamp) return;

    const int fromOwner = fromCamp->getOwnerId();
    if (fromOwner != playerId) return;

    // sélection des troupes à envoyer
    std::vector<Troop*> troopsToSend;
    for (TroopGroup* group : fromCamp->getGroups()) {
        if (!group) continue;
        for (Troop* t : group->troops) {
            if (t && t->isAlive()) troopsToSend.push_back(t);
        }
    }

    if (troopsToSend.empty()) return;

    // mode 0 = toutes les troupes (pour l'instant)
    if (packet->mode != 0) {
        // si on supporte un jour un mode "count", on prendra les N premières
        int count = packet->count;
        if (count < 0) count = 0;
        if (count < (int)troopsToSend.size()) {
            troopsToSend.resize(count);
        }
    }

    auto broadcastTroopState = [this](Troop* troop) {
        PacketTroopUpdate up;
        up.troopState.id = troop->getId();
        up.troopState.troopType = static_cast<int>(troop->getTroopType());
        up.troopState.campId = troop->getCampId();
        up.troopState.price = troop->getPrice();
        up.troopState.hp = troop->getHp();
        up.troopState.maxHp = troop->getMaxHp();
        up.troopState.damage = troop->getDamage();
        up.troopState.hitSpeed = troop->getHitSpeed();
        up.troopState.buildTime = troop->getBuildTime();
        up.troopState.walkSpeed = troop->getWalkSpeed();
        up.troopState.range = troop->getRange();
        network.broadcast(MessageType::S2C_TROOP_UPDATE, &up, sizeof(up));
    };

    const float targetX = toCamp->getX() + 10.0f;
    const float targetZ = toCamp->getZ() + 5.0f;

    // crée un groupe de transit et un groupe de destination
    TroopGroup* transitGroup = createTroopGroup(playerId, -1);
    TroopGroup* destGroup = createTroopGroup(playerId, toCamp->getCampId());
    toCamp->attachGroup(destGroup);

    // détache les troupes de leur groupe actuel et les ajoute au groupe de transit
    for (Troop* t : troopsToSend) {
        removeTroopFromGroup(t);
        transitGroup->troops.push_back(t);
        t->setGroupId(transitGroup->id);
    }

    // déclenche les mouvements des troupes
    for (Troop* troop : troopsToSend) {
        troop->setCampId(-1); // en transit
        broadcastTroopState(troop);

        troop->setPendingDestinationCamp(toCamp->getCampId());
        const int destGroupId = destGroup->id;
        const int transitGroupId = transitGroup->id;
        troop->setArriveCallback([this, destGroupId, transitGroupId](Troop* t, int arrivedCampId) {
            // arrive callback executes inside game tick thread -> same mutex context as caller (safe)
            Camp* dest = nullptr;
            for (const auto& c : camps) {
                if (c->getCampId() == arrivedCampId) { dest = c.get(); break; }
            }
            if (!dest) return;

            TroopGroup* dg = findTroopGroupById(destGroupId);
            TroopGroup* tg = findTroopGroupById(transitGroupId);
            if (!dg) return;

            // retire la troupe du groupe de transit (si elle y est encore) et l'ajoute au groupe de destination
            if (tg) {
                auto it = std::find(tg->troops.begin(), tg->troops.end(), t);
                if (it != tg->troops.end()) tg->troops.erase(it);
                destroyTroopGroupIfEmpty(tg);
            }

            dg->attachedCampId = arrivedCampId;
            dg->troops.push_back(t);
            t->setGroupId(dg->id);
            t->setCampId(arrivedCampId);

            PacketTroopUpdate up;
            up.troopState.id = t->getId();
            up.troopState.troopType = static_cast<int>(t->getTroopType());
            up.troopState.campId = t->getCampId();
            up.troopState.price = t->getPrice();
            up.troopState.hp = t->getHp();
            up.troopState.maxHp = t->getMaxHp();
            up.troopState.damage = t->getDamage();
            up.troopState.hitSpeed = t->getHitSpeed();
            up.troopState.buildTime = t->getBuildTime();
            up.troopState.walkSpeed = t->getWalkSpeed();
            up.troopState.range = t->getRange();
            network.broadcast(MessageType::S2C_TROOP_UPDATE, &up, sizeof(up));

            for (int socket : clients) {
                network.sendCampEntities(socket, camps);
            }
        });

        troop->moveTo(targetX, targetZ, troop->getWalkSpeed(), troop->getAnimRun(), troop->getAnimIdle());
    }

    // rafraîchit la composition immédiatement pour que l'interface utilisateur reflète "en route"
    for (int socket : clients) {
        network.sendCampEntities(socket, camps);
    }
}

TroopGroup* Game::createTroopGroup(int ownerId, int attachedCampId) {
    auto g = std::make_unique<TroopGroup>();
    g->id = nextTroopGroupId++;
    g->ownerId = ownerId;
    g->attachedCampId = attachedCampId;
    TroopGroup* ptr = g.get();
    troopGroups.push_back(std::move(g));
    return ptr;
}

TroopGroup* Game::findTroopGroupById(int groupId) {
    for (auto& g : troopGroups) {
        if (g && g->id == groupId) return g.get();
    }
    return nullptr;
}

void Game::destroyTroopGroupIfEmpty(TroopGroup* group) {
    if (!group || !group->empty()) return;

    // détache le groupe de tous les camps
    for (auto& c : camps) {
        c->detachGroup(group);
    }

    // retire le groupe du stockage
    troopGroups.erase(
        std::remove_if(troopGroups.begin(), troopGroups.end(), [group](const std::unique_ptr<TroopGroup>& g) {
            return g.get() == group;
        }),
        troopGroups.end()
    );
}

void Game::removeTroopFromGroup(Troop* troop) {
    if (!troop) return;
    const int gid = troop->getGroupId();
    if (gid < 0) return;

    TroopGroup* g = findTroopGroupById(gid);
    if (!g) {
        troop->setGroupId(-1);
        return;
    }

    auto it = std::find(g->troops.begin(), g->troops.end(), troop);
    if (it != g->troops.end()) g->troops.erase(it);
    troop->setGroupId(-1);
    destroyTroopGroupIfEmpty(g);
}

Entity* Game::spawnTroop(float x, float y, float z, int troopType) {
    switch (static_cast<TroopType>(troopType)) {
        case TroopType::VIKING:
            return createMovingEntity<Viking>(x, y, z);
        case TroopType::SUPPORT:
            return createMovingEntity<Support>(x, y, z);
        case TroopType::HEALER:
            return createMovingEntity<Healer>(x, y, z);
        case TroopType::ARCHER:
            return createMovingEntity<Archer>(x, y, z);
        case TroopType::TANK:
            return createMovingEntity<Tank>(x, y, z);
        case TroopType::ANTI_ARMOR:
            return createMovingEntity<AntiArmor>(x, y, z);
        default:
            return createMovingEntity<Viking>(x, y, z);
    }
}

void Game::removeEntity(Entity* entity) {
    if (!entity) return;
    
    int eid = entity->getId();
    entities.erase(eid);
    
    PacketEntityDelete deletePacket;
    deletePacket.id = eid;
    network.broadcast(MessageType::S2C_ENTITY_DELETE, &deletePacket, sizeof(deletePacket));
}

void Game::loadWorld() {
    World::loadDefault(*this);
}

Entity* Game::createStaticEntity(float x, float y, float z, 
                                  float rotX, float rotY, float rotZ, 
                                  float scale, int animId, const std::string& model) {
    Entity* entity = createEntityInternal<Entity>(x, y, z, rotX, rotY, rotZ, scale, animId, model);
    
    // récupère la hitbox depuis hitbox data
    try {
        int targetAnim = (animId < 0) ? 0 : animId;
        const AnimHitbox& hb = getHitbox(model, targetAnim);
        entity->setBoundingBox(hb.halfX * scale, hb.halfY * scale, hb.halfZ * scale);
        
        // calcul de la collision (ignore les objets décoratifs)
        bool isDecorative = (model.find("Vegetations") != std::string::npos || 
                             model.find("Flowers") != std::string::npos ||
                             model.find("Grass") != std::string::npos ||
                             model.find("Campfire") != std::string::npos ||
                             model == "Boat.glb" || 
                             model == "Ship.glb" ||
                             model.find("lamp") != std::string::npos);
        
        entity->setCollision(!isDecorative);
    } catch (const std::exception& e) {
        throw std::runtime_error("critical error: unknown model in hitboxdata: " + model);
    }
    
    return entity;
}


int Game::checkGameEnd() {
    // si la partie a commencé et qu'au moins un joueur a quitté, on finit la partie pour tout le monde
    // on compare le nombre actuel de clients avec le nombre de joueurs requis au départ
    if (gameStarted && (int)clients.size() < maxPlayers) {
        int winnerid = 0;
        if (!clients.empty()) {
            // le dernier joueur en lice gagne la partie par forfait
            winnerid = players.getPlayerId(clients[0]);
        }
        
        // on envoie à tout le monde que la partie est terminée avec l'id du gagnant
        PacketGameEnd packet;
        packet.winnerId = winnerid;
        network.broadcast(MessageType::S2C_GAME_END, &packet, sizeof(packet));
        
        // on retourne 0 si personne n'a gagné (tout le monde est parti) ou l'id du vainqueur
        // le retour de cette fonction différent de -1 déclenche la destruction du lobby
        return winnerid == 0 ? 0 : winnerid;
    }

    // on ne vérifie pas la fin tant que la partie n'a pas commencé
    if (!gameStarted) return -1;
    
    // todo: ajouter ici les futures conditions de victoire (ex: destruction de la base adverse)

    return -1;
}

