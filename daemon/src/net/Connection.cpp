#include "net/Connection.hpp"
#include "net/Config.hpp"
#include <net/WebSocket.hpp>
#include <utils/CryptoUtils.hpp>
#include <iostream>
#include <sstream>
#include <cstring>
#include <random>

#ifdef _WIN32
    #include <winsock2.h>
    #include <ws2tcpip.h>
    #define close(s) closesocket(s)
#else
    #include <sys/socket.h>
    #include <netinet/in.h>
    #include <arpa/inet.h>
    #include <unistd.h>
    #include <netdb.h>
#endif

namespace net {

Connection::Connection()
    : socketFd(-1), connected(false), sslCtx(nullptr), ssl(nullptr) {
}

Connection::~Connection() {
    disconnect();
}

bool Connection::connect() {
    // résolution dns du nom d'hôte
    struct hostent* server = gethostbyname(Config::SERVER_HOST);
    if (!server) {
        std::cout << "Error: cannot resolve host " << Config::SERVER_HOST << std::endl;
        return false;
    }

    // création du socket tcp
    socketFd = ::socket(AF_INET, SOCK_STREAM, 0);
    if (socketFd < 0) {
        std::cout << "Error: cannot create socket" << std::endl;
        return false;
    }

    // configuration de l'adresse du server
    struct sockaddr_in serverAddr;
    std::memset(&serverAddr, 0, sizeof(serverAddr));
    serverAddr.sin_family = AF_INET;
    serverAddr.sin_port = htons(Config::SERVER_PORT);
    std::memcpy(&serverAddr.sin_addr.s_addr, server->h_addr, server->h_length);

    // connexion tcp
    if (::connect(socketFd, (struct sockaddr*)&serverAddr, sizeof(serverAddr)) < 0) {
        std::cout << "Error: cannot connect to " << Config::SERVER_HOST << ":" << Config::SERVER_PORT << std::endl;
        close(socketFd);
        socketFd = -1;
        return false;
    }

    // SSL handshake
    if (Config::SERVER_SECURE) {
        SSL_library_init();
        SSL_load_error_strings();
        OpenSSL_add_all_algorithms();
        
        const SSL_METHOD* method = TLS_client_method();
        sslCtx = SSL_CTX_new(method);
        if (!sslCtx) {
            std::cerr << "Unable to create SSL context" << std::endl;
            close(socketFd);
            socketFd = -1;
            return false;
        }

        ssl = SSL_new(sslCtx);
        SSL_set_fd(ssl, socketFd);
        
        // SNI is important for cloudflare/vhosts
        SSL_set_tlsext_host_name(ssl, Config::SERVER_HOST);

        if (SSL_connect(ssl) != 1) {
            std::cout << "Error: SSL connect failed" << std::endl;
            ERR_print_errors_fp(stderr);
            SSL_free(ssl); // free ssl object
            SSL_CTX_free(sslCtx);
            ssl = nullptr;
            sslCtx = nullptr;
            close(socketFd);
            socketFd = -1;
            return false;
        }
    }

    // handshake websocket (http upgrade)
    if (!performHandshake()) {
        std::cout << "Error: websocket handshake failed" << std::endl;
        close(socketFd);
        socketFd = -1;
        return false;
    }

    connected = true;
    
    // lance le thread de réception
    receiveThread = std::thread(&Connection::receiveLoop, this);
    
    // std::cout << "Connected to " << Config::SERVER_HOST << ":" << Config::SERVER_PORT << std::endl;
    return true;
}

void Connection::disconnect() {
    if (!connected) return;
    
    connected = false;
    
    // ferme le socket
    if (ssl) {
        SSL_shutdown(ssl);
        SSL_free(ssl);
        ssl = nullptr;
    }
    if (sslCtx) {
        SSL_CTX_free(sslCtx);
        sslCtx = nullptr;
    }

    if (socketFd >= 0) {
        close(socketFd);
        socketFd = -1;
    }
    
    // attend la fin du thread de réception
    if (receiveThread.joinable()) {
        receiveThread.join();
    }
}

bool Connection::isConnected() const {
    return connected;
}

bool Connection::sendMessage(MessageType type, const void* data, int size) {
    if (!connected) return false;
    
    // construit le buffer: header + data (même format que le server)
    std::vector<uint8_t> buffer(sizeof(MessageHeader) + size);
    
    MessageHeader header;
    header.type = type;
    header.size = size;
    
    std::memcpy(buffer.data(), &header, sizeof(MessageHeader));
    
    if (size > 0 && data) {
        std::memcpy(buffer.data() + sizeof(MessageHeader), data, size);
    }
    
    // encode en frame websocket masquée (obligatoire côté client)
    std::vector<uint8_t> frame = encodeClientFrame(buffer);
    
    // envoi sur le socket
    ssize_t sent = sendData(frame.data(), frame.size());
    return sent == (ssize_t)frame.size();
}

void Connection::setRawPayloadCallback(RawPayloadCallback callback) {
    rawPayloadCallback = callback;
}

bool Connection::performHandshake() {
    // génère une clé websocket aléatoire
    std::string key = generateWebSocketKey();
    
    // construit la requête http upgrade
    std::ostringstream request;
    request << "GET / HTTP/1.1\r\n";
    request << "Host: " << Config::SERVER_HOST << ":" << Config::SERVER_PORT << "\r\n";
    request << "Upgrade: websocket\r\n";
    request << "Connection: Upgrade\r\n";
    request << "Sec-WebSocket-Key: " << key << "\r\n";
    request << "Sec-WebSocket-Version: 13\r\n";
    request << "\r\n";
    
    std::string reqStr = request.str();
    
    // envoie la requête
    // std::cout << "Sending Handshake:\n" << reqStr << std::endl;
    if (sendData(reqStr.c_str(), reqStr.size()) != (ssize_t)reqStr.size()) {
        std::cout << "Error: failed to send handshake request" << std::endl;
        return false;
    }
    
    // attend la réponse du server
    char buffer[1024];
    int received = receiveData(buffer, sizeof(buffer) - 1);
    if (received <= 0) {
        std::cout << "Error: failed to receive handshake response (ret=" << received << ")" << std::endl;
        return false;
    }
    buffer[received] = '\0';
    
    // vérifie que le server a accepté (101 switching protocols)
    std::string response(buffer);
    if (response.find("101") == std::string::npos) {
        std::cout << "Error: server rejected handshake. Response:\n" << response << std::endl;
        return false;
    }
    return true;
}

void Connection::receiveLoop() {
    std::vector<uint8_t> buffer(65536);
    
    while (connected) {
        // attend des données
        ssize_t received = receiveData(buffer.data(), buffer.size());
        
        if (received <= 0) {
            if (connected) {
                // std::cout << "Connection lost" << std::endl;
                connected = false;
            }
            break;
        }
        
        // décode la frame websocket (réutilise WebSocket::decodeFrame du server)
        std::vector<uint8_t> frame(buffer.begin(), buffer.begin() + received);
        std::vector<uint8_t> payload;
        
        if (WebSocket::decodeFrame(frame, payload)) {
            if (rawPayloadCallback) {
                rawPayloadCallback(payload);
            }
        }
    }
}

std::vector<uint8_t> Connection::encodeClientFrame(const std::vector<uint8_t>& payload) {
    // les frames client doivent être masquées (rfc 6455)
    std::vector<uint8_t> frame;
    
    // byte 0: fin=1, opcode=2 (binaire)
    frame.push_back(0x82);
    
    // byte 1: mask=1 + longueur du payload
    if (payload.size() < 126) {
        frame.push_back(0x80 | payload.size());
    } else if (payload.size() < 65536) {
        frame.push_back(0x80 | 126);
        frame.push_back((payload.size() >> 8) & 0xFF);
        frame.push_back(payload.size() & 0xFF);
    } else {
        frame.push_back(0x80 | 127);
        for (int i = 7; i >= 0; i--) {
            frame.push_back((payload.size() >> (i * 8)) & 0xFF);
        }
    }
    
    // génère une clé de masquage aléatoire (4 bytes)
    std::random_device rd;
    std::mt19937 gen(rd());
    std::uniform_int_distribution<> dis(0, 255);
    
    uint8_t mask[4];
    for (int i = 0; i < 4; i++) {
        mask[i] = dis(gen);
        frame.push_back(mask[i]);
    }
    
    // ajoute le payload masqué (xor avec la clé)
    for (size_t i = 0; i < payload.size(); i++) {
        frame.push_back(payload[i] ^ mask[i % 4]);
    }
    
    return frame;
}

std::string Connection::generateWebSocketKey() {
    // génère 16 bytes aléatoires
    std::random_device rd;
    std::mt19937 gen(rd());
    std::uniform_int_distribution<> dis(0, 255);
    
    unsigned char bytes[16];
    for (int i = 0; i < 16; i++) {
        bytes[i] = dis(gen);
    }
    
    // encode en base64 (réutilise CryptoUtils du server)
    return CryptoUtils::base64Encode(bytes, 16);
}

ssize_t Connection::sendData(const void* buf, size_t len) {
    if (Config::SERVER_SECURE && ssl) {
        return SSL_write(ssl, buf, len);
    }
    return ::send(socketFd, (const char*)buf, len, 0);
}

ssize_t Connection::receiveData(void* buf, size_t len) {
    if (Config::SERVER_SECURE && ssl) {
        return SSL_read(ssl, buf, len);
    }
    return ::recv(socketFd, (char*)buf, len, 0);
}

} // namespace net
