#include "stress/Stresser.hpp"
#include "net/Config.hpp"
#include <iostream>
#include <thread>
#include <iomanip>

namespace stress {

Stresser::Stresser(int count)
    : clientCount(count) {
}

Stresser::~Stresser() {
    running = false;
}

void Stresser::run() {
    running = true;
    std::cout << "Initializing " << clientCount << " clients aiming at " 
              << net::Config::SERVER_HOST << ":" << net::Config::SERVER_PORT 
              << " lobby " << TARGET_LOBBY_ID << std::endl;

    // pré-allocation
    clients.reserve(clientCount);
    stats.reserve(clientCount);

    // création des clients
    for (int i = 0; i < clientCount; ++i) {
        auto stat = std::make_shared<ClientStats>();
        stat->id = i;
        stat->lastMessageTime = std::chrono::steady_clock::now(); // init pour éviter timeout immédiat
        stats.push_back(stat);

        auto client = std::make_unique<net::Client>();

        // setup des callbacks
        client->onAny([stat](MessageType type, const void* data, int size) {
            std::lock_guard<std::mutex> lock(stat->timeMutex);
            stat->lastMessageTime = std::chrono::steady_clock::now();
            stat->messageCount++;
            
            if (type == MessageType::S2C_LOBBY_JOINED) {
                // on considère qu'on a rejoint si on reçoit le ack
                stat->joinedLobby = true;
            }
        });

        clients.push_back(std::move(client));
    }

    // thread de monitoring
    std::thread monitorThread(&Stresser::monitorLoop, this);

    // lancement progressif des clients (ex: 50 par seconde)
    int clientsStarted = 0;
    for (int i = 0; i < clientCount; ++i) {
        if (!running) break;

        if (clients[i]->start()) {
            stats[i]->connected = true;
            
            // on attend un peu pour laisser le handshake se faire avant d'envoyer JOIN
            // dans un vrai cas on attendrait le callback onConnect mais ici c'est synchrone/blocking le start()
            
            // envoie join lobby
            PacketJoinLobby joinPacket;
            joinPacket.lobbyId = TARGET_LOBBY_ID;
            clients[i]->send(MessageType::JOIN_LOBBY, &joinPacket, sizeof(joinPacket));
        } else {
            std::cerr << "Failed to start client " << i << std::endl;
        }

        clientsStarted++;
        
        // petite pause tous les 50 clients pour ne pas tuer l'OS lors de la création de threads
        if (clientsStarted % 50 == 0) {
            std::this_thread::sleep_for(std::chrono::milliseconds(1));
        }
    }

    std::cout << "All clients started." << std::endl;

    if (monitorThread.joinable()) {
        monitorThread.join();
    }
}

void Stresser::monitorLoop() {
    while (running) {
        std::this_thread::sleep_for(std::chrono::seconds(1));
        
        int connectedCount = 0;
        int joinedCount = 0;
        int activeCount = 0; // clients qui ont reçu un message il y a < 2s
        int totalMessages = 0;
        
        auto now = std::chrono::steady_clock::now();
        
        for (const auto& stat : stats) {
            if (stat->connected) connectedCount++;
            if (stat->joinedLobby) joinedCount++;
            
            totalMessages += stat->messageCount;
            
            std::lock_guard<std::mutex> lock(stat->timeMutex);
            auto duration = std::chrono::duration_cast<std::chrono::milliseconds>(now - stat->lastMessageTime).count();
            if (duration < 2000) {
                activeCount++;
            }

            PacketChatSend packet;
            std::string msg = "PNL " + std::to_string(stat->id);
            strncpy(packet.message, msg.c_str(), sizeof(packet.message) - 1);
            packet.message[sizeof(packet.message) - 1] = '\0';
            clients[stat->id]->send(MessageType::C2S_CHAT_SEND, &packet, sizeof(packet));
        }
        
        // affichage propre (écraser la ligne précédente avec \r)
        std::cout << "\r[STRESS] "
                  << "Clients: " << connectedCount << "/" << clientCount << " | "
                  << "In Lobby: " << joinedCount << " | "
                  << "Active (<2s): " << activeCount << " | "
                  << "Total Msgs: " << totalMessages
                  << "   " << std::flush; // espaces pour effacer la fin de ligne
    }
    std::cout << std::endl;
}

} // namespace stress
