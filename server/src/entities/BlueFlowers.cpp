#include "../../includes/entities/BlueFlowers.hpp"

BlueFlowers::BlueFlowers(int id, float x, float y, float z, float rotY, int animId) 
    : Entity(id, EntityType::BLUE_FLOWERS, x, y, z, rotY, 2.0f, animId, "BlueFlowers.glb") {
}
