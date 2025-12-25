#include "../../includes/entities/Dock.hpp"

Dock::Dock(int id, float x, float y, float z, float rotX, float rotY, float rotZ, float scale)
    : Entity(id, EntityType::Dock, x, y, z, rotX, rotY, rotZ, scale, 0, "Dock.glb") {}
