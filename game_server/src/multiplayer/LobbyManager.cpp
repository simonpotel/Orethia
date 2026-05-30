#include "multiplayer/LobbyManager.hpp"
#include "game/core/Game.hpp"
#include <algorithm>

LobbyManager::LobbyManager(Server* server) : server(server) {
    recreationThread = std::thread(&LobbyManager::recreationLoop, this);
}

LobbyManager::~LobbyManager() {
    running = false;
    recreationCV.notify_all();
    if (recreationThread.joinable()) {
        recreationThread.join();
    }
}

void LobbyManager::init() {
    createGame(0);
    createGame(1);
    createGame(2);
}

void LobbyManager::recreationLoop() {
    while (running) {
        int gameId = -1;
        {
            std::unique_lock<std::mutex> lock(recreationMutex);
            recreationCV.wait(lock, [this] { 
                return !pendingRecreations.empty() || !running; 
            });
            
            if (!running) break;
            
            if (!pendingRecreations.empty()) {
                gameId = pendingRecreations.front();
                pendingRecreations.pop();
            }
        }
        
        if (gameId != -1) {
            std::this_thread::sleep_for(std::chrono::milliseconds(100));
            createGame(gameId);
        }
    }
}

void LobbyManager::createGame(int id) {
    std::unique_lock<std::shared_mutex> lock(mutex);  // lock exclusif pour écriture
    
    auto it = std::remove_if(games.begin(), games.end(), 
        [id](const std::shared_ptr<Game>& g) { return g->getId() == id; });
    
    if (it != games.end()) {
        games.erase(it, games.end());
    }
    
    games.push_back(std::make_shared<Game>(this, id));
}

std::shared_ptr<Game> LobbyManager::getGame(int id) {
    std::shared_lock<std::shared_mutex> lock(mutex);  // lock partagé pour lecture
    for (const auto& game : games) {
        if (game->getId() == id) {
            return game;
        }
    }
    return nullptr;
}

std::shared_ptr<Game> LobbyManager::getGameForPlayer(int clientSocket) {
    std::shared_lock<std::shared_mutex> lock(mutex);  // lock partagé pour lecture
    for (const auto& game : games) {
        if (game->hasPlayer(clientSocket)) {
            return game;
        }
    }
    return nullptr;
}

std::vector<std::shared_ptr<Game>> LobbyManager::getGamesCopy() const {
    std::shared_lock<std::shared_mutex> lock(mutex);  // lock partagé pour lecture
    return games;  // retourne une copie du vecteur
}

void LobbyManager::onGameEnd(int gameId, int winnerId) {
    {
        // on ajoute l'id de la partie à la file de recréation
        // le thread recreationLoop s'occupera de la détruire et d'en créer une nouvelle
        std::lock_guard<std::mutex> lock(recreationMutex);
        pendingRecreations.push(gameId);
    }
    recreationCV.notify_one();
}

int LobbyManager::createDynamicGame(int seed, int radius, int islandCount, int maxPlayers, bool isCustom, int aiCount, int aiDifficulty, const std::vector<int>& biomePercents, bool isRanked) {
    std::unique_lock<std::shared_mutex> lock(mutex);
    int nextId = 0;
    for (const auto& g : games) {
        if (g->getId() >= nextId) nextId = g->getId() + 1;
    }
    auto game = std::make_shared<Game>(this, nextId, maxPlayers, seed, radius, islandCount, isCustom, aiCount, aiDifficulty, biomePercents, isRanked);
    games.push_back(game);

    // Génération d'un code unique
    static const char charset[] = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ";
    std::string code = "";
    for (int i = 0; i < 6; i++) {
        code += charset[rand() % (sizeof(charset) - 1)];
    }
    
    lobbyCodes[code] = nextId;
    gameToCode[nextId] = code;

    return nextId;
}

std::shared_ptr<Game> LobbyManager::getGameByCode(const std::string& code) {
    std::shared_lock<std::shared_mutex> lock(mutex);
    auto it = lobbyCodes.find(code);
    if (it != lobbyCodes.end()) {
        const int gameId = it->second;
        for (const auto& game : games) {
            if (game->getId() == gameId) {
                return game;
            }
        }
    }
    return nullptr;
}

std::string LobbyManager::getCodeForGame(int gameId) {
    std::shared_lock<std::shared_mutex> lock(mutex);
    auto it = gameToCode.find(gameId);
    if (it != gameToCode.end()) {
        return it->second;
    }
    return "";
}

void LobbyManager::deleteDynamicGameIfEmpty(int gameId) {
    std::unique_lock<std::shared_mutex> lock(mutex);
    
    auto it = std::find_if(games.begin(), games.end(),
        [gameId](const std::shared_ptr<Game>& g) { return g->getId() == gameId; });
    
    if (it == games.end()) return;
    
    // Ne supprime que les lobbies dynamiques (ceux qui ont un code) sans joueur humain.
    // Les IA ne gardent pas un lobby privé en vie si tous les humains sont partis.
    auto codeIt = gameToCode.find(gameId);
    if (codeIt == gameToCode.end()) return; // lobby statique, on ne touche pas
    
    if ((*it)->getHumanPlayerCount() > 0) return; // encore des joueurs humains dedans
    
    // Supprime les entrées dans les maps de codes
    const std::string& code = codeIt->second;
    lobbyCodes.erase(code);
    gameToCode.erase(codeIt);
    
    // Supprime le lobby
    games.erase(it);
}
