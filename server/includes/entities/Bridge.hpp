#ifndef BRIDGE_HPP
#define BRIDGE_HPP

#include "../game/Entity.hpp"

class Bridge : public Entity {
public:
    Bridge(int id, float x, float y, float z, float rotX, float rotY, float rotZ, float scale, int animId = -1)
        : Entity(id, EntityType::Bridge, x, y, z, rotX, rotY, rotZ, scale, animId, "Bridge.glb") {}
};

#endif
