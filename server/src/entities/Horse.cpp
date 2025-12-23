#include "../../includes/entities/Horse.hpp"

Horse::Horse(int id, float x, float y, float z, float rotY, int animId) 
    : Entity(id, EntityType::HORSE, x, y, z, rotY, 0.3f, animId, "Horse.glb") {
}
