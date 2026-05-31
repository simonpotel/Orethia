#include "net/Auth.hpp"
#include "net/Server.hpp"
#include <iostream>
#include <curl/curl.h>

#ifdef _WIN32
    #include <winsock2.h>
    #define close(s) closesocket(s)
    #ifndef SHUT_RDWR
        #define SHUT_RDWR SD_BOTH
    #endif
#else
    #include <sys/socket.h>
#endif

Auth::Auth(Server* server) : server(server) {}
Auth::~Auth() {}

// vérifie si la socket est déjà connue et validée
bool Auth::isAuthenticated(int clientSocket) {
    return authenticatedClients.find(clientSocket) != authenticatedClients.end();
}

// retourne l'user id associé à une socket
int Auth::getUserId(int clientSocket) {
    auto it = authenticatedClients.find(clientSocket);
    return (it != authenticatedClients.end()) ? it->second : 0;
}

int Auth::getSocketForUser(int userId) {
    auto it = userToSocket.find(userId);
    return (it != userToSocket.end()) ? it->second : 0;
}

std::string Auth::getPseudo(int clientSocket) {
    auto it = clientPseudos.find(clientSocket);
    return (it != clientPseudos.end()) ? it->second : "Unknown";
}

std::string Auth::getAvatar(int clientSocket) {
    auto it = clientAvatars.find(clientSocket);
    return (it != clientAvatars.end()) ? it->second : "/avatars/Viking-blue.webp";
}

// supprime les données d'un client à sa déconnexion
// n'invalide la liaison userId->socket que si elle correspond toujours à ce socket :
// si un autre client a déjà repris le même userId sur un nouveau FD, on préserve son binding
void Auth::removeClient(int clientSocket) {
    auto it = authenticatedClients.find(clientSocket);
    if (it != authenticatedClients.end()) {
        int userId = it->second;
        auto uit = userToSocket.find(userId);
        if (uit != userToSocket.end() && uit->second == clientSocket) {
            userToSocket.erase(uit);
        }
    }
    authenticatedClients.erase(clientSocket);
    clientPseudos.erase(clientSocket);
    clientAvatars.erase(clientSocket);
}

// enregistre la liaison userId<->socket et évince l'ancienne socket du même userId si elle existe
// (le serveur referme l'ancien FD pour libérer les ressources sans laisser de session zombie)
static void bindUserSocket(Server* server,
                           std::map<int, int>& authenticatedClients,
                           std::map<int, int>& userToSocket,
                           int clientSocket, int userId) {
    auto existing = userToSocket.find(userId);
    if (existing != userToSocket.end() && existing->second != clientSocket) {
        int oldSocket = existing->second;
        std::cout << "[AUTH] User " << userId << " re-authenticating on socket " << clientSocket
                  << ", evicting previous socket " << oldSocket << std::endl;
        authenticatedClients.erase(oldSocket);
        
        // Transfère la session active de l'ancien vers le nouveau socket
        server->transferPlayerSession(oldSocket, clientSocket);

        // Note: la fermeture effective du socket sera détectée par handleClient (recv=0)
        // qui appellera removeClient. On supprime juste l'entrée userToSocket ici pour
        // éviter une réécriture incohérente.
        ::shutdown(oldSocket, SHUT_RDWR);
    }
    authenticatedClients[clientSocket] = userId;
    userToSocket[userId] = clientSocket;
    (void)server; // server pourra être utilisé pour notifier les jeux d'une rebind
}

// vérifie si le client a le droit d'envoyer ce type de message
bool Auth::checkSecurity(int clientSocket, MessageType type) {
    // on autorise toujours le ping et l'auth elle-même
    if (type == MessageType::PING || type == MessageType::C2S_AUTHENTICATE) {
        return true;
    }
    
    // si le client est authentifié, tout est ok
    if (isAuthenticated(clientSocket)) {
        return true;
    }
    
    // sinon on bloque
    std::cout << "[AUTH] SECURITY: Client " << clientSocket << " unauthorized access attempt for message type " << (int)type << std::endl;
    return false;
}

// callback pour curl pour récupérer le body de réponse
static size_t WriteCallback(void* contents, size_t size, size_t nmemb, void* userp) {
    ((std::string*)userp)->append((char*)contents, size * nmemb);
    return size * nmemb;
}

