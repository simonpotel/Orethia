#include <iostream>
#include "net/Server.hpp"
#include "net/Message.hpp"


int main() {    
    const int PORT = 3041;
    
    std::cout << "Starting WebSocket server on port " << PORT << "..." << std::endl;
    
    Server server(PORT);
    server.start();
    
    return 0;
}
