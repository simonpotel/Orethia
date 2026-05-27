#ifndef VIKING_HPP
#define VIKING_HPP

#include "game/entities/Troop.hpp"

// unité de mêlée basique, pas de portée, stats équilibrées
class Viking : public Troop {
public:
    Viking(int id, float x, float y, float z);

    int getAnimIdle() const override { return ANIM_IDLE_VIKING; }
    int getAnimWalk() const override { return ANIM_WALK_ONPLACE; }
    int getAnimRun() const override { return ANIM_RUN_ONPLACE; }
    int getAnimDeath() const override { return ANIM_DIE; }

    static constexpr int ANIM_DIE = 0;
    static constexpr int ANIM_FAST_RUN_VIKING = 1;
    static constexpr int ANIM_IDLE_VIKING = 2;
    static constexpr int ANIM_MIXAMO_COM_001 = 3;
    static constexpr int ANIM_RUN = 4;
    static constexpr int ANIM_RUN_ONPLACE = 5;
    static constexpr int ANIM_STANDING_MELEE_COMBO_ATTACK_V2_VIKING = 6;
    static constexpr int ANIM_STANDING_WALK_FORWARD_VIKING = 7;
    static constexpr int ANIM_WALK_ONPLACE = 8;
    static constexpr int ANIM_WALKING_VIKING = 9;

    static constexpr int PRICE = 50;
    static constexpr int HP = 100;
    static constexpr int DAMAGE = 30;
    static constexpr float HIT_SPEED = 1.0f;
    static constexpr float BUILD_TIME = 3.0f;
    static constexpr float WALK_SPEED = 15.0f / 3.0f;
    static constexpr float RANGE = 1.5f;

protected:
    bool performCombatActions(
        Game& game,
        float dt,
        const CombatCallbacks& cb,
        std::vector<int>& outAnimIds
    ) override;
};

#endif
