#include "net/Server.hpp"
#include "game/core/Game.hpp"
#include <thread>
#include <iostream>
#include <algorithm>
#include <chrono>
#include <cstring>
#include <exception>
#include <curl/curl.h>

#ifdef _WIN32
    #pragma comment(lib, "ws2_32.lib")
    #define close(s) closesocket(s)
    #define socklen_t int
#else
    #include <unistd.h>
#endif

Server::Server(int port) : port(port), running(false), auth(this), lobbyManager(this) {
// code différent sur windows par rapport à linux due au système de sockets différent
#ifdef _WIN32
    // initialisation de winsock sur windows
    WSADATA wsaData;
    WSAStartup(MAKEWORD(2, 2), &wsaData);
#endif
    // création du socket tcp
    serverSocket = socket(AF_INET, SOCK_STREAM, 0);
    
    // permet de réutiliser l'adresse immédiatement
    int opt = 1;
#ifdef _WIN32
    setsockopt(serverSocket, SOL_SOCKET, SO_REUSEADDR, (const char*)&opt, sizeof(opt));
#else
    setsockopt(serverSocket, SOL_SOCKET, SO_REUSEADDR, &opt, sizeof(opt));
#endif
    
    // configuration de l'adresse du serveur
    sockaddr_in address;
    address.sin_family = AF_INET;
    address.sin_addr.s_addr = INADDR_ANY; // écoute sur toutes les interfaces
    address.sin_port = htons(port);
    
    // lie le socket au port
    if (bind(serverSocket, (sockaddr*)&address, sizeof(address)) < 0) {
        std::cerr << "Bind failed" << std::endl;
    }
    // écoute avec le maximum de connexions simultanées supportées par le système
    listen(serverSocket, SOMAXCONN);
    
    // initialise le gestionnaire de lobbies
    lobbyManager.init();
    
    // enregistre le handler interne pour rejoindre un lobby
    using namespace std::placeholders;
    dispatcher.registerHandler(MessageType::C2S_AUTHENTICATE, std::bind(&Auth::onAuthenticate, &auth, std::placeholders::_1, std::placeholders::_2, std::placeholders::_3));
    dispatcher.registerHandler(MessageType::JOIN_LOBBY, std::bind(&Server::onJoinLobby, this, std::placeholders::_1, std::placeholders::_2, std::placeholders::_3));
    dispatcher.registerHandler(MessageType::C2S_CHAT_SEND, std::bind(&Server::onChatSend, this, std::placeholders::_1, std::placeholders::_2, std::placeholders::_3));
    dispatcher.registerHandler(MessageType::C2S_VR_POSITION, std::bind(&Server::onVRPosition, this, std::placeholders::_1, std::placeholders::_2, std::placeholders::_3));
    dispatcher.registerHandler(MessageType::C2S_CAMP_INTERACT, std::bind(&Server::onCampInteract, this, std::placeholders::_1, std::placeholders::_2, std::placeholders::_3));
    dispatcher.registerHandler(MessageType::C2S_CAMP_SEND_TROOPS, std::bind(&Server::onCampSendTroops, this, std::placeholders::_1, std::placeholders::_2, std::placeholders::_3));
    dispatcher.registerHandler(MessageType::C2S_LOBBY_CREATE, std::bind(&Server::onLobbyCreate, this, std::placeholders::_1, std::placeholders::_2, std::placeholders::_3));
    dispatcher.registerHandler(MessageType::C2S_LOBBY_JOIN_CODE, std::bind(&Server::onLobbyJoinCode, this, std::placeholders::_1, std::placeholders::_2, std::placeholders::_3));
    dispatcher.registerHandler(MessageType::C2S_LOBBY_START, std::bind(&Server::onLobbyStart, this, std::placeholders::_1, std::placeholders::_2, std::placeholders::_3));
    dispatcher.registerHandler(MessageType::C2S_LOBBY_LEAVE, std::bind(&Server::onLobbyLeave, this, std::placeholders::_1, std::placeholders::_2, std::placeholders::_3));
    dispatcher.registerHandler(MessageType::C2S_LOBBY_CHECK, std::bind(&Server::onLobbyCheck, this, std::placeholders::_1, std::placeholders::_2, std::placeholders::_3));
    dispatcher.registerHandler(MessageType::C2S_SHIP_ORDER, std::bind(&Server::onShipOrderHandler, this, std::placeholders::_1, std::placeholders::_2, std::placeholders::_3));
    dispatcher.registerHandler(MessageType::C2S_TROOP_MOVE_TO, std::bind(&Server::onTroopMoveToHandler, this, std::placeholders::_1, std::placeholders::_2, std::placeholders::_3));
    dispatcher.registerHandler(MessageType::C2S_GAME_LOADED, std::bind(&Server::onGameLoaded, this, std::placeholders::_1, std::placeholders::_2, std::placeholders::_3));
    dispatcher.registerHandler(MessageType::C2S_USE_SKILL, std::bind(&Server::onUseSkill, this, std::placeholders::_1, std::placeholders::_2, std::placeholders::_3));
}

