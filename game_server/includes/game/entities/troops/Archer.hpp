#ifndef ARCHER_HPP
#define ARCHER_HPP

#include "game/entities/Troop.hpp"

// unité à distance basique
class Archer : public Troop {
public:
    Archer(int id, float x, float y, float z);

    int getAnimIdle() const override { return ANIM_IDLE; }
    int getAnimWalk() const override { return ANIM_WALK_ONPLACE; }
    int getAnimRun() const override { return ANIM_RUN_ONPLACE; }

    static constexpr int ANIM_IDLE = 0;
    static constexpr int ANIM_RUN = 1;
    static constexpr int ANIM_RUN_ONPLACE = 2;
    static constexpr int ANIM_TIR = 3;
    static constexpr int ANIM_VISE = 4;
    static constexpr int ANIM_WALK = 5;
    static constexpr int ANIM_WALK_ONPLACE = 6;

    static constexpr int PRICE = 70;
    static constexpr int HP = 60;
    static constexpr int DAMAGE = 10;
    static constexpr float HIT_SPEED = 1.2f;
    static constexpr float BUILD_TIME = 4.0f;
    static constexpr float WALK_SPEED = 12.5f / 3.0f;
    static constexpr float RANGE = 22.0f;

protected:
    bool performCombatActions(
        Game& game,
        float dt,
        const CombatCallbacks& cb,
        std::vector<int>& outAnimIds
    ) override;
};

#endif
