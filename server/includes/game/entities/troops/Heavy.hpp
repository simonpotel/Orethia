#ifndef HEAVY_HPP
#define HEAVY_HPP

#include "game/entities/Troop.hpp"

// unité lourde : gros dégâts, gros hp, lent, portée moyenne
class Heavy : public Troop {
public:
    Heavy(int id, float x, float y, float z);

    int getAnimIdle() const override { return 0; }
    int getAnimWalk() const override { return 1; }
    int getAnimRun() const override { return 2; }

    static constexpr int PRICE = 150;
    static constexpr int HP = 250;
    static constexpr int DAMAGE = 40;
    static constexpr float HIT_SPEED = 0.6f;
    static constexpr float BUILD_TIME = 8.0f;
    static constexpr float WALK_SPEED = 7.5f;
    static constexpr float RANGE = 5.0f;
};

#endif