Server::~Server() {
    stop();
    close(serverSocket);
#ifdef _WIN32
    // nettoyage de winsock sur windows
    WSACleanup();
#endif
}

void Server::start() {
    running = true;
    // lance un thread pour accepter les connexions
    std::thread acceptThread(&Server::acceptConnections, this);
    acceptThread.detach();
    
    std::cout << "WebSocket server listening on port " << port << std::endl;
    
    // boucle principale
    while (running) {
        std::this_thread::sleep_for(std::chrono::seconds(1));
    }
}

void Server::stop() {
    running = false;
}

void Server::acceptConnections() {
    while (running) {
        sockaddr_in clientAddress;
        socklen_t clientLen = sizeof(clientAddress);
        // attend une nouvelle connexion
        int clientSocket = accept(serverSocket, (sockaddr*)&clientAddress, &clientLen);
        
        if (clientSocket < 0) {
            continue;
        }
        std::cout << "[NET] Accepted connection on socket " << clientSocket << std::endl;
        clients.push_back(clientSocket);
        wsHandshake[clientSocket] = false;
        
        // lance un thread pour gérer ce client
        std::thread clientThread(&Server::handleClient, this, clientSocket);
        clientThread.detach();
    }
}

void Server::handleClient(int clientSocket) {
    // buffer résiduel : accumule les octets partiels entre deux recv()
    std::vector<uint8_t> residual;
    std::string handshakeRequest;
    char recvBuf[8192];
    auto rateWindowStart = std::chrono::steady_clock::now();
    int rateWindowMessages = 0;
    std::map<int, int> rateWindowByType;

    while (running) {
        int received = recv(clientSocket, recvBuf, sizeof(recvBuf), 0);

        if (received <= 0) {
            std::cout << "[NET] Connection closed or recv error on socket " << clientSocket << ", received=" << received << std::endl;
            break;
        }

        // handshake websocket
        bool wasHandshaken = wsHandshake[clientSocket];
        if (!wasHandshaken) {
            handshakeRequest.append(recvBuf, received);
            if (handshakeRequest.size() > 16384) {
                std::cerr << "[WS] ERROR: Handshake request too large on socket " << clientSocket << "!" << std::endl;
                break;
            }

            size_t headerEnd = handshakeRequest.find("\r\n\r\n");
            if (headerEnd == std::string::npos) {
                continue;
            }

            std::string request = handshakeRequest.substr(0, headerEnd + 4);
            std::string key = WebSocket::extractWebSocketKey(request);
            if (!key.empty()) {
                std::string response = WebSocket::createHandshakeResponse(key);
                ssize_t sent = ::send(clientSocket, response.c_str(), response.length(), 0);
                if (sent == (ssize_t)response.length()) {
                    wsHandshake[clientSocket] = true;
                    std::cout << "[NET] WebSocket handshake successful for socket " << clientSocket << std::endl;
                    sendLobbyList(clientSocket);
                    size_t payloadStart = headerEnd + 4;
                    if (payloadStart < handshakeRequest.size()) {
                        residual.insert(
                            residual.end(),
                            handshakeRequest.begin() + payloadStart,
                            handshakeRequest.end()
                        );
                    }
                    handshakeRequest.clear();
                } else {
                    std::cerr << "[WS] ERROR: Failed to send full handshake response on socket " << clientSocket << "!" << std::endl;
                    break;
                }
            } else {
                std::cerr << "[WS] ERROR: Empty key in handshake request on socket " << clientSocket << "!" << std::endl;
                break;
            }
        }

        // accumule les octets reçus dans le buffer résiduel
        if (wasHandshaken) {
            residual.insert(residual.end(), recvBuf, recvBuf + received);
        }

        // traite TOUS les frames WebSocket présents dans le buffer résiduel
        size_t offset = 0;
        bool closeRequested = false;
        while (offset < residual.size()) {
            std::vector<uint8_t> payload;
            uint8_t opcode = 0;
            size_t consumed = WebSocket::decodeFrameAt(residual, offset, payload, opcode);

            if (consumed == 0) break;
            offset += consumed;

            if (opcode == WebSocket::OPCODE_CLOSE) {
                std::cout << "[NET] CLOSE frame received on socket " << clientSocket << std::endl;
                closeRequested = true;
                break;
            }
            if (opcode == WebSocket::OPCODE_PING) continue;
            if (opcode == WebSocket::OPCODE_PONG) continue;

            // payload trop petit pour contenir un header
            if (payload.size() < 8) {
                if (payload.size() > 0) {
                    std::cerr << "[NET] ERROR: WebSocket payload too small (" << payload.size() << " < 8) on socket " << clientSocket << " opcode=" << (int)opcode << std::endl;
                }
                continue;
            }

            // décode le header du message
            MessageHeader header;
            memcpy(&header, payload.data(), sizeof(MessageHeader));

            // extrait les données et valide la taille du payload
            void* data = nullptr;
            if (header.size > 0) {
                if (payload.size() >= 8 + (size_t)header.size) {
                    data = new char[header.size];
                    memcpy(data, payload.data() + 8, header.size);
                } else {
                    std::cerr << "[NET] ERROR: Payload size mismatch (" << payload.size() << " < " << 8 + header.size << ") on socket " << clientSocket << " messageType=" << (int)header.type << std::endl;
                    continue;
                }
            }

            // PING → PONG immédiat, pas de handler dédié
            if (header.type == MessageType::PING) {
                sendMessage(clientSocket, MessageType::PONG, data, header.size);
                if (data) delete[] (char*)data;
                continue;
            }

            // dispatche vers les handlers enregistrés
            auto* handlers = dispatcher.getHandlers(header.type);
            if (handlers) {
                rateWindowMessages++;
                rateWindowByType[static_cast<int>(header.type)]++;
                const auto now = std::chrono::steady_clock::now();
                if (std::chrono::duration_cast<std::chrono::seconds>(now - rateWindowStart).count() >= 1) {
                    if (rateWindowMessages >= 20) {
                        std::cout << "[NET_RATE] socket=" << clientSocket
                                  << " msgsPerSec=" << rateWindowMessages
                                  << " types=";
                        bool first = true;
                        for (const auto& pair : rateWindowByType) {
                            if (!first) std::cout << ",";
                            std::cout << pair.first << ":" << pair.second;
                            first = false;
                        }
                        std::cout << std::endl;
                    }
                    rateWindowMessages = 0;
                    rateWindowByType.clear();
                    rateWindowStart = now;
                }

                if (!auth.checkSecurity(clientSocket, header.type)) {
                    std::cout << "[NET] WARNING: message type " << (int)header.type << " blocked by security check on socket " << clientSocket << std::endl;
                    if (data) delete[] (char*)data;
                    goto disconnect;
                }

                for (auto& handler : *handlers) {
                    handler(clientSocket, data, header.size);
                }
            } else {
                std::cout << "[NET] WARNING: No handlers registered for message type " << (int)header.type << " from socket " << clientSocket << std::endl;
            }

            if (data) delete[] (char*)data;
        }

        // garde uniquement les octets non consommés (frame incomplète)
        if (offset > 0) {
            residual.erase(residual.begin(), residual.begin() + offset);
        }

        if (closeRequested) break;
    }

    disconnect:
    removeClient(clientSocket);
    close(clientSocket);
}



