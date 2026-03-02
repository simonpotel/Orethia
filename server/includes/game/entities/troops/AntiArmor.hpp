#ifndef ANTIARMOR_HPP
#define ANTIARMOR_HPP

#include "game/entities/Troop.hpp"

// unité anti-blindage : faible en général, mais très efficace contre heavy
class AntiArmor : public Troop {
public:
    AntiArmor(int id, float x, float y, float z);

private:
    static constexpr int DEFAULT_PRICE = 60;
    static constexpr int DEFAULT_HP = 50;
    static constexpr int DEFAULT_DAMAGE = 10;
    static constexpr float DEFAULT_HIT_SPEED = 1.5f;
    static constexpr float DEFAULT_BUILD_TIME = 4.0f;
    static constexpr float DEFAULT_WALK_SPEED = 5.5f;
    static constexpr float DEFAULT_RANGE = 6.0f;
};

#endif
