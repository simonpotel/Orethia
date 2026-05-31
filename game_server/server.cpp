#include <iostream>
#include <csignal>
#include "net/Server.hpp"
#include "net/Message.hpp"


int main() {
    const int PORT = 3041;

    // Ignore SIGPIPE : écrire sur un socket dont le client s'est déconnecté
    // déclenche SIGPIPE qui, par défaut, tue le process. Les appels ::send
    // retournent déjà une erreur qu'on gère, donc on neutralise le signal.
    std::signal(SIGPIPE, SIG_IGN);

    std::cout << "Starting WebSocket server on port " << PORT << "..." << std::endl;
    
    Server server(PORT);
    server.start();
    
    return 0;
}
