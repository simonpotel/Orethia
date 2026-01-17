#include "net/Server.hpp"
#include "game/Game.hpp"
#include <thread>
#include <iostream>
#include <algorithm>
#include <cstring>

#ifdef _WIN32
    #pragma comment(lib, "ws2_32.lib")
    #define close(s) closesocket(s)
    #define socklen_t int
#else
    #include <unistd.h>
#endif

Server::Server(int port) : port(port), running(false) {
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
    dispatcher.registerHandler(MessageType::JOIN_LOBBY, std::bind(&Server::onJoinLobby, this, std::placeholders::_1, std::placeholders::_2, std::placeholders::_3));
    dispatcher.registerHandler(MessageType::C2S_CHAT_SEND, std::bind(&Server::onChatSend, this, std::placeholders::_1, std::placeholders::_2, std::placeholders::_3));
    dispatcher.registerHandler(MessageType::C2S_VR_POSITION, std::bind(&Server::onVRPosition, this, std::placeholders::_1, std::placeholders::_2, std::placeholders::_3));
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
        
        std::cout << "Client connected [socket: " << clientSocket << "]" << std::endl;
        clients.push_back(clientSocket);
        wsHandshake[clientSocket] = false;
        
        // lance un thread pour gérer ce client
        std::thread clientThread(&Server::handleClient, this, clientSocket);
        clientThread.detach();
    }
}

void Server::handleClient(int clientSocket) {
    char buffer[4096];
    
    while (running) {
        // reçoit des données
        int received = recv(clientSocket, buffer, sizeof(buffer), 0);
        
        if (received <= 0) {
            std::cout << "[WS] recv returned " << received << " for socket " << clientSocket << std::endl;
            break;
        }
        
        // si le handshake websocket n'est pas fait
        if (!wsHandshake[clientSocket]) {
            std::string request(buffer, received);
            std::cout << "[WS] Received handshake request (" << received << " bytes) from socket " << clientSocket << std::endl;
            std::cout << "[WS] Full request:\n" << request << std::endl;
            std::cout << "[WS] --- End of request ---" << std::endl;
            
            std::string key = WebSocket::extractWebSocketKey(request);
            std::cout << "[WS] Extracted WebSocket key: '" << key << "'" << std::endl;
            
            if (!key.empty()) {
                // envoie la réponse de handshake
                std::string response = WebSocket::createHandshakeResponse(key);
                std::cout << "[WS] Sending handshake response (" << response.length() << " bytes):" << std::endl;
                std::cout << response << std::endl;
                
                ssize_t sent = ::send(clientSocket, response.c_str(), response.length(), 0);
                std::cout << "[WS] send() returned: " << sent << std::endl;
                
                if (sent == (ssize_t)response.length()) {
                    wsHandshake[clientSocket] = true;
                    std::cout << "[WS] WebSocket handshake completed [socket: " << clientSocket << "]" << std::endl;
                    
                    // envoie la liste des lobbies au client
                    sendLobbyList(clientSocket);
                    std::cout << "[WS] Lobby list sent to socket " << clientSocket << std::endl;
                } else {
                    std::cerr << "[WS] ERROR: Failed to send full handshake response!" << std::endl;
                }
            } else {
                std::cout << "[WS] No WebSocket key found in request - not a WebSocket upgrade request?" << std::endl;
            }
            continue;
        }
        
        // décode le frame websocket
        std::vector<uint8_t> frame(buffer, buffer + received);
        std::vector<uint8_t> payload;
        
        if (!WebSocket::decodeFrame(frame, payload)) {
            std::cout << "[WS] Failed to decode frame from socket " << clientSocket << std::endl;
            continue;
        }
        
        // traite le payload comme un message
        if (payload.size() < 8) {
            std::cout << "[WS] Payload too small: " << payload.size() << " bytes" << std::endl;
            continue;
        }
        
        // décode le header
        MessageHeader header;
        memcpy(&header, payload.data(), sizeof(MessageHeader));
        
        std::cout << "[WS] Message type: " << static_cast<int>(header.type) << " size: " << header.size << std::endl;
        
        // extrait les données
        void* data = nullptr;
        if (header.size > 0 && payload.size() >= 8 + header.size) {
            data = new char[header.size];
            memcpy(data, payload.data() + 8, header.size);
        }
        
        // récupère les handlers pour ce type de message
        auto* handlers = dispatcher.getHandlers(header.type);
        if (handlers) {
            // exécute tous les handlers enregistrés
            for (auto& handler : *handlers) {
                handler(clientSocket, data, header.size);
            }
            
            // envoie la réponse automatique si nécessaire
            if (header.type == MessageType::PING) {
                sendMessage(clientSocket, MessageType::PONG, nullptr, 0);
            }
        } else {
            std::cout << "[WS] No handler for message type: " << static_cast<int>(header.type) << std::endl;
        }
        
        // libère la mémoire des données du message
        if (data) {
            delete[] (char*)data;
        }
    }
    
    // client déconnecté
    removeClient(clientSocket);
    close(clientSocket);
    std::cout << "Client disconnected [socket: " << clientSocket << "]" << std::endl;
}

void Server::sendMessage(int clientSocket, MessageType type, const void* data, int size) {
    // crée le message
    std::vector<uint8_t> message(8 + size);
    
    // écrit le header
    MessageHeader header;
    header.type = type;
    header.size = size;
    memcpy(message.data(), &header, sizeof(MessageHeader));
    
    // copie les données si présentes
    if (size > 0 && data) {
        memcpy(message.data() + 8, data, size);
    }
    
    // encode en frame websocket
    std::vector<uint8_t> frame = WebSocket::encodeFrame(message);
    
    // envoie
    ::send(clientSocket, (char*)frame.data(), frame.size(), 0);
}

void Server::removeClient(int clientSocket) {
    auto game = lobbyManager.getGameForPlayer(clientSocket);
    if (game) {
        game->removePlayer(clientSocket);
        std::cout << "Player " << clientSocket << " removed from game " << game->getId() << " (disconnection)" << std::endl;
    }

    clients.erase(
        std::remove(clients.begin(), clients.end(), clientSocket),
        clients.end()
    );
    wsHandshake.erase(clientSocket);
}

void Server::onJoinLobby(int clientSocket, void* data, int size) {
    if (size < sizeof(PacketJoinLobby)) return;
    
    PacketJoinLobby* packet = (PacketJoinLobby*)data;
    auto game = lobbyManager.getGame(packet->lobbyId);
    
    if (game) {
        if (game->addPlayer(clientSocket)) {
            std::cout << "[JOIN] Player " << clientSocket << " joined game " << packet->lobbyId << std::endl;
        } else {
            std::cout << "[JOIN] failed to add player to game" << std::endl;
            PacketLobbyJoined response;
            response.lobbyId = packet->lobbyId;
            response.success = false;
            response.playerId = -1;
            sendMessage(clientSocket, MessageType::S2C_LOBBY_JOINED, &response, sizeof(response));
        }
    } else {
        std::cout << "[JOIN] Game not found!" << std::endl;
        PacketLobbyJoined response;
        response.lobbyId = packet->lobbyId;
        response.success = false;
        response.playerId = -1;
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
