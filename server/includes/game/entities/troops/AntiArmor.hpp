#ifndef ANTIARMOR_HPP
#define ANTIARMOR_HPP

#include "game/entities/Troop.hpp"

// unité anti-blindage : faible en général, mais très efficace contre heavy
class AntiArmor : public Troop {
public:
    AntiArmor(int id, float x, float y, float z);

    int getAnimIdle() const override { return 0; }
    int getAnimWalk() const override { return 1; }
    int getAnimRun() const override { return 2; }

    static constexpr int PRICE = 60;
    static constexpr int HP = 50;
    static constexpr int DAMAGE = 10;
    static constexpr float HIT_SPEED = 1.5f;
    static constexpr float BUILD_TIME = 4.0f;
    static constexpr float WALK_SPEED = 16.0f;
    static constexpr float RANGE = 6.0f;
};

#endif
