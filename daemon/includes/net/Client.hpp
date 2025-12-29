#ifndef NET_CLIENT_HPP
#define NET_CLIENT_HPP

#include "net/Connection.hpp"
#include <net/Message.hpp>
#include <net/MessageHandler.hpp>
#include <string>
#include <memory>
#include <functional>

namespace net {

// client websocket pour se connecter au server de jeu
// gère la connexion et le dispatch des packets reçus
class Client {
public:
    // handler simplifié (sans clientSocket car on est le client)
    using PacketHandler = std::function<void(const void*, int)>;
    // handler global appelé pour tous les packets
    using GlobalHandler = std::function<void(MessageType, const void*, int)>;

    Client(const std::string& host, int port);
    ~Client();

    // démarre la connexion au server
    bool start();
    // ferme la connexion proprement
    void stop();
    // vérifie si la connexion est active
    bool isRunning() const;
    
    // envoie un packet au server
    bool send(MessageType type, const void* data, int size);
    
    // enregistre un handler pour un type de packet spécifique
    void on(MessageType type, PacketHandler handler);
    // enregistre un handler appelé pour tous les packets
    void onAny(GlobalHandler handler);

private:
    std::unique_ptr<Connection> connection;
    std::unordered_map<MessageType, PacketHandler> handlers;
    GlobalHandler globalHandler;
    bool running;
    
    // traite un message reçu (decode header + dispatch)
    void processMessage(const std::vector<uint8_t>& data);
    // traite un batch de packets
    void processBatch(const void* data, int size);
};

} // namespace net

#endif