void Server::removeClient(int clientSocket) {
    std::cout << "[NET] removeClient socket=" << clientSocket << std::endl;
    auto game = lobbyManager.getGameForPlayer(clientSocket);
    if (game) {
        int gameId = game->getId();
        std::cout << "[NET] socket=" << clientSocket << " leaving game=" << gameId << std::endl;
        game->removePlayer(clientSocket);
        game.reset(); // libère le shared_ptr avant de potentiellement supprimer le lobby
        lobbyManager.deleteDynamicGameIfEmpty(gameId);
    }

    clients.erase(
        std::remove(clients.begin(), clients.end(), clientSocket),
        clients.end()
    );
    auth.removeClient(clientSocket);
    wsHandshake.erase(clientSocket);
}

void Server::onJoinLobby(int clientSocket, void* data, int size) {
    if (size < sizeof(PacketJoinLobby)) {
        std::cerr << "[LOBBY] ERROR: Join packet size mismatch on socket " << clientSocket << std::endl;
        return;
    }
    
    PacketJoinLobby* packet = (PacketJoinLobby*)data;
    std::cout << "[LOBBY] Client socket " << clientSocket << " requesting to join lobbyId=" << packet->lobbyId << std::endl;
    auto game = lobbyManager.getGame(packet->lobbyId);
    
    if (game) {
        std::cout << "[LOBBY] LobbyId=" << packet->lobbyId << " found, attempting to add player on socket " << clientSocket << std::endl;
        if (!game->addPlayer(clientSocket)) {
            std::cout << "[LOBBY] Failed to add player on socket " << clientSocket << " to lobbyId=" << packet->lobbyId << std::endl;
        } else {
            std::cout << "[LOBBY] Successfully added player on socket " << clientSocket << " to lobbyId=" << packet->lobbyId << std::endl;
        }
    } else {
        std::cout << "[LOBBY] LobbyId=" << packet->lobbyId << " NOT found for socket " << clientSocket << std::endl;
        PacketLobbyJoined response;
        response.lobbyId = packet->lobbyId;
        response.success = false;
        response.playerId = -1;
        response.maxPlayers = 0;
        response.reason = 3; // not found
        sendMessage(clientSocket, MessageType::S2C_LOBBY_JOINED, &response, sizeof(response));
    }
}

