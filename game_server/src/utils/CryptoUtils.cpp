// utilitaires cryptographiques pour le protocole websocket
// ces fonctions sont utilisées uniquement pour le handshake websocket (RFC 6455)
// elles ne servent PAS à sécuriser les données, juste à valider la connexion

#include "utils/CryptoUtils.hpp"
#include <openssl/sha.h>
#include <openssl/bio.h>
#include <openssl/evp.h>
#include <openssl/buffer.h>

// encode des données binaires en base64
// utilisé pour encoder le hash sha1 dans la réponse du handshake websocket
std::string CryptoUtils::base64Encode(const unsigned char* input, int length) {
    BIO *bio, *b64;
    BUF_MEM *bufferPtr;

    b64 = BIO_new(BIO_f_base64());
    bio = BIO_new(BIO_s_mem());
    bio = BIO_push(b64, bio);

    // pas de retours à la ligne dans l'encodage
    BIO_set_flags(bio, BIO_FLAGS_BASE64_NO_NL);
    BIO_write(bio, input, length);
    BIO_flush(bio);
    BIO_get_mem_ptr(bio, &bufferPtr);

    std::string result(bufferPtr->data, bufferPtr->length);
    BIO_free_all(bio);

    return result;
}

// calcule le hash sha1 d'une chaîne et l'encode en base64
// utilisé pour créer la clé "Sec-WebSocket-Accept" du handshake
// formule: base64(sha1(clé_client + guid_magique))
std::string CryptoUtils::sha1(const std::string& input) {
    unsigned char hash[SHA_DIGEST_LENGTH];
    SHA1((unsigned char*)input.c_str(), input.length(), hash);
    return base64Encode(hash, SHA_DIGEST_LENGTH);
}
