#include "../../includes/entities/Bridge.hpp"

Bridge::Bridge(int id, float x, float y, float z, float rotX, float rotY, float rotZ, float scale)
    : Entity(id, EntityType::Bridge, x, y, z, rotX, rotY, rotZ, scale, 0, "Bridge.glb") {}