void Server::onChatSend(int clientSocket, void* data, int size) {
    if (size < (int)sizeof(PacketChatSend)) return;
    
    PacketChatSend* packet = (PacketChatSend*)data;
    
    auto game = lobbyManager.getGameForPlayer(clientSocket);
    if (game) {
        game->onChatReceive(clientSocket, packet->message);
    }
}

void Server::sendLobbyList(int clientSocket) {
    auto games = lobbyManager.getGamesCopy();  // copie sûre pour itération
    
    PacketLobbyList packet;
    packet.count = 0;
    
    for (const auto& game : games) {
        if (packet.count >= 10) break;
        if (game->isStarted()) continue;
        // les lobbies custom (créés depuis l'onglet Lobby) ne s'affichent pas dans le browser :
        // ils sont privés et ne sont accessibles que par code de partage
        if (game->isCustom()) continue;

        packet.lobbies[packet.count].id = game->getId();
        packet.lobbies[packet.count].playerCount = game->getPlayerCount();
        packet.lobbies[packet.count].maxPlayers = game->getMaxPlayers();
        packet.count++;
    }
    
    sendMessage(clientSocket, MessageType::S2C_LOBBY_LIST, &packet, sizeof(packet));
}

void Server::onVRPosition(int clientSocket, void* data, int size) {
    if (size < (int)sizeof(PacketVRPosition)) return;
    
    PacketVRPosition* packet = (PacketVRPosition*)data;
    
    auto game = lobbyManager.getGameForPlayer(clientSocket);
    if (game) {
        game->onVRPositionReceive(clientSocket, packet);
    }
}

