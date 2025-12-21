#ifndef NET_H
#define NET_H

#include "Packets.h"
#include "PacketCallback.h"
#include <vector>
#include <memory>

#ifdef _WIN32
    #include <winsock2.h>
    #include <ws2tcpip.h>
#else
    #include <sys/socket.h>
    #include <netinet/in.h>
    #include <unistd.h>
#endif

// classe principale du serveur réseau
class Net {
private:
    int port;           // port d'écoute du serveur
    int serverSocket;   // socket principal du serveur
    bool running;       // indique si le serveur est actif
    std::vector<int> clients; // liste des sockets clients connectés

    // accepte les nouvelles connexions (thread séparé)
    void acceptConnections();
    // gère la communication avec un client (thread séparé)
    void handleClient(int clientSocket);
    // retire un client de la liste
    void removeClient(int clientSocket);

public:
    // gestionnaire de callbacks accessible publiquement
    CallbackManager callbackManager;

    Net(int port);  // constructeur
    ~Net();         // destructeur

    void start();   // démarre le serveur
    void stop();    // arrête le serveur
};

#endif
