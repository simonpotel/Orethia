#include "../../includes/entities/Whale.hpp"

Whale::Whale(int id, float x, float y, float z, float rotX, float rotY, float rotZ, float scale)
    : Entity(id, EntityType::Whale, x, y, z, rotX, rotY, rotZ, scale, 0, "Whale.glb") {}
