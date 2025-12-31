#ifndef PINK_FLOWER_CORAIL_HPP
#define PINK_FLOWER_CORAIL_HPP

#include "../game/Entity.hpp"

class PinkFlowerCorail : public Entity {
public:
    PinkFlowerCorail(int id, float x, float y, float z, float rotX, float rotY, float rotZ, float scale)
        : Entity(id, EntityType::PinkFlowerCorail, x, y, z, rotX, rotY, rotZ, scale, -1, "PinkFlowerCorail.glb") {}
};

#endif
