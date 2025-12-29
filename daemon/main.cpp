#include "net/Client.hpp"
#include <net/Message.hpp>
#include <iostream>
#include <thread>
#include <chrono>

int main() {
    std::cout << "Starting Daemon..." << std::endl;
    
    // crée le client (host/port par défaut via Config)
    net::Client client;
    
    // handler global pour tous les messages
    client.onAny([](MessageType type, const void* data, int size) {
        std::cout << "Recv Type:" << static_cast<int>(type) << " (" << size << " bytes)" << std::endl;
    });
    
    if (!client.start()) {
        std::cout << "Failed to start" << std::endl;
        return 1;
    }
    
    // wait pour laisser le temps de recevoir la liste des lobbies
    std::this_thread::sleep_for(std::chrono::milliseconds(100));
    
    // rejoint le lobby 0
    PacketJoinLobby join;
    join.lobbyId = 0;
    client.send(MessageType::JOIN_LOBBY, &join, sizeof(join));
    std::cout << "Sent JoinLobby (lobbyId=0)" << std::endl;
    
    // input user pour leave
    std::cout << "Press enter to quit..." << std::endl;
    std::cin.get();
    
    client.stop();
    return 0;
}
