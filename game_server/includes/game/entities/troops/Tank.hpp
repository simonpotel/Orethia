#ifndef TANK_HPP
#define TANK_HPP

#include "game/entities/Troop.hpp"

// unité tank
class Tank : public Troop {
public:
    Tank(int id, float x, float y, float z);

    int getAnimIdle() const override { return ANIM_IDLE; }
    int getAnimWalk() const override { return ANIM_WALK; }
    int getAnimRun() const override { return ANIM_RUN; }
    int getAnimDeath() const override { return ANIM_DEATH; }

    static constexpr int ANIM_IDLE = 4;
    static constexpr int ANIM_RUN = 5;
    static constexpr int ANIM_ATTACK = 0;
    static constexpr int ANIM_WALK = 6;
    static constexpr int ANIM_DEATH = 3;
    static constexpr int ANIM_DEFEND = 1;
    static constexpr int ANIM_DEFEND_STAND = 2;

    static constexpr int PRICE = 350;
    static constexpr int HP = 200;
    static constexpr int DAMAGE = 20;
    static constexpr float HIT_SPEED = 0.6f;
    static constexpr float BUILD_TIME = 10.0f;
    static constexpr float WALK_SPEED = 4.0f / 3.0f;
    static constexpr float RANGE = 0.0f;

protected:
    bool performCombatActions(
        Game& game,
        float dt,
        const CombatCallbacks& cb,
        std::vector<int>& outAnimIds
    ) override;
};

#endif
