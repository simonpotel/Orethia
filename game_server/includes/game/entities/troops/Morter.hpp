#ifndef MORTER_HPP
#define MORTER_HPP

#include "game/collision/HitboxData.hpp"
#include "game/entities/Troop.hpp"

// artilleur / mortier (portée longue, dégâts de zone logiques côté gameplay)
class Morter : public Troop {
public:
    Morter(int id, float x, float y, float z);

    // indices alignés sur HitboxData.hpp (ordre export glTF : die, idle, run, shoot, walk)
    int getAnimIdle() const override { return ANIM_IDLE; }
    int getAnimWalk() const override { return ANIM_WALK; }
    int getAnimRun() const override { return ANIM_RUN; }
    int getAnimDeath() const override { return ANIM_DIE; }

    static constexpr int ANIM_DIE = 0;
    static constexpr int ANIM_IDLE = 1;
    static constexpr int ANIM_RUN = 2;
    static constexpr int ANIM_SHOOT = 3;
    static constexpr int ANIM_WALK = 4;

    static constexpr int PRICE = 80;
    static constexpr int HP = 55;
    static constexpr int DAMAGE = 14;
    static constexpr float HIT_SPEED = 0.55f;
    static constexpr float BUILD_TIME = 4.5f;
    static constexpr float WALK_SPEED = 11.0f / 3.0f;
    static constexpr float RANGE = 36.0f;
    static constexpr float MODEL_SCALE = 2.0f / MORTER_GLTF_BOUNDING_HEIGHT;

protected:
    bool performCombatActions(
        Game& game,
        float dt,
        const CombatCallbacks& cb,
        std::vector<int>& outAnimIds
    ) override;
};

#endif
