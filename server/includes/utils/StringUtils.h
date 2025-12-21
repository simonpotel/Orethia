#ifndef STRING_UTILS_H
#define STRING_UTILS_H

#include <string>

// utilitaires pour les chaînes de caractères
class StringUtils {
public:
    // extrait une valeur d'une ligne "Key: Value"
    static std::string extractValue(const std::string& text, const std::string& key);
};

#endif