void Server::onCampInteract(int clientSocket, void* data, int size) {
    if (size < (int)sizeof(PacketCampInteract)) return;

    PacketCampInteract* packet = (PacketCampInteract*)data;

    auto game = lobbyManager.getGameForPlayer(clientSocket);
    if (game) {
        game->onCampInteract(clientSocket, packet);
    }
}

void Server::onCampSendTroops(int clientSocket, void* data, int size) {
    if (size < (int)sizeof(PacketCampSendTroops)) return;

    PacketCampSendTroops* packet = (PacketCampSendTroops*)data;

    auto game = lobbyManager.getGameForPlayer(clientSocket);
    if (game) {
        game->onCampSendTroops(clientSocket, packet);
    }
}

static bool isUserAlreadyInGame(LobbyManager& lm, Auth& auth, int clientSocket) {
    auto games = lm.getGamesCopy();
    for (const auto& game : games) {
        if (game && game->tryHasPlayer(clientSocket)) return true;
    }

    int userId = auth.getUserId(clientSocket);
    if (userId <= 0) return false;

    int existingSocket = auth.getSocketForUser(userId);
    if (existingSocket > 0 && existingSocket != clientSocket) {
        for (const auto& game : games) {
            if (game && game->tryHasPlayer(existingSocket)) return true;
        }
    }

    return false;
}

static void sendLobbyJoinRefusal(Server* server, int clientSocket, int reason) {
    PacketLobbyJoined response;
    response.lobbyId = -1;
    response.success = false;
    response.playerId = -1;
    response.maxPlayers = 0;
    response.reason = reason;
    server->sendMessage(clientSocket, MessageType::S2C_LOBBY_JOINED, &response, sizeof(response));
}

