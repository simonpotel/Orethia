#include "../../includes/entities/PinkFlowerCorail.hpp"

PinkFlowerCorail::PinkFlowerCorail(int id, float x, float y, float z, float rotY, int animId) 
    : Entity(id, EntityType::PINK_FLOWER_CORAIL, x, y, z, rotY, 0.2f, animId, "PinkFlowerCorail.glb") {
}
