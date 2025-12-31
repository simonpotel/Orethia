# Net

![GitHub Actions](https://img.shields.io/badge/github%20actions-%232671E5.svg?style=for-the-badge&logo=githubactions&logoColor=white)
![NodeJS](https://img.shields.io/badge/node.js-6DA55F?style=for-the-badge&logo=node.js&logoColor=white)
![CMake](https://img.shields.io/badge/CMake-%23008FBA.svg?style=for-the-badge&logo=cmake&logoColor=white)
![GoogleTest](https://img.shields.io/badge/GoogleTest-4285F4?style=for-the-badge&logo=google&logoColor=white)
![Jenkins](https://img.shields.io/badge/jenkins-%232C5263.svg?style=for-the-badge&logo=jenkins&logoColor=white)

## Serveur

```cpp
int main() {    
    const int PORT = 3041;
    
    Server server(PORT);
    server.dispatcher.registerHandler(MessageType::PING, onPingReceived);
    server.start();
}
```

Le serveur crée un socket TCP, écoute sur le port configuré, et crée un thread par client connecté.

---

## WebSocket

WebSocket est un protocole de communication bidirectionnelle entre un navigateur et un serveur. Il permet une connexion persistante et une communication temps réel. C'est l'équivalent de "socket" en tcp C++.

```
Client (navigateur) <--WebSocket--> Serveur C++
```

---

## Handshake

Le handshake établit la connexion WebSocket. Le client envoie une requête HTTP avec une clé, le serveur calcule un hash SHA1 de cette clé + un GUID magique, l'encode en Base64, et renvoie une réponse HTTP 101. Après cela, la connexion devient WebSocket.

---

## Frame WebSocket

Les messages WebSocket sont encapsulés dans des frames. Une frame contient des métadonnées (type, longueur, masque) suivies du payload. Les messages du client vers le serveur sont masqués (XOR avec une clé), ceux du serveur vers le client ne le sont pas.

Le serveur décode automatiquement les frames reçues et encode automatiquement les frames envoyées.

---

## Envoyer un message

```cpp
void Server::sendMessage(int clientSocket, MessageType type, const void* data, int size)
```

Envoie un message à un client spécifique.

**Paramètres :**
- `clientSocket` : socket du client destinataire
- `type` : type du message (PING, PONG, etc.)
- `data` : pointeur vers les données (nullptr si aucune)
- `size` : taille des données en bytes

**Exemple :**

```cpp
sendMessage(clientSocket, MessageType::PONG, nullptr, 0);
```

---

## Recevoir un message

La réception est automatique. Quand un message arrive, le serveur :

1. Décode la frame WebSocket
2. Extrait le header du message (type + taille)
3. Récupère les handlers enregistrés pour ce type
4. Appelle chaque handler avec les données

Le développeur n'a qu'à définir des handlers.

---

## Handlers de messages

### Définir un handler

```cpp
void onPingReceived(int clientSocket, void* data, int size) {
    std::cout << "PING reçu du client " << clientSocket << std::endl;
}
```

**Paramètres :**
- `clientSocket` : socket du client qui a envoyé le message
- `data` : pointeur vers les données du message
- `size` : taille des données en bytes

### Enregistrer un handler

```cpp
server.dispatcher.registerHandler(MessageType::PING, onPingReceived);
```

### Plusieurs handlers pour un même message

```cpp
server.dispatcher.registerHandler(MessageType::PING, logPing);
server.dispatcher.registerHandler(MessageType::PING, updateStats);
server.dispatcher.registerHandler(MessageType::PING, sendPong);
```

Tous les handlers sont appelés dans l'ordre d'enregistrement.

---

## Broadcast & Mouvements

### setOnMove
Le serveur utilise un système de callback pour savoir quand une entité bouge. La méthode `setMove` déclenche automatiquement ce callback s'il est configuré.

### Fréquence d'envoi
Pour optimiser la bande passante, les mouvements ne sont pas envoyés instantanément mais regroupés (**batch**) et envoyés à intervalle régulier (tous les 15 ticks par défaut).

---

## Références

- [RFC 6455 - WebSocket Protocol](https://datatracker.ietf.org/doc/html/rfc6455)
- [MDN - WebSocket API](https://developer.mozilla.org/fr/docs/Web/API/WebSocket)