void Server::onLobbyCreate(int clientSocket, void* data, int size) {
    constexpr int baseLobbyCreateSize = 7 * static_cast<int>(sizeof(int));
    constexpr int biomeCountOffset = baseLobbyCreateSize;
    constexpr int biomePercentsOffset = baseLobbyCreateSize + static_cast<int>(sizeof(int));
    constexpr int fullBiomePacketSize = (8 + CUSTOM_BIOME_MAX_COUNT) * static_cast<int>(sizeof(int));

    if (data == nullptr || size < baseLobbyCreateSize) {
        std::cerr << "[LOBBY] ERROR: Create packet data is null or size too small on socket " << clientSocket << std::endl;
        return;
    }

    if (isUserAlreadyInGame(lobbyManager, auth, clientSocket)) {
        std::cerr << "[LOBBY] REFUSED create from socket " << clientSocket << " (userId=" << auth.getUserId(clientSocket) << "): already in a game" << std::endl;
        sendLobbyJoinRefusal(this, clientSocket, 3);
        return;
    }

    PacketLobbyCreate* packet = (PacketLobbyCreate*)data;

    const int maxPlayers = std::max(1, std::min(packet->maxPlayers, 10));
    const int aiCount = std::max(0, std::min(packet->aiCount, maxPlayers - 1));
    const int aiDifficulty = std::max(0, std::min(packet->aiDifficulty, 2));
    const bool isCustom = packet->isCustom != 0;

    std::vector<int> biomePercents;
    if (isCustom && size >= biomeCountOffset + static_cast<int>(sizeof(int))) {
        const int availableBiomeValues = std::max(0, (size - biomePercentsOffset) / static_cast<int>(sizeof(int)));
        const int biomeCount = std::max(0, std::min({ packet->biomeCount, CUSTOM_BIOME_MAX_COUNT, availableBiomeValues }));
        biomePercents.reserve(biomeCount);
        for (int i = 0; i < biomeCount; ++i) {
            biomePercents.push_back(packet->biomePercents[i]);
        }
    }

    int matchType = 0;
    // Match type est optionnel pour garder les anciens clients compatibles :
    // sans biomes il remplace biomeCount, avec biomes il est ajoute apres le bloc complet.
    if (size >= fullBiomePacketSize + static_cast<int>(sizeof(int))) {
        std::memcpy(&matchType, static_cast<char*>(data) + fullBiomePacketSize, sizeof(matchType));
    } else if (biomePercents.empty() && size >= biomeCountOffset + static_cast<int>(sizeof(int))) {
        matchType = packet->biomeCount;
    }

    const bool isRanked = matchType == 1;
    const int islandCount = (!biomePercents.empty())
        ? std::max(0, std::min(packet->islandCount, CUSTOM_ISLAND_MAX_COUNT))
        : CUSTOM_ISLAND_COUNT_DISABLED;
    
    std::cout << "[LOBBY] Client socket " << clientSocket << " requesting lobby creation: maxPlayers=" << maxPlayers 
              << ", aiCount=" << aiCount << ", isCustom=" << isCustom << ", seed=" << packet->seed 
              << ", radius=" << packet->radius << ", islandCount=" << islandCount
              << ", isRanked=" << isRanked << std::endl;

    // crée le lobby dynamique
    int lobbyId = -1;
    try {
        lobbyId = lobbyManager.createDynamicGame(
            packet->seed,
            packet->radius,
            islandCount,
            maxPlayers,
            isCustom,
            aiCount,
            aiDifficulty,
            biomePercents,
            isRanked
        );
    } catch (const std::exception& e) {
        std::cerr << "[LOBBY] Failed to create lobby on socket " << clientSocket << ": " << e.what() << std::endl;
    } catch (...) {
        std::cerr << "[LOBBY] Failed to create lobby on socket " << clientSocket << ": unknown error" << std::endl;
    }

    if (lobbyId < 0) {
        std::cout << "[LOBBY] Lobby creation FAILED for socket " << clientSocket << std::endl;
        PacketLobbyJoined response;
        response.lobbyId = -1;
        response.success = false;
        response.playerId = -1;
        response.maxPlayers = 0;
        response.reason = 3; // not found/unavailable
        sendMessage(clientSocket, MessageType::S2C_LOBBY_JOINED, &response, sizeof(response));
        return;
    }
    
    std::cout << "[LOBBY] Lobby creation SUCCESS: lobbyId=" << lobbyId << " for socket " << clientSocket << std::endl;

    // fait rejoindre le créateur automatiquement
    auto game = lobbyManager.getGame(lobbyId);
    if (game) {
        std::cout << "[LOBBY] Attempting to auto-add creator socket " << clientSocket << " to lobbyId=" << lobbyId << std::endl;
        if (game->addPlayer(clientSocket)) {
            std::cout << "[LOBBY] Creator socket " << clientSocket << " auto-added to lobbyId=" << lobbyId << " successfully" << std::endl;
            // envoye le code au créateur
            std::string code = lobbyManager.getCodeForGame(lobbyId);
            if (!code.empty()) {
                std::cout << "[LOBBY] Sending code \"" << code << "\" to creator socket " << clientSocket << " for lobbyId=" << lobbyId << std::endl;
                PacketLobbyCode codePacket;
                strncpy(codePacket.code, code.c_str(), 7);
                codePacket.code[7] = '\0';
                sendMessage(clientSocket, MessageType::S2C_LOBBY_CODE, &codePacket, sizeof(codePacket));
            }
        } else {
            std::cerr << "[LOBBY] Failed to auto-add creator socket " << clientSocket << " to lobbyId=" << lobbyId << std::endl;
        }
    }
}

