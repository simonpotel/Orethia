// utilitaires pour manipuler les chaînes de caractères
// utilisé pour parser les requêtes http du handshake websocket

#include "utils/StringUtils.hpp"
#include <algorithm>
#include <cctype>

// convertit une chaîne en lowercase pour comparaison case-insensitive
static std::string toLower(const std::string& str) {
    std::string result = str;
    std::transform(result.begin(), result.end(), result.begin(), 
        [](unsigned char c) { return std::tolower(c); });
    return result;
}

// extrait une valeur d'une ligne au format "Clé: Valeur"
// utilisé pour extraire "Sec-WebSocket-Key" de la requête http du client
// note: la recherche est case-insensitive car les proxies (cloudflare) peuvent modifier la casse
std::string StringUtils::extractValue(const std::string& text, const std::string& key) {
    // convertit en lowercase pour comparaison case-insensitive
    std::string textLower = toLower(text);
    std::string keyLower = toLower(key);
    
    // cherche la ligne qui contient la clé (case-insensitive)
    size_t pos = textLower.find(keyLower);
    if (pos == std::string::npos) {
        return "";
    }
    
    // extrait la valeur après "clé: " depuis le texte original (préserve la casse de la valeur)
    size_t start = pos + key.length();
    size_t end = text.find("\r\n", start);
    
    return text.substr(start, end - start);
}
