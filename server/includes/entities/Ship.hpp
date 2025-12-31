#ifndef SHIP_HPP
#define SHIP_HPP

#include "../game/Entity.hpp"

class Ship : public Entity {
public:
    Ship(int id, float x, float y, float z, float rotX, float rotY, float rotZ, float scale, int animId = -1)
        : Entity(id, EntityType::Ship, x, y, z, rotX, rotY, rotZ, scale, animId, "Ship.glb") {}
};

#endif
