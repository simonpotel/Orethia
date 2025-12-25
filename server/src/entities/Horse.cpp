#include "../../includes/entities/Horse.hpp"

Horse::Horse(int id, float x, float y, float z, float rotX, float rotY, float rotZ, float scale)
    : Entity(id, EntityType::Horse, x, y, z, rotX, rotY, rotZ, scale, 0, "Horse.glb") {}
