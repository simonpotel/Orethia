#ifndef WHALE_HPP
#define WHALE_HPP

#include "../game/Entity.hpp"

class Whale : public Entity {
public:
    Whale(int id, float x, float y, float z, float rotX, float rotY, float rotZ, float scale, int animId = -1)
        : Entity(id, EntityType::Whale, x, y, z, rotX, rotY, rotZ, scale, animId, "Whale.glb") {}
};

#endif
