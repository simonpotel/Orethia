#ifndef RANGE_HPP
#define RANGE_HPP

#include "game/entities/Troop.hpp"

// unité à distance basique
class Range : public Troop {
public:
    Range(int id, float x, float y, float z);

    static constexpr int PRICE = 70;
    static constexpr int HP = 60;
    static constexpr int DAMAGE = 20;
    static constexpr float HIT_SPEED = 1.2f;
    static constexpr float BUILD_TIME = 4.0f;
    static constexpr float WALK_SPEED = 0.25f;
    static constexpr float RANGE = 15.0f;
};

#endif
