#ifndef REGION_HPP
#define REGION_HPP

#include <vector>
#include <string>
#include <cstdint>

// region = groupe de camps spatialement connexes formant un territoire stratégique.
// quand un joueur contrôle l'intégralité des camps d'une region, il déclenche
// les bonus territoriaux (or supplémentaire + spawn de troupes gratuites).
struct Region {
    int id = 0;
    std::string name;
    std::vector<int> campIds;       // camps appartenant à la region
    float centerX = 0.0f;
    float centerZ = 0.0f;
    // couleur de reconnaissance visuelle (0..1, dérivée de l'id pour cohérence client/serveur)
    float colorR = 0.0f;
    float colorG = 0.0f;
    float colorB = 0.0f;
    int controllingPlayerId = 0;    // 0 = pas de joueur en contrôle total
};

#endif
