#include "../../includes/entities/Ship.hpp"

Ship::Ship(int id, float x, float y, float z, float rotX, float rotY, float rotZ, float scale)
    : Entity(id, EntityType::Ship, x, y, z, rotX, rotY, rotZ, scale, 0, "Ship.glb") {}
