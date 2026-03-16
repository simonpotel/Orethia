#include "game/entities/Troop.hpp"
#include "game/assets/ModelBounds.hpp"
#include <cmath>
#include <cstdlib>

Troop::Troop(int id, float x, float y, float z,
             const std::string& modelPath, TroopType type,
             int price, int hp, int damage, float hitSpeed,
             float buildTime, float walkSpeed, float range,
             float scale)
    : Entity(id, x, y, z, 0.0f, 0.0f, 0.0f, scale, 0, modelPath),
      troopType(type), price(price), hp(hp), maxHp(hp),
      damage(damage), hitSpeed(hitSpeed), buildTime(buildTime),
      walkSpeed(walkSpeed), range(range) {
    spawnX = x;
    spawnZ = z;
    waitTime = 0.5f + ((rand() % 200) / 100.0f);
    
    const ModelBounds* bounds = ModelBoundsDB::getBounds(modelPath);
    state.collision = bounds->collision;
    state.bbHalfX = bounds->bbHalfX * scale;
    state.bbHalfZ = bounds->bbHalfZ;
}

void Troop::setHp(int value) {
    hp = value;
    if (hp < 0) hp = 0;
    if (hp > maxHp) hp = maxHp;
}

void Troop::setDamage(int value) {
    damage = value;
    if (damage < 0) damage = 0;
}

void Troop::setHitSpeed(float value) {
    hitSpeed = value;
    if (hitSpeed < 0.0f) hitSpeed = 0.0f;
}

void Troop::setWalkSpeed(float value) {
    walkSpeed = value;
    if (walkSpeed < 0.0f) walkSpeed = 0.0f;
}

void Troop::setRange(float value) {
    range = value;
    if (range < 0.0f) range = 0.0f;
}

// patrouille autour du point de spawn
void Troop::onTick(float dt) {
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
            moveTo(tx, tz, walkSpeed, getAnimRun(), getAnimIdle());
        }
    } else if (!isMovingNow) {
        if (wasMoving) {
            waitTime = WAIT_DURATION + ((rand() % 300) / 100.0f);
            setAnimId(getAnimIdle());
        } else {
            waitTime = 0.5f;
        }
    }
}
