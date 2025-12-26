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
}