void Server::onLobbyJoinCode(int clientSocket, void* data, int size) {
    if (data == nullptr || size < (int)sizeof(PacketLobbyJoinCode)) {
        std::cerr << "[LOBBY] ERROR: Lobby join code packet size mismatch on socket " << clientSocket << std::endl;
        return;
    }

    PacketLobbyJoinCode* packet = (PacketLobbyJoinCode*)data;
    std::string code(packet->code);
    int userId = auth.getUserId(clientSocket);
    std::cout << "[LOBBY] Client socket " << clientSocket << " (userId=" << userId << ") requesting to join lobby via code=\"" << code << "\"" << std::endl;

    if (userId == 0) {
        std::cerr << "[LOBBY] ERROR: socket " << clientSocket << " not authenticated, refusing join" << std::endl;
        sendLobbyJoinRefusal(this, clientSocket, 3);
        return;
    }

    if (isUserAlreadyInGame(lobbyManager, auth, clientSocket)) {
        std::cerr << "[LOBBY] REFUSED join from socket " << clientSocket << " (userId=" << userId << "): already in a game" << std::endl;
        sendLobbyJoinRefusal(this, clientSocket, 3);
        return;
    }

    auto game = lobbyManager.getGameByCode(code);
    if (game) {
        if (game->addPlayer(clientSocket)) {
            PacketLobbyCode codePacket;
            strncpy(codePacket.code, code.c_str(), 7);
            codePacket.code[7] = '\0';
            sendMessage(clientSocket, MessageType::S2C_LOBBY_CODE, &codePacket, sizeof(codePacket));
        } else {
            // addPlayer sends its own failure packet
        }
    } else {
        std::cout << "[LOBBY] Lobby code \"" << code << "\" NOT found for socket " << clientSocket << std::endl;
        PacketLobbyJoined response;
        response.lobbyId = -1;
        response.success = false;
        response.playerId = -1;
        response.maxPlayers = 0;
        response.reason = 3; // not found
        sendMessage(clientSocket, MessageType::S2C_LOBBY_JOINED, &response, sizeof(response));
    }
}

void Server::onLobbyStart(int clientSocket, void* data, int size) {
    auto game = lobbyManager.getGameForPlayer(clientSocket);
    if (!game) return;
    
    // Seul le créateur ou le premier joueur peut lancer la partie
    int pid = game->getPlayerId(clientSocket);
    std::cout << "[LOBBY] Player " << pid << " requested start for game #" << game->getId() << std::endl;
    
    // On autorise si c'est le joueur 1 (créateur standard) 
    // ou si c'est un lobby de matchmaking (isCustom=true) et qu'il est le premier
    if (pid == 1 || (game->isCustom() && pid > 0)) {
        std::cout << "[LOBBY] Starting game #" << game->getId() << " now!" << std::endl;
        game->startGame();
    }
}

void Server::onLobbyLeave(int clientSocket, void* data, int size) {
    auto game = lobbyManager.getGameForPlayer(clientSocket);
    if (game) {
        int gameId = game->getId();
        std::cout << "[LOBBY] socket=" << clientSocket << " leaving lobby=" << gameId << std::endl;
        game->removePlayer(clientSocket);
        game.reset();
        lobbyManager.deleteDynamicGameIfEmpty(gameId);
    }
    
    // On envoie une liste de lobbies vide pour que le client revienne au browser
    sendLobbyList(clientSocket);
}

void Server::onLobbyCheck(int clientSocket, void* data, int size) {
    if (size < sizeof(PacketLobbyCheck)) return;
    
    PacketLobbyCheck* packet = (PacketLobbyCheck*)data;
    auto game = lobbyManager.getGame(packet->lobbyId);
    
    PacketLobbyStatus response;
    response.lobbyId = packet->lobbyId;
    response.exists = (game != nullptr);
    response.started = game ? game->isStarted() : false;
    
    sendMessage(clientSocket, MessageType::S2C_LOBBY_STATUS, &response, sizeof(response));
}

