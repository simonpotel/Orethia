#include "Net.h"
#include <thread>
#include <iostream>
#include <algorithm>

#ifdef _WIN32
    #pragma comment(lib, "ws2_32.lib")
    #define close(s) closesocket(s)
    #define socklen_t int
#else
    #include <unistd.h>
#endif

Net::Net(int port) : port(port), running(false) {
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
}

Net::~Net() {
    stop();
    close(serverSocket);
#ifdef _WIN32
    // nettoyage de winsock sur windows
    WSACleanup();
#endif
}

void Net::start() {
    running = true;
    // lance un thread pour accepter les connexions
    std::thread acceptThread(&Net::acceptConnections, this);
    acceptThread.detach();
}

void Net::stop() {
    running = false;
}

void Net::acceptConnections() {
    while (running) {
        sockaddr_in clientAddress;
        socklen_t clientLen = sizeof(clientAddress);
        // attend une nouvelle connexion
        int clientSocket = accept(serverSocket, (sockaddr*)&clientAddress, &clientLen);
        
        if (clientSocket < 0) {
            continue;
        }
        
        std::cout << "New client connected: " << clientSocket << std::endl;
        clients.push_back(clientSocket);
        
        // lance un thread pour gérer ce client
        std::thread clientThread(&Net::handleClient, this, clientSocket);
        clientThread.detach();
    }
}

void Net::handleClient(int clientSocket) {
    while (running) {
        PacketHeader header;
        void* data = nullptr;

        // reçoit un packet du client
        if (!Packet::receivePacket(clientSocket, header, data)) {
            break;
        }

        // récupère les callbacks pour ce type de packet
        auto* callbacks = callbackManager.getCallbacks(header.type);
        if (callbacks) {
            // exécute tous les callbacks enregistrés
            for (auto& callback : *callbacks) {
                callback(clientSocket, data, header.size);
            }
        } else {
            std::cout << "No callback for packet type: " << static_cast<int>(header.type) << std::endl;
        }

        // libère la mémoire des données du packet
        if (data) {
            delete[] (char*)data;
        }
    }

    // client déconnecté
    removeClient(clientSocket);
    close(clientSocket);
    std::cout << "Client disconnected: " << clientSocket << std::endl;
}

void Net::removeClient(int clientSocket) {
    // retire le client de la liste
    clients.erase(
        std::remove(clients.begin(), clients.end(), clientSocket),
        clients.end()
    );
}
