#ifndef INFANTRY_HPP
#define INFANTRY_HPP

#include "game/entities/Troop.hpp"

// unité de mêlée basique, pas de portée, stats équilibrées
class Infantry : public Troop {
public:
    Infantry(int id, float x, float y, float z);

private:
    static constexpr int DEFAULT_PRICE = 50;
    static constexpr int DEFAULT_HP = 100;
    static constexpr int DEFAULT_DAMAGE = 15;
    static constexpr float DEFAULT_HIT_SPEED = 1.0f;
    static constexpr float DEFAULT_BUILD_TIME = 3.0f;
    static constexpr float DEFAULT_WALK_SPEED = 5.0f;
    static constexpr float DEFAULT_RANGE = 1.5f;
};

#endif