void Server::onShipOrderHandler(int clientSocket, void* data, int size) {
    if (size < (int)sizeof(PacketShipOrder)) return;
    PacketShipOrder* packet = (PacketShipOrder*)data;
    auto game = lobbyManager.getGameForPlayer(clientSocket);
    if (game) {
        game->onShipOrder(clientSocket, packet);
    }
}

void Server::onGameLoaded(int clientSocket, void* /*data*/, int /*size*/) {
    auto game = lobbyManager.getGameForPlayer(clientSocket);
    if (game) {
        game->onClientLoaded(clientSocket);
    }
}

void Server::onTroopMoveToHandler(int clientSocket, void* data, int size) {
    if (size < (int)sizeof(PacketTroopMoveTo)) return;
    PacketTroopMoveTo* packet = (PacketTroopMoveTo*)data;
    auto game = lobbyManager.getGameForPlayer(clientSocket);
    if (game) {
        game->onTroopMoveTo(clientSocket, packet);
    }
}

void Server::sendMessage(int clientSocket, MessageType type, const void* data, int size) {
    Message::send(clientSocket, type, data, size);
}

void Server::transferPlayerSession(int oldSocket, int newSocket) {
    auto game = lobbyManager.getGameForPlayer(oldSocket);
    if (game) {
        std::cout << "[NET] Transferring player session in game #" << game->getId() 
                  << " from socket " << oldSocket << " to socket " << newSocket << std::endl;
        game->rebindPlayerSocket(oldSocket, newSocket);
        
        // s'assurer que le handshake websocket est marqué valide pour la nouvelle socket
        wsHandshake[newSocket] = true;
    } else {
        std::cout << "[NET] No active game found for old socket " << oldSocket << ", transfer skipped." << std::endl;
    }
}

void Server::reportMatchResult(int durationSeconds, const std::string& type, const std::vector<std::pair<int, std::string>>& matchPlayers) {
    std::thread([durationSeconds, type, matchPlayers]() {
        CURL* curl = curl_easy_init();
        if (!curl) return;

        const char* envUrl = std::getenv("AUTH_SERVER_URL");
        const char* envSecret = std::getenv("INTERNAL_API_SECRET");
        if (!envUrl) {
            curl_easy_cleanup(curl);
            return;
        }

        std::string url = std::string(envUrl) + "/match/report";

        std::string json = "{";
        json += "\"type\":\"" + type + "\",";
        json += "\"durationSeconds\":" + std::to_string(durationSeconds) + ",";
        json += "\"players\":[";
        for (size_t i = 0; i < matchPlayers.size(); ++i) {
            json += "{\"userId\":" + std::to_string(matchPlayers[i].first) + ",";
            json += "\"result\":\"" + matchPlayers[i].second + "\"}";
            if (i < matchPlayers.size() - 1) json += ",";
        }
        json += "]}";

        struct curl_slist* headers = NULL;
        headers = curl_slist_append(headers, "Content-Type: application/json");
        if (envSecret) {
            std::string authHeader = "X-Internal-Secret: " + std::string(envSecret);
            headers = curl_slist_append(headers, authHeader.c_str());
        }

        curl_easy_setopt(curl, CURLOPT_URL, url.c_str());
        curl_easy_setopt(curl, CURLOPT_HTTPHEADER, headers);
        curl_easy_setopt(curl, CURLOPT_POSTFIELDS, json.c_str());
        curl_easy_setopt(curl, CURLOPT_TIMEOUT, 5L);

        curl_easy_perform(curl);
        curl_slist_free_all(headers);
        curl_easy_cleanup(curl);
    }).detach();
}

void Server::onUseSkill(int clientSocket, void* data, int size) {
    if (size < (int)sizeof(PacketUseSkill)) return;
    
    PacketUseSkill* packet = (PacketUseSkill*)data;
    auto game = lobbyManager.getGameForPlayer(clientSocket);
    if (game) {
        game->onUseSkill(clientSocket, packet);
    }
}
