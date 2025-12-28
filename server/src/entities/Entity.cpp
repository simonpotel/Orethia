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
    state.destX = x;
    state.destY = y;
    state.destZ = z;
    state.velX = 0.0f;
    state.velY = 0.0f;
    state.velZ = 0.0f;
    state.finalAnimId = animId;
    // copie le chemin du modèle
    std::memset(state.modelPath, 0, sizeof(state.modelPath));
    std::strncpy(state.modelPath, modelPath.c_str(), sizeof(state.modelPath) - 1);
}

void Entity::setPosition(float x, float y, float z) {
    if (state.x == x && state.y == y && state.z == z) return;
    state.x = x;
    state.y = y;
    state.z = z;
}

void Entity::setRotation(float rotX, float rotY, float rotZ) {
    if (state.rotX == rotX && state.rotY == rotY && state.rotZ == rotZ) return;
    state.rotX = rotX;
    state.rotY = rotY;
    state.rotZ = rotZ;
    state.rotX = rotX;
    state.rotY = rotY;
    state.rotZ = rotZ;
}

void Entity::setScale(float scale) {
    if (state.scale == scale) return;
    state.scale = scale;
    state.scale = scale;
}

void Entity::setAnimId(int animId) {
    if (state.animId == animId) return;
    state.animId = animId;
    state.animId = animId;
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
    state.finalAnimId = finalAnimId;
    if (onMove) onMove(this);
}

void Entity::onTick(float) {
    // implémentation par défaut vide, les sous-classes overrident
}
