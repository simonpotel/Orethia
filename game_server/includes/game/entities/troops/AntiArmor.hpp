#ifndef ANTI_ARMOR_HPP
#define ANTI_ARMOR_HPP

#include "game/entities/Troop.hpp"

// unité anti-tank
class AntiArmor : public Troop {
public:
    AntiArmor(int id, float x, float y, float z);

    int getAnimIdle() const override { return ANIM_IDLE; }
    int getAnimWalk() const override { return ANIM_WALK; }
    int getAnimRun() const override { return ANIM_RUN; }
    int getAnimDeath() const override { return ANIM_DEATH; }

    static constexpr int ANIM_IDLE = 1;
    static constexpr int ANIM_RUN = 2;
    static constexpr int ANIM_ATTACK = 3;
    static constexpr int ANIM_WALK = 4;
    static constexpr int ANIM_DEATH = 0;

    static constexpr int PRICE = 200;
    static constexpr int HP = 100;
    static constexpr int DAMAGE = 30; //mettre une valeur spéciale contre le tank
    static constexpr float HIT_SPEED = 1.5f;
    static constexpr float BUILD_TIME = 4.0f;
    static constexpr float WALK_SPEED = 15.0f / 3.0f;
    static constexpr float RANGE = 20.0f;

protected:
    bool performCombatActions(
        Game& game,
        float dt,
        const CombatCallbacks& cb,
        std::vector<int>& outAnimIds
    ) override;
};

#endif
