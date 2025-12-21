#ifndef PACKETS_H
#define PACKETS_H

#include <cstring>
#include <cstddef>

// types de packets supportés par le serveur
enum class PacketType {
    PING = 0x1, // demande de ping
    PONG = 0x2  // réponse pong
};

// header envoyé avec chaque packet
struct PacketHeader {
    PacketType type; // type du packet
    int size;        // taille des données
};

// classe utilitaire pour envoyer/recevoir des packets
class Packet {
public:
    // envoie un packet sur un socket
    static bool sendPacket(int socket, PacketType type, const void* data, int size);
    // reçoit un packet depuis un socket
    static bool receivePacket(int socket, PacketHeader& header, void*& data);
};

#endif
