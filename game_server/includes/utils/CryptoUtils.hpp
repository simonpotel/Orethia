#ifndef CRYPTO_UTILS_H
#define CRYPTO_UTILS_H

#include <string>

// utilitaires cryptographiques
class CryptoUtils {
public:
    // encode en base64
    static std::string base64Encode(const unsigned char* input, int length);
    
    // calcule le sha1
    static std::string sha1(const std::string& input);
};

#endif
