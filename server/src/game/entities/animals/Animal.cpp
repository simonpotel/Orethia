#include "game/entities/animals/Animal.hpp"
#include "game/assets/ModelBounds.hpp"
#include <cmath>
#include <cstdlib>

Animal::Animal(int id, float x, float y, float z,
               float rotX, float rotY, float rotZ, float scale,
               int animId, const std::string& modelPath)
    : Entity(id, x, y, z, rotX, rotY, rotZ, scale, animId, modelPath) {
    homeX = x;
    homeZ = z;
    
    const ModelBounds* bounds = ModelBoundsDB::getBounds(modelPath);
    state.collision = bounds->collision;
    state.bbHalfX = bounds->bbHalfX * scale;
    state.bbHalfZ = bounds->bbHalfZ;

}

void Animal::startRandomPatrol(float centerX, float centerZ, float radius) {
    homeX = centerX;
    homeZ = centerZ;
    patrolRadius = radius;
    patrolActive = true;
    waitTime = 0.5f;
}

void Animal::onTick(float dt) {
    bool wasMoving = (state.velX != 0.0f || state.velZ != 0.0f);
    
    Entity::onTick(dt);

    bool isMovingNow = (state.velX != 0.0f || state.velZ != 0.0f);

    if (!patrolActive) return;

    if (waitTime > 0.0f) {
        waitTime -= dt;
        if (waitTime <= 0.0f) {
            float angle = (float)(rand() % 360) * 3.14159f / 180.0f;
            float dist = (float)(rand() % 100) / 100.0f * patrolRadius;
            float tx = homeX + cos(angle) * dist;
            float tz = homeZ + sin(angle) * dist;
            
            bool run = (rand() % 100) < 20;
            int moveAnim = run ? ANIM_GALLOP : ANIM_WALK;
            int idleAnim = ANIM_IDLE_HEADLOW;
            
            moveTo(tx, tz, run ? RUN_SPEED : WALK_SPEED, moveAnim, idleAnim);
        }
    } else if (!isMovingNow) {
        if (wasMoving) {
            waitTime = WAIT_DURATION + ((rand() % 500) / 100.0f);
            int choice = rand() % 100;
            if (choice < 40) setAnimId(ANIM_EATING);
            else if (choice < 60) setAnimId(ANIM_IDLE_HEADLOW);
            else if (choice < 80) setAnimId(ANIM_IDLE_2);
            else setAnimId(ANIM_IDLE_3);
        } else {
            waitTime = 0.5f;
        }
    }
}
