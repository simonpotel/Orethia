#include "../../includes/entities/Entity.hpp"
#include "../../includes/entities/House.hpp"
#include "../../includes/entities/Whale.hpp"
#include "../../includes/entities/CampFire.hpp"
#include "../../includes/entities/Ship.hpp"
#include "../../includes/entities/Island.hpp"
#include "../../includes/entities/Shark.hpp"
#include "../../includes/entities/Dock.hpp"
#include "../../includes/entities/Bridge.hpp"
#include "../../includes/entities/Horse.hpp"

std::unique_ptr<Entity> Entity::create(int id, EntityType type, float x, float y, float z, float rotX, float rotY, float rotZ, float scale, int animId) {
    switch (type) {
        case EntityType::House: return std::make_unique<House>(id, x, y, z, rotX, rotY, rotZ, scale);
        case EntityType::Whale: return std::make_unique<Whale>(id, x, y, z, rotX, rotY, rotZ, scale);
        case EntityType::CampFire: return std::make_unique<CampFire>(id, x, y, z, rotX, rotY, rotZ, scale);
        case EntityType::Ship: return std::make_unique<Ship>(id, x, y, z, rotX, rotY, rotZ, scale);
        case EntityType::Island: return std::make_unique<Island>(id, x, y, z, rotX, rotY, rotZ, scale);
        case EntityType::Shark: return std::make_unique<Shark>(id, x, y, z, rotX, rotY, rotZ, scale);
        case EntityType::Dock: return std::make_unique<Dock>(id, x, y, z, rotX, rotY, rotZ, scale);
        case EntityType::Bridge: return std::make_unique<Bridge>(id, x, y, z, rotX, rotY, rotZ, scale);
        case EntityType::Horse: return std::make_unique<Horse>(id, x, y, z, rotX, rotY, rotZ, scale);
        default: return std::make_unique<Entity>(id, type, x, y, z, rotX, rotY, rotZ, scale, animId, "");
    }
}

Entity::Entity(int id, EntityType type, float x, float y, float z, float rotX, float rotY, float rotZ, float scale, int animId, const std::string& modelPath) {
    state.id = id;
    state.type = type;
    state.x = x;
    state.y = y;
    state.z = z;
    state.rotX = rotX;
    state.rotY = rotY;
    state.rotZ = rotZ;
    state.scale = scale;
    state.animId = animId;
    std::strncpy(state.modelPath, modelPath.c_str(), sizeof(state.modelPath) - 1);
    state.modelPath[sizeof(state.modelPath) - 1] = '\0';
}

EntityState Entity::getState() const {
    return state;
}
