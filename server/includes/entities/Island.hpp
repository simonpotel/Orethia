#ifndef ISLAND_HPP
#define ISLAND_HPP

#include "../game/Entity.hpp"

class Island : public Entity {
public:
    Island(int id, float x, float y, float z, float rotX, float rotY, float rotZ, float scale, int animId = -1)
        : Entity(id, EntityType::Island, x, y, z, rotX, rotY, rotZ, scale, animId, "Island.glb") {}
};

#endif
