#ifndef SERVER_H
#define SERVER_H

#include "Message.hpp"
#include "MessageHandler.hpp"
#include "WebSocket.hpp"
#include <vector>
#include <memory>
#include <map>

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

    // accepte les nouvelles connexions (thread séparé)
    void acceptConnections();
    // gère la communication avec un client (thread séparé)
    void handleClient(int clientSocket);
    // retire un client de la liste
    void removeClient(int clientSocket);
    // envoie un message à un client
    void sendMessage(int clientSocket, MessageType type, const void* data, int size);

public:
    // gestionnaire de messages accessible publiquement
    MessageDispatcher dispatcher;

    Server(int port);
    ~Server();

    void start();
    void stop();
};

#endif
