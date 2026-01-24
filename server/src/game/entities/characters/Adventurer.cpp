#include "game/entities/characters/Adventurer.hpp"
#include <cmath>
#include <cstdlib>

Adventurer::Adventurer(int id, float x, float y, float z)
    : Entity(id, x, y, z, 0.0f, 0.0f, 0.0f, 3.0f, ANIM_IDLE, "Adventurer_1.glb") {
    spawnX = x;
    spawnZ = z;
    waitTime = 0.5f + ((rand() % 200) / 100.0f);
}

void Adventurer::onTick(float dt) {
    bool wasMoving = (state.velX != 0.0f || state.velZ != 0.0f);
    Entity::onTick(dt);
    bool isMovingNow = (state.velX != 0.0f || state.velZ != 0.0f);

    if (waitTime > 0.0f) {
        waitTime -= dt;
        if (waitTime <= 0.0f) {
            float angle = (float)(rand() % 360) * 3.14159f / 180.0f;
            float dist = (float)(rand() % 100) / 100.0f * patrolRadius;
            float tx = spawnX + cos(angle) * dist;
            float tz = spawnZ + sin(angle) * dist;
            moveTo(tx, tz, RUN_SPEED, ANIM_RUN, ANIM_IDLE);
        }
    } else if (!isMovingNow) {
        if (wasMoving) {
            waitTime = WAIT_DURATION + ((rand() % 300) / 100.0f);
            setAnimId(ANIM_IDLE);
        } else {
            waitTime = 0.5f;
        }
    }
}
