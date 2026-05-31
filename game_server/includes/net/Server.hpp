#ifndef SERVER_H
#define SERVER_H

#include "Message.hpp"
#include "MessageHandler.hpp"
#include "WebSocket.hpp"
#include "../multiplayer/LobbyManager.hpp"
#include <vector>
#include <memory>
#include <map>
#include "Auth.hpp"

#ifdef _WIN32
    #include <winsock2.h>
    #include <ws2tcpip.h>
#else
    #include <sys/socket.h>
    #include <netinet/in.h>
    #include <unistd.h>
#endif

// serveur websocket pour la communication réseau
class Server {
private:
    int port;                          // port d'écoute
    int serverSocket;                  // socket principal
    bool running;                      // état du serveur
    std::vector<int> clients;          // clients connectés
    std::map<int, bool> wsHandshake;   // état du handshake websocket par client
    Auth auth;                         // composant d'authentification
    LobbyManager lobbyManager;         // gestionnaire de lobbies

    // accepte les nouvelles connexions (thread séparé)
    void acceptConnections();
    // gère la communication avec un client (thread séparé)
    void handleClient(int clientSocket);
    // retire un client de la liste
    void removeClient(int clientSocket);
    
    // handlers internes
    void onJoinLobby(int clientSocket, void* data, int size);
    void onChatSend(int clientSocket, void* data, int size);
    void onVRPosition(int clientSocket, void* data, int size);
    void onCampInteract(int clientSocket, void* data, int size);
    void onCampSendTroops(int clientSocket, void* data, int size);
    void onLobbyCreate(int clientSocket, void* data, int size);
    void onLobbyJoinCode(int clientSocket, void* data, int size);
    void onLobbyStart(int clientSocket, void* data, int size);
    void onLobbyLeave(int clientSocket, void* data, int size);
    void onLobbyCheck(int clientSocket, void* data, int size);
    void onShipOrderHandler(int clientSocket, void* data, int size);
    void onTroopMoveToHandler(int clientSocket, void* data, int size);
    void onGameLoaded(int clientSocket, void* data, int size);
    void onUseSkill(int clientSocket, void* data, int size);
    void sendLobbyList(int clientSocket);

public:
    // gestionnaire de messages accessible publiquement
    MessageDispatcher dispatcher;

    Server(int port);
    ~Server();

    void start();
    void stop();

    // méthodes pour l'envoi vers les clients (utilisées par Auth)
    void sendMessage(int clientSocket, MessageType type, const void* data, int size);
    Auth* getAuth() { return &auth; }
    void transferPlayerSession(int oldSocket, int newSocket);
    void reportMatchResult(int durationSeconds, const std::string& type, const std::vector<std::pair<int, std::string>>& players);
};

#endif
