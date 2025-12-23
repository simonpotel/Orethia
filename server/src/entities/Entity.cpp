#include "../../includes/entities/Entity.hpp"
#include "../../includes/entities/Tree.hpp"
#include "../../includes/entities/Horse.hpp"
#include "../../includes/entities/PinkFlowerCorail.hpp"
#include "../../includes/entities/BlueFlowers.hpp"
#include "../../includes/entities/Grass.hpp"

std::unique_ptr<Entity> Entity::create(int id, EntityType type, float x, float y, float z, float rotY, int animId) {
    if (type == EntityType::TREE) {
        return std::make_unique<Tree>(id, x, y, z, rotY);
    } else if (type == EntityType::HORSE) {
        return std::make_unique<Horse>(id, x, y, z, rotY, animId);
    } else if (type == EntityType::PINK_FLOWER_CORAIL) {
        return std::make_unique<PinkFlowerCorail>(id, x, y, z, rotY, animId);
    } else if (type == EntityType::BLUE_FLOWERS) {
        return std::make_unique<BlueFlowers>(id, x, y, z, rotY, animId);
    } else if (type == EntityType::GRASS) {
        return std::make_unique<Grass>(id, x, y, z, rotY, animId);
    }
    return std::make_unique<Entity>(id, type, x, y, z, rotY, 1.0f, animId, "");
}

Entity::Entity(int id, EntityType type, float x, float y, float z, float rotY, float scale, int animId, const std::string& modelPath) {
    state.id = id;
    state.type = type;
    state.x = x;
    state.y = y;
    state.z = z;
    state.rotY = rotY;
    state.scale = scale;
    state.animId = animId;
    std::strncpy(state.modelPath, modelPath.c_str(), sizeof(state.modelPath) - 1);
    state.modelPath[sizeof(state.modelPath) - 1] = '\0';
}

EntityState Entity::getState() const {
    return state;
}
