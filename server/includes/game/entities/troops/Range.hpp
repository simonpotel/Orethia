#ifndef RANGE_HPP
#define RANGE_HPP

#include "game/entities/Troop.hpp"

// unité à distance basique
class Range : public Troop {
public:
    Range(int id, float x, float y, float z);

private:
    static constexpr int DEFAULT_PRICE = 70;
    static constexpr int DEFAULT_HP = 60;
    static constexpr int DEFAULT_DAMAGE = 20;
    static constexpr float DEFAULT_HIT_SPEED = 1.2f;
    static constexpr float DEFAULT_BUILD_TIME = 4.0f;
    static constexpr float DEFAULT_WALK_SPEED = 4.0f;
    static constexpr float DEFAULT_RANGE = 15.0f;
};

#endif
