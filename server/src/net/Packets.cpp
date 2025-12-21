#include "Packets.h"
#include <iostream>

#ifdef _WIN32
    #include <winsock2.h>
    #define close(s) closesocket(s)
#else
    #include <sys/socket.h>
    #include <unistd.h>
#endif

bool Packet::sendPacket(int socket, PacketType type, const void* data, int size) {
    PacketHeader header;
    header.type = type;
    header.size = size;
    
    // envoie le header du packet
    if (send(socket, (const char*)&header, sizeof(PacketHeader), 0) != sizeof(PacketHeader)) {
        return false;
    }
    
    // envoie les données si présentes
    if (size > 0 && data) {
        if (send(socket, (const char*)data, size, 0) != size) {
            return false;
        }
    }
    
    return true;
}

bool Packet::receivePacket(int socket, PacketHeader& header, void*& data) {
    // reçoit le header du packet
    int received = recv(socket, (char*)&header, sizeof(PacketHeader), 0);
    
    if (received != sizeof(PacketHeader)) {
        return false;
    }
    
    // reçoit les données si le packet en contient
    if (header.size > 0) {
        data = new char[header.size];
        received = recv(socket, (char*)data, header.size, 0);
        
        if (received != header.size) {
            delete[] (char*)data;
            data = nullptr;
            return false;
        }
    } else {
        data = nullptr;
    }
    
    return true;
}
