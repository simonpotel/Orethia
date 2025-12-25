#include "../../includes/entities/Shark.hpp"

Shark::Shark(int id, float x, float y, float z, float rotX, float rotY, float rotZ, float scale)
    : Entity(id, EntityType::Shark, x, y, z, rotX, rotY, rotZ, scale, 0, "Shark.glb") {}
