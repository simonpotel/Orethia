#ifndef MESSAGE_H
#define MESSAGE_H

#include <cstring>
#include <cstddef>

// types de messages supportés par le serveur
enum class MessageType {
    PING = 0x1, // demande de ping
    PONG = 0x2  // réponse pong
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
