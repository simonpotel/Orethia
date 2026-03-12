#ifndef HEALER_HPP
#define HEALER_HPP

#include "game/entities/Troop.hpp"

// unité de soin : le joueur doit activer le spell de soin (avec cooldown)
class Healer : public Troop {
public:
    Healer(int id, float x, float y, float z);

    int getAnimIdle() const override { return ANIM_IDLE; }
    int getAnimRun() const override { return ANIM_RUN; }

    // index d'animations du modèle healer
    static constexpr int ANIM_ATTACK1 = 0;
    static constexpr int ANIM_ATTACK2 = 1;
    static constexpr int ANIM_IDLE = 2;
    static constexpr int ANIM_RUN = 3;
    static constexpr int ANIM_SKILL = 4;
    static constexpr int ANIM_WALK = 5;

    static constexpr int PRICE = 90;
    static constexpr int HP = 50;
    static constexpr int DAMAGE = 3;
    static constexpr float HIT_SPEED = 0.3f;
    static constexpr float BUILD_TIME = 6.0f;
    static constexpr float WALK_SPEED = 0.25f;
    static constexpr float RANGE = 10.0f;
    static constexpr float EFFECT_COOLDOWN = 5.0f;

    void onTick(float dt) override;
 
 protected:
     float lastEffectTime = 0.0f;
 };

#endif
