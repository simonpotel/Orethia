// utilitaires pour manipuler les chaînes de caractères
// utilisé pour parser les requêtes http du handshake websocket

#include "utils/StringUtils.hpp"

// extrait une valeur d'une ligne au format "Clé: Valeur"
// utilisé pour extraire "Sec-WebSocket-Key" de la requête http du client
std::string StringUtils::extractValue(const std::string& text, const std::string& key) {
    // cherche la ligne qui contient la clé
    size_t pos = text.find(key);
    if (pos == std::string::npos) {
        return "";
    }
    
    // extrait la valeur après "clé: "
    size_t start = pos + key.length();
    size_t end = text.find("\r\n", start);
    
    return text.substr(start, end - start);
}
