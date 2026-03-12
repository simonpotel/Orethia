#ifndef INFANTRY_HPP
#define INFANTRY_HPP

#include "game/entities/Troop.hpp"

// unité de mêlée basique, pas de portée, stats équilibrées
class Infantry : public Troop {
public:
    Infantry(int id, float x, float y, float z);

    int getAnimIdle() const override { return ANIM_IDLE; }
    int getAnimRun() const override { return ANIM_FAST_RUN; }

    // index d'animations du modèle infantry
    static constexpr int ANIM_FAST_RUN = 0;
    static constexpr int ANIM_IDLE = 1;
    static constexpr int ANIM_ATTACK = 2;
    static constexpr int ANIM_WALK_FORWARD = 3;
    static constexpr int ANIM_WALK = 4;

    static constexpr int PRICE = 50;
    static constexpr int HP = 100;
    static constexpr int DAMAGE = 15;
    static constexpr float HIT_SPEED = 1.0f;
    static constexpr float BUILD_TIME = 3.0f;
    static constexpr float WALK_SPEED = 30.0f;
    static constexpr float RANGE = 1.5f;
};

#endif
