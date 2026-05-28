#ifndef AUTH_H
#define AUTH_H

#include <map>
#include <string>
#include "Message.hpp"

// pré-déclaration de server pour les envois de messages
class Server;

class Auth {
private:
    Server* server;
    std::map<int, int> authenticatedClients; // socket -> userId
    std::map<int, std::string> clientPseudos; // socket -> pseudo
    std::map<int, std::string> clientAvatars; // socket -> avatar path
    std::map<int, int> userToSocket;          // userId -> socket (réverse, dernière connexion gagne)

public:
    Auth(Server* server);
    ~Auth();

    // vérifie si un client est authentifié
    bool isAuthenticated(int clientSocket);

    // récupère l'id de l'utilisateur pour une socket
    int getUserId(int clientSocket);
    // récupère la socket associée à un userId (0 si aucun)
    int getSocketForUser(int userId);
    std::string getPseudo(int clientSocket);
    std::string getAvatar(int clientSocket);
    
    // vérifie si un message est autorisé pour ce client (sécurité)
    bool checkSecurity(int clientSocket, MessageType type);

    // processus d'authentification (reçu par le dispatcher)
    void onAuthenticate(int clientSocket, void* data, int size);

    // nettoie les données d'un client déconnecté
    void removeClient(int clientSocket);
};

#endif
