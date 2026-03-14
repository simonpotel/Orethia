#ifndef MORTAR_HPP
#define MORTAR_HPP

#include "game/entities/Troop.hpp"

// unité de mortier : attaque de zone à distance
// plus la cible est loin du centre d'impact, moins elle prend de dégâts
class Mortar : public Troop {
public:
    Mortar(int id, float x, float y, float z);

    int getAnimIdle() const override { return 0; }
    int getAnimWalk() const override { return 1; }
    int getAnimRun() const override { return 2; }

    static constexpr int PRICE = 120;
    static constexpr int HP = 40;
    static constexpr int DAMAGE = 35;
    static constexpr float HIT_SPEED = 0.4f;
    static constexpr float BUILD_TIME = 7.0f;
    static constexpr float WALK_SPEED = 6.0f;
    static constexpr float RANGE = 25.0f;
};

#endif
