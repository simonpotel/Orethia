#ifndef MESSAGE_H
#define MESSAGE_H

#include <cstring>
#include <cstddef>

// types de messages supportés par le serveur
enum class MessageType {
    PING = 0x1, // demande de ping
    PONG = 0x2,  // réponse pong
    JOIN_LOBBY = 0x3, // rejoindre un lobby
    S2C_LOBBY_JOINED = 0x4, // confirmation join
    S2C_LOBBY_LIST = 0x5 // liste des lobbies
};

struct LobbyInfo {
    int id;             // identifiant du lobby
    int playerCount;    // nombre de joueurs actuels
    int maxPlayers;     // nombre maximum de joueurs
};

struct PacketLobbyList {
    int count;                  // nombre de lobbies
    LobbyInfo lobbies[10];      // liste des lobbies (max 10)
};

struct PacketJoinLobby {
    int lobbyId; // identifiant du lobby à rejoindre
};

struct PacketLobbyJoined {
    int lobbyId;    // identifiant du lobby rejoint
    bool success;   // succès de l'opération
};

// header envoyé avec chaque message
struct MessageHeader {
    MessageType type; // type du message
    int size;         // taille des données
};

// classe utilitaire pour envoyer/recevoir des messages
class Message {
public:
    // envoie un message sur un socket
    static bool send(int socket, MessageType type, const void* data, int size);
    // reçoit un message depuis un socket
    static bool receive(int socket, MessageHeader& header, void*& data);
};

#endif
