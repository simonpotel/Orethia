#include "../../includes/entities/House.hpp"

House::House(int id, float x, float y, float z, float rotX, float rotY, float rotZ, float scale)
    : Entity(id, EntityType::House, x, y, z, rotX, rotY, rotZ, scale, 0, "House.glb") {}
