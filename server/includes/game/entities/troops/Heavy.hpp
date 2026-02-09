#ifndef HEAVY_HPP
#define HEAVY_HPP

#include "game/entities/Troop.hpp"

// unité lourde : gros dégâts, gros hp, lent, portée moyenne
class Heavy : public Troop {
public:
    Heavy(int id, float x, float y, float z);

private:
    static constexpr int DEFAULT_PRICE = 150;
    static constexpr int DEFAULT_HP = 250;
    static constexpr int DEFAULT_DAMAGE = 40;
    static constexpr float DEFAULT_HIT_SPEED = 0.6f;
    static constexpr float DEFAULT_BUILD_TIME = 8.0f;
    static constexpr float DEFAULT_WALK_SPEED = 2.5f;
    static constexpr float DEFAULT_RANGE = 5.0f;
};

#endif
