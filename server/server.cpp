#include <iostream>
#include "Net.h"
#include "Packets.h"
#include <thread>
#include <chrono>

// handler appelé quand on reçoit un packet ping
void onPing(int clientSocket, void* data, int size) {
    std::cout << "Received PING from client " << clientSocket << std::endl;
    // on répond avec un packet pong
    Packet::sendPacket(clientSocket, PacketType::PONG, nullptr, 0);
    std::cout << "Sent PONG to client " << clientSocket << std::endl;
}

int main() {
    std::cout << "Starting server on port 8080..." << std::endl;
    
    // création du serveur sur le port 8080
    Net server(8080);
    
    // enregistrement du callback pour les packets
    server.callbackManager.registerCallback(PacketType::PING, onPing);
    
    // démarrage du serveur (écoute des connexions)
    server.start();
    
    std::cout << "Server running. Press Ctrl+C to stop." << std::endl;
    
    // boucle infinie pour garder le serveur actif
    while (true) {
        std::this_thread::sleep_for(std::chrono::seconds(1));
    }
    
    return 0;
}
