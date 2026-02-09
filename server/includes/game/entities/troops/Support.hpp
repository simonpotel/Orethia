#ifndef SUPPORT_HPP
#define SUPPORT_HPP

#include "game/entities/Troop.hpp"

// unité de support : boost vitesse d'attaque, vitesse de déplacement ou dégâts
// le joueur doit activer le boost dans les spells de l'unité (durée limitée + cooldown)
class Support : public Troop {
public:
    Support(int id, float x, float y, float z);

private:
    static constexpr int DEFAULT_PRICE = 80;
    static constexpr int DEFAULT_HP = 60;
    static constexpr int DEFAULT_DAMAGE = 5;
    static constexpr float DEFAULT_HIT_SPEED = 0.5f;
    static constexpr float DEFAULT_BUILD_TIME = 5.0f;
    static constexpr float DEFAULT_WALK_SPEED = 4.5f;
    static constexpr float DEFAULT_RANGE = 8.0f;
};

#endif
