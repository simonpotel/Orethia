#ifndef HEAL_HPP
#define HEAL_HPP

#include "game/entities/Troop.hpp"

// unité de soin : le joueur doit activer le spell de soin (avec cooldown)
class Heal : public Troop {
public:
    Heal(int id, float x, float y, float z);

private:
    static constexpr int DEFAULT_PRICE = 90;
    static constexpr int DEFAULT_HP = 50;
    static constexpr int DEFAULT_DAMAGE = 3;
    static constexpr float DEFAULT_HIT_SPEED = 0.3f;
    static constexpr float DEFAULT_BUILD_TIME = 6.0f;
    static constexpr float DEFAULT_WALK_SPEED = 4.0f;
    static constexpr float DEFAULT_RANGE = 10.0f;
};

#endif
