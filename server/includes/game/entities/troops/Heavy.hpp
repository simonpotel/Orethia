#ifndef HEAVY_HPP
#define HEAVY_HPP

#include "game/entities/Troop.hpp"

// unité lourde : gros dégâts, gros hp, lent, portée moyenne
class Heavy : public Troop {
public:
    Heavy(int id, float x, float y, float z);

    static constexpr int PRICE = 150;
    static constexpr int HP = 250;
    static constexpr int DAMAGE = 40;
    static constexpr float HIT_SPEED = 0.6f;
    static constexpr float BUILD_TIME = 8.0f;
    static constexpr float WALK_SPEED = 0.15625f;
    static constexpr float RANGE = 5.0f;
};

#endif
