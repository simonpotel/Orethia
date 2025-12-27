#include "../../includes/entities/Entity.hpp"
#include <cstring>

Entity::Entity(int id, EntityType type, float x, float y, float z,
               float rotX, float rotY, float rotZ, float scale,
               int animId, const std::string& modelPath) {
    state.id = id;
    state.type = type;
    state.x = x;
    state.y = y;
    state.z = z;
    state.rotX = rotX;
    state.rotY = rotY;
    state.rotZ = rotZ;
    state.scale = scale;
    state.animId = animId;
    // initialise le buffer à zéro pour éviter les données résiduelles
    std::memset(state.modelPath, 0, sizeof(state.modelPath));
    std::strncpy(state.modelPath, modelPath.c_str(), sizeof(state.modelPath) - 1);
    // initialise les champs de vélocité/destination à zéro
    state.destX = x;
    state.destY = y;
    state.destZ = z;
    state.velX = 0.0f;
    state.velY = 0.0f;
    state.velZ = 0.0f;
}

void Entity::setPosition(float x, float y, float z) {
    if (state.x == x && state.y == y && state.z == z) return;
    state.x = x;
    state.y = y;
    state.z = z;
    if (onPositionChange) onPositionChange(this);
}

void Entity::setRotation(float rotX, float rotY, float rotZ) {
    if (state.rotX == rotX && state.rotY == rotY && state.rotZ == rotZ) return;
    state.rotX = rotX;
    state.rotY = rotY;
    state.rotZ = rotZ;
    if (onRotationChange) onRotationChange(this);
}

void Entity::setScale(float scale) {
    if (state.scale == scale) return;
    state.scale = scale;
    if (onScaleChange) onScaleChange(this);
}

void Entity::setAnimId(int animId) {
    if (state.animId == animId) return;
    state.animId = animId;
    if (onAnimChange) onAnimChange(this);
}

void Entity::setMove(float destX, float destY, float destZ, float velX, float velY, float velZ, int moveAnimId, int finalAnimId) {
    state.destX = destX;
    state.destY = destY;
    state.destZ = destZ;
    state.velX = velX;
    state.velY = velY;
    state.velZ = velZ;
    state.animId = moveAnimId;
    state.finalAnimId = finalAnimId;
    if (onMoveChange) onMoveChange(this);
}

void Entity::onTick(float deltaTime) {
    // si l'entité n'a pas de vélocité, on ne fait rien
    if (state.velX == 0.0f && state.velY == 0.0f && state.velZ == 0.0f) return;

    // calcul de la nouvelle position basée sur la vélocité
    float newX = state.x + state.velX * deltaTime;
    float newY = state.y + state.velY * deltaTime;
    float newZ = state.z + state.velZ * deltaTime;

    // vérifie si on est arrivé à destination (ou si on l'a dépassée)
    float dx = state.destX - newX;
    float dy = state.destY - newY;
    float dz = state.destZ - newZ;
    float distSq = dx*dx + dy*dy + dz*dz;

    // si on est à moins de 0.1 unité de la cible, on s'arrête
    if (distSq < 0.1f) {
        setPosition(state.destX, state.destY, state.destZ);
        setMove(state.destX, state.destY, state.destZ, 0, 0, 0, state.finalAnimId, state.finalAnimId);
    } else {
        setPosition(newX, newY, newZ);
    }
}
