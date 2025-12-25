#include "../../includes/entities/CampFire.hpp"

CampFire::CampFire(int id, float x, float y, float z, float rotX, float rotY, float rotZ, float scale)
    : Entity(id, EntityType::CampFire, x, y, z, rotX, rotY, rotZ, scale, 0, "Camp fire.glb") {}
