#ifndef HOUSE_HPP
#define HOUSE_HPP

#include "../game/Entity.hpp"

class House : public Entity {
public:
    House(int id, float x, float y, float z, float rotX, float rotY, float rotZ, float scale, int animId = -1)
        : Entity(id, EntityType::House, x, y, z, rotX, rotY, rotZ, scale, animId, "House.glb") {}
};

#endif
