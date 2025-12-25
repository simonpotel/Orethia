#include "../../includes/entities/Island.hpp"

Island::Island(int id, float x, float y, float z, float rotX, float rotY, float rotZ, float scale)
    : Entity(id, EntityType::Island, x, y, z, rotX, rotY, rotZ, scale, 0, "Island.glb") {}
