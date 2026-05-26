#include "game/entities/Entity.hpp"
#include "game/collision/HitboxData.hpp"
#include <cstring>
#include <cmath>

Entity::Entity(int id, float x, float y, float z,
               float rotX, float rotY, float rotZ, float scale,
               int animId, const std::string& modelPath) {
    state.id = id;
    state.x = x;
    state.y = y;
    state.z = z;
    state.rotX = rotX;
    state.rotY = rotY;
    state.rotZ = rotZ;
    state.scale = scale;
    state.animId = animId;
    state.destX = x;
    state.destY = y;
    state.destZ = z;
    state.velX = 0.0f;
    state.velY = 0.0f;
    state.velZ = 0.0f;
    state.finalAnimId = animId;
    std::memset(state.modelPath, 0, sizeof(state.modelPath));
    std::strncpy(state.modelPath, modelPath.c_str(), sizeof(state.modelPath) - 1);
    state.collision = false;
    state.bbHalfX = 0.0f;
    state.bbHalfY = 0.0f;
    state.bbHalfZ = 0.0f;

    try {
        int targetAnim = (animId < 0) ? 0 : animId;
        const AnimHitbox& hb = getHitbox(modelPath, targetAnim);
        state.bbHalfX = hb.halfX * state.scale;
        state.bbHalfY = hb.halfY * state.scale;
        state.bbHalfZ = hb.halfZ * state.scale;
    } catch (...) {
        // pas de fallback si absent de hitbox data
    }
}

void Entity::setPosition(float x, float y, float z) {
    if (state.x == x && state.y == y && state.z == z) return;
    state.x = x;
    state.y = y;
    state.z = z;
    if (onMove) onMove(this);
}

void Entity::setRotation(float rotX, float rotY, float rotZ) {
    if (state.rotX == rotX && state.rotY == rotY && state.rotZ == rotZ) return;
    state.rotX = rotX;
    state.rotY = rotY;
    state.rotZ = rotZ;
    if (onMove) onMove(this);
}

void Entity::setScale(float scale) {
    if (state.scale == scale) return;
    state.scale = scale;
    if (onMove) onMove(this);
}

void Entity::setAnimId(int animId) {
    if (state.animId == animId) return;
    state.animId = animId;
    
    // met à jour la hitbox depuis hitbox data
    try {
        int targetAnim = (animId < 0) ? 0 : animId;
        const AnimHitbox& hb = getHitbox(state.modelPath, targetAnim);
        state.bbHalfX = hb.halfX * state.scale;
        state.bbHalfY = hb.halfY * state.scale;
        state.bbHalfZ = hb.halfZ * state.scale;
    } catch (...) {}

    if (onAnimChange) onAnimChange(this);
    if (onMove) onMove(this);
}

void Entity::setMove(float destX, float destY, float destZ, 
                     float velX, float velY, float velZ, 
                     int moveAnimId, int finalAnimId) {
    state.destX = destX;
    state.destY = destY;
    state.destZ = destZ;
    state.velX = velX;
    state.velY = velY;
    state.velZ = velZ;
    state.animId = moveAnimId;
    state.finalAnimId = finalAnimId;
    if (onMove) onMove(this);
}

void Entity::onTick(float dt) {
    if (state.velX == 0.0f && state.velY == 0.0f && state.velZ == 0.0f) return;

    const float remainingX = state.destX - state.x;
    const float remainingY = state.destY - state.y;
    const float remainingZ = state.destZ - state.z;
    const float stepX = state.velX * dt;
    const float stepY = state.velY * dt;
    const float stepZ = state.velZ * dt;
    const float remainingSq = remainingX * remainingX + remainingY * remainingY + remainingZ * remainingZ;
    const float stepSq = stepX * stepX + stepY * stepY + stepZ * stepZ;

    if (stepSq >= remainingSq) {
        stopMovement();
        return;
    }

    state.x += state.velX * dt;
    state.y += state.velY * dt;
    state.z += state.velZ * dt;
    if (onMove) onMove(this);

    if (hasArrived()) {
        stopMovement();
    }
}

void Entity::moveTo(float destX, float destZ, float speed, int moveAnimId, int finalAnimId) {
    float dx = destX - state.x;
    float dz = destZ - state.z;
    float dist = std::sqrt(dx * dx + dz * dz);
    
    if (dist < 0.1f) {
        stopMovement();
        return;
    }
    
    float vX = (dx / dist) * speed;
    float vZ = (dz / dist) * speed;
    float angle = std::atan2(dx, dz);
    
    setRotation(0.0f, angle, 0.0f);
    setMove(destX, state.y, destZ, vX, 0.0f, vZ, moveAnimId, finalAnimId);
}

bool Entity::hasArrived() const {
    float dx = state.destX - state.x;
    float dy = state.destY - state.y;
    float dz = state.destZ - state.z;
    return (dx * dx + dy * dy + dz * dz) < 0.25f;
}

void Entity::stopMovement() {
    state.x = state.destX;
    state.y = state.destY;
    state.z = state.destZ;
    state.velX = 0.0f;
    state.velY = 0.0f;
    state.velZ = 0.0f;
    state.animId = state.finalAnimId;
    if (onMove) onMove(this);
}

void Entity::freezeAt(float x, float y, float z) {
    state.x = x;
    state.y = y;
    state.z = z;
    state.destX = x;
    state.destY = y;
    state.destZ = z;
    state.velX = 0.0f;
    state.velY = 0.0f;
    state.velZ = 0.0f;
    state.animId = state.finalAnimId;
    if (onMove) onMove(this);
}

void Entity::triggerEffect(int effectId, float duration) {
    if (effectCallback) {
        effectCallback(state.id, effectId, state.x, state.y, state.z, duration);
    }
}
