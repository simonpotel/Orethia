#ifndef SUPPORT_HPP
#define SUPPORT_HPP

#include "game/entities/Troop.hpp"

// unité de support : boost vitesse d'attaque, vitesse de déplacement ou dégâts
// le joueur doit activer le boost dans les spells de l'unité (durée limitée + cooldown)
class Support : public Troop {
public:
    Support(int id, float x, float y, float z);

    int getAnimIdle() const override { return ANIM_IDLE; }
    int getAnimRun() const override { return ANIM_RUN; }

    // index d'animations du modèle support
    static constexpr int ANIM_HEAL = 0;
    static constexpr int ANIM_HEAL_PLACE = 1;
    static constexpr int ANIM_IDLE = 2;
    static constexpr int ANIM_RUN = 3;
    static constexpr int ANIM_WALK = 4;

    static constexpr int PRICE = 80;
    static constexpr int HP = 60;
    static constexpr int DAMAGE = 5;
    static constexpr float HIT_SPEED = 0.5f;
    static constexpr float BUILD_TIME = 5.0f;
    static constexpr float WALK_SPEED = 0.28125f;
    static constexpr float RANGE = 8.0f;
};

#endif
