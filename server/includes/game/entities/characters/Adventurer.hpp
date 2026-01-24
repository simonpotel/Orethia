#ifndef ADVENTURER_HPP
#define ADVENTURER_HPP

#include "game/entities/Entity.hpp"

class Adventurer : public Entity {
public:
    Adventurer(int id, float x, float y, float z);
    void onTick(float dt) override;

private:
    float spawnX = 0.0f, spawnZ = 0.0f;
    float patrolRadius = 15.0f;
    float waitTime = 0.0f;

    static constexpr float WALK_SPEED = 3.0f;
    static constexpr float RUN_SPEED = 8.0f;
    static constexpr float WAIT_DURATION = 3.0f;
    
    static constexpr int ANIM_IDLE = 4;
    static constexpr int ANIM_RUN = 16;
};

#endif
