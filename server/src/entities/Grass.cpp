#include "../../includes/entities/Grass.hpp"

Grass::Grass(int id, float x, float y, float z, float rotY, int animId) 
    : Entity(id, EntityType::GRASS, x, y, z, rotY, 1.0f, animId, "Grass.glb") {
}
