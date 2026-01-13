#include "game/entities/Character.hpp"
#include <cmath>
#include <cstdlib>

Character::Character(int id, float x, float y, float z,
                       float rotX, float rotY, float rotZ, float scale,
                       int animId, const std::string& modelPath)
    : Entity(id, x, y, z, rotX, rotY, rotZ, scale, animId, modelPath) {
    patrolAX = x;
    patrolAZ = z;
    patrolBX = x;
    patrolBZ = z;
}

void Character::setPatrolPoints(float x1, float z1, float x2, float z2) {
    isRandomPatrol = false;
    patrolAX = x1;
    patrolAZ = z1;
    patrolBX = x2;
    patrolBZ = z2;
    goingToB = true;
    moveTo(patrolBX, patrolBZ, MOVE_SPEED, ANIM_WALK, ANIM_IDLE);
}

void Character::startRandomPatrol(float centerX, float centerZ, float radius) {
    isRandomPatrol = true;
    homeX = centerX;
    homeZ = centerZ;
    patrolRadius = radius;
    waitTime = 0.1f;
}

void Character::onTick(float dt) {
    bool wasMoving = (state.velX != 0.0f || state.velZ != 0.0f);
    
    Entity::onTick(dt);

    bool isMovingNow = (state.velX != 0.0f || state.velZ != 0.0f);

    if (waitTime > 0.0f) {
        waitTime -= dt;
        if (waitTime <= 0.0f) {
            if (isRandomPatrol) {
                float angle = (float)(rand() % 360) * 3.14159f / 180.0f;
                float dist = (float)(rand() % 100) / 100.0f * patrolRadius;
                float tx = homeX + cos(angle) * dist;
                float tz = homeZ + sin(angle) * dist;
                
                bool run = (rand() % 100) < 30;
                moveTo(tx, tz, run ? RUN_SPEED : MOVE_SPEED, run ? ANIM_RUN : ANIM_WALK, ANIM_IDLE);
            } else {
                goingToB = !goingToB;
                moveTo(goingToB ? patrolBX : patrolAX, goingToB ? patrolBZ : patrolAZ, MOVE_SPEED, ANIM_WALK, ANIM_IDLE);
            }
        }
    } else if (!isMovingNow) {
        if (wasMoving) {
            waitTime = WAIT_DURATION + ((rand() % 300) / 100.0f);
            if (isRandomPatrol) {
                 int choice = rand() % 100;
                 if (choice < 60) setAnimId(ANIM_IDLE);
                 else if (choice < 90) setAnimId(ANIM_INTERACT);
                 else setAnimId(ANIM_ROLL);
            }
        } else {
            waitTime = 0.1f;
        }
    }
}
