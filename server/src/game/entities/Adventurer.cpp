#include "game/entities/Adventurer.hpp"
#include <cmath>

Adventurer::Adventurer(int id, float x, float y, float z,
                       float rotX, float rotY, float rotZ, float scale,
                       int animId, const std::string& modelPath)
    : Entity(id, x, y, z, rotX, rotY, rotZ, scale, animId, modelPath) {
    patrolAX = x;
    patrolAZ = z;
    patrolBX = x;
    patrolBZ = z;
}

void Adventurer::setPatrolPoints(float x1, float z1, float x2, float z2) {
    patrolAX = x1;
    patrolAZ = z1;
    patrolBX = x2;
    patrolBZ = z2;
    goingToB = true;
    moveTo(patrolBX, patrolBZ, MOVE_SPEED, ANIM_WALK, ANIM_IDLE);
}

void Adventurer::onTick(float dt) {
    bool wasMoving = (state.velX != 0.0f || state.velZ != 0.0f);
    
    Entity::onTick(dt);

    if (waitTime > 0.0f) {
        waitTime -= dt;
        if (waitTime <= 0.0f) {
            goingToB = !goingToB;
            moveTo(goingToB ? patrolBX : patrolAX, goingToB ? patrolBZ : patrolAZ, MOVE_SPEED, ANIM_WALK, ANIM_IDLE);
        }
    } else if (wasMoving && (state.velX == 0.0f && state.velZ == 0.0f)) {
        waitTime = WAIT_DURATION;
    }
}
