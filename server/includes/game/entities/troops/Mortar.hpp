#ifndef MORTAR_HPP
#define MORTAR_HPP

#include "game/entities/Troop.hpp"

// unité de mortier : attaque de zone à distance
// plus la cible est loin du centre d'impact, moins elle prend de dégâts
class Mortar : public Troop {
public:
    Mortar(int id, float x, float y, float z);

private:
    static constexpr int DEFAULT_PRICE = 120;
    static constexpr int DEFAULT_HP = 40;
    static constexpr int DEFAULT_DAMAGE = 35;
    static constexpr float DEFAULT_HIT_SPEED = 0.4f;
    static constexpr float DEFAULT_BUILD_TIME = 7.0f;
    static constexpr float DEFAULT_WALK_SPEED = 2.0f;
    static constexpr float DEFAULT_RANGE = 25.0f;
};

#endif
