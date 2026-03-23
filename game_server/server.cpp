#include <iostream>
#include "net/Server.hpp"
#include "net/Message.hpp"

void onPingReceived(int clientSocket, void* data, int size) {
    std::cout << "PING received [socket: " << clientSocket << "]" << std::endl;
    std::cout << "PONG sent [socket: " << clientSocket << "]" << std::endl;
}

int main() {    
    const int PORT = 3041;
    
    std::cout << "Starting WebSocket server on port " << PORT << "..." << std::endl;
    
    Server server(PORT);
    server.dispatcher.registerHandler(MessageType::PING, onPingReceived);
    server.start();
    
    return 0;
}