// gère le paquet d'authentification envoyé par le client
void Auth::onAuthenticate(int clientSocket, void* data, int size) {
    if (size < (int)sizeof(PacketAuthenticate)) {
        std::cout << "[AUTH] ERROR: Auth packet size too small (" << size << " < " << sizeof(PacketAuthenticate) << ") for client socket " << clientSocket << std::endl;
        ::shutdown(clientSocket, SHUT_RDWR);
        return;
    }
    PacketAuthenticate* packet = (PacketAuthenticate*)data;
    std::string token(packet->token);

    // log de début de validation
    std::cout << "[AUTH] Validation requested for client socket " << clientSocket << " with token size=" << token.size() << std::endl;

    // en mode dev, on bypass la validation http mais on dérive un userId STABLE
    // depuis le token (pas depuis le FD : sinon deux sessions browser distinctes
    // peuvent obtenir le même userId via réutilisation de FD côté OS).
    // Le token dev est de la forme "dev:<suffix>" — on hash le suffix.
    const char* envMode = std::getenv("ENV");
    if (envMode && std::string(envMode) == "dev") {
        std::cout << "[AUTH] DEV mode: skipping auth validation for client " << clientSocket << " (token=\"" << token << "\")" << std::endl;

        // hash FNV-1a 32 bits du token → userId stable et reproductible par session client
        uint32_t hash = 2166136261u;
        for (char c : token) {
            hash ^= (uint8_t)c;
            hash *= 16777619u;
        }
        // garde dans [1, INT32_MAX] pour rester un userId positif
        int devUserId = (int)(hash & 0x7FFFFFFF);
        if (devUserId == 0) devUserId = 1;
        std::string devPseudo = "DevPlayer_" + std::to_string(devUserId);

        clientPseudos[clientSocket] = devPseudo;
        clientAvatars[clientSocket] = "/avatars/Viking-blue.webp";
        bindUserSocket(server, authenticatedClients, userToSocket, clientSocket, devUserId);
        std::cout << "[AUTH] DEV mode: bound socket " << clientSocket << " <-> userId " << devUserId << std::endl;

        PacketAuthResult response;
        response.success = true;
        response.userId = devUserId;
        server->sendMessage(clientSocket, MessageType::S2C_AUTH_RESULT, &response, sizeof(response));
        return;
    }

    CURL* curl = curl_easy_init();
    if (!curl) {
        std::cerr << "[AUTH] ERROR: CURL initialization failed for client socket " << clientSocket << std::endl;
        PacketAuthResult response;
        response.success = false;
        response.userId = 0;
        server->sendMessage(clientSocket, MessageType::S2C_AUTH_RESULT, &response, sizeof(response));
        ::shutdown(clientSocket, SHUT_RDWR);
        return;
    }

    // configuration de l'url vers le serveur d'auth (doit être définie par env)
    const char* envUrl = std::getenv("AUTH_SERVER_URL");
    if (!envUrl) {
        std::cerr << "[AUTH] ERROR: AUTH_SERVER_URL environment variable is not defined for client socket " << clientSocket << std::endl;
        PacketAuthResult response;
        response.success = false;
        response.userId = 0;
        server->sendMessage(clientSocket, MessageType::S2C_AUTH_RESULT, &response, sizeof(response));
        ::shutdown(clientSocket, SHUT_RDWR);
        curl_easy_cleanup(curl);
        return;
    }

    std::string url = std::string(envUrl) + "/auth/validate";
    std::string readBuffer;

    struct curl_slist* headers = NULL;
    headers = curl_slist_append(headers, "Content-Type: application/json");
    std::string authHeader = "Authorization: Bearer " + token;
    headers = curl_slist_append(headers, authHeader.c_str());

    curl_easy_setopt(curl, CURLOPT_URL, url.c_str());
    curl_easy_setopt(curl, CURLOPT_HTTPHEADER, headers);
    curl_easy_setopt(curl, CURLOPT_WRITEFUNCTION, WriteCallback);
    curl_easy_setopt(curl, CURLOPT_WRITEDATA, &readBuffer);
    curl_easy_setopt(curl, CURLOPT_TIMEOUT, 5L);

    // execute la requête http vers le serveur d'auth
    CURLcode res = curl_easy_perform(curl);
    curl_slist_free_all(headers);

    bool success = false;
    int userId = 0;

    // parse basique pour voir si c'est valid
    if (res == CURLE_OK) {
        if (readBuffer.find("\"valid\":true") != std::string::npos) {
            success = true;
            size_t pos = readBuffer.find("\"user_id\":");
            if (pos != std::string::npos) {
                userId = std::stoi(readBuffer.substr(pos + 10));
            }
            size_t ppos = readBuffer.find("\"pseudo\":\"");
            if (ppos != std::string::npos) {
                size_t start = ppos + 10;
                size_t end = readBuffer.find("\"", start);
                if (end != std::string::npos) {
                    clientPseudos[clientSocket] = readBuffer.substr(start, end - start);
                }
            }
            size_t apos = readBuffer.find("\"avatar\":\"");
            if (apos != std::string::npos) {
                size_t start = apos + 10;
                size_t end = readBuffer.find("\"", start);
                if (end != std::string::npos) {
                    clientAvatars[clientSocket] = readBuffer.substr(start, end - start);
                }
            }
        }
    } else {
        std::cerr << "[AUTH] ERROR: CURL request failed: " << curl_easy_strerror(res) << std::endl;
    }

    curl_easy_cleanup(curl);

    // prépare la réponse pour le client
    PacketAuthResult response;
    response.success = success;
    response.userId = userId;

    if (success) {
        std::cout << "[AUTH] SUCCESS: Client " << clientSocket << " authenticated as user " << userId << std::endl;
        bindUserSocket(server, authenticatedClients, userToSocket, clientSocket, userId);
    } else {
        std::cout << "[AUTH] FAILURE: Authentication denied for client " << clientSocket << std::endl;
    }

    // envoie la réponse au client
    server->sendMessage(clientSocket, MessageType::S2C_AUTH_RESULT, &response, sizeof(response));

    // si echec, on ferme la connexion
    if (!success) {
        std::cout << "[AUTH] DISCONNECTING: Closing socket " << clientSocket << " due to invalid token" << std::endl;
        ::shutdown(clientSocket, SHUT_RDWR);
    }
}
