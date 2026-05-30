#ifndef HEALER_HPP
#define HEALER_HPP

#include "game/entities/Troop.hpp"

class Healer : public Troop {
public:
    Healer(int id, float x, float y, float z);

    int getAnimIdle() const override { return ANIM_IDLE_001; }
    int getAnimWalk() const override { return ANIM_WALK_ONPLACE; }
    int getAnimRun() const override { return ANIM_RUN_ONPLACE; }
    int getAnimDeath() const override { return ANIM_DIE; }

    static constexpr int ANIM_ARMATURE_001_IDLE_001 = 0;
    static constexpr int ANIM_ARMATURE_001_RUN_001 = 1;
    static constexpr int ANIM_ARMATURE_001_WALK_001 = 2;
    static constexpr int ANIM_DIE = 3;
    static constexpr int ANIM_HEAL = 4;
    static constexpr int ANIM_IDLE_001 = 5;
    static constexpr int ANIM_MIXAMO_COM_001 = 6;
    static constexpr int ANIM_RUN_001 = 7;
    static constexpr int ANIM_RUN_ONPLACE = 8;
    static constexpr int ANIM_WALK_001 = 9;
    static constexpr int ANIM_WALK_ONPLACE = 10;

    static constexpr int PRICE = 90;
    static constexpr int HP = 50;
    static constexpr int DAMAGE = 18;          // soin par tick (était 12) → heal plus visible
    static constexpr float HIT_SPEED = 0.7f;   // soigne ~toutes les 1.4s (était 3.3s)
    static constexpr float BUILD_TIME = 6.0f;
    static constexpr float WALK_SPEED = 12.5f / 3.0f;
    static constexpr float RANGE = 10.0f;

protected:
    bool performCombatActions(
        Game& game,
        float dt,
        const CombatCallbacks& cb,
        std::vector<int>& outAnimIds
    ) override;
};

#endif
