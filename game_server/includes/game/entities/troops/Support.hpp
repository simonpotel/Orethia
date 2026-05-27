#ifndef SUPPORT_HPP
#define SUPPORT_HPP

#include "game/entities/Troop.hpp"

// unité de support : boost vitesse d'attaque, vitesse de déplacement ou dégâts
// le joueur doit activer le boost dans les spells de l'unité (durée limitée + cooldown)
class Support : public Troop {
public:
    Support(int id, float x, float y, float z);

    int getAnimIdle() const override { return ANIM_IDLE; }
    int getAnimWalk() const override { return ANIM_WALK_ONPLACE; }
    int getAnimRun() const override { return ANIM_RUN_ONPLACE; }
    int getAnimDeath() const override { return ANIM_DIE; }

    static constexpr int ANIM_ATTAQUE_1 = 0;
    static constexpr int ANIM_ATTAQUE_2 = 1;
    static constexpr int ANIM_DIE = 2;
    static constexpr int ANIM_IDLE = 3;
    static constexpr int ANIM_RUN = 4;
    static constexpr int ANIM_RUN_ONPLACE = 5;
    static constexpr int ANIM_USELE = 6;
    static constexpr int ANIM_WALK = 7;
    static constexpr int ANIM_WALK_ONPLACE = 8;

    static constexpr int PRICE = 80;
    static constexpr int HP = 60;
    static constexpr int DAMAGE = 5;
    static constexpr float HIT_SPEED = 0.5f;
    static constexpr float BUILD_TIME = 5.0f;
    static constexpr float WALK_SPEED = 14.0f / 3.0f;
    static constexpr float RANGE = 12.0f;

protected:
    bool performCombatActions(
        Game& game,
        float dt,
        const CombatCallbacks& cb,
        std::vector<int>& outAnimIds
    ) override;
};

#endif
