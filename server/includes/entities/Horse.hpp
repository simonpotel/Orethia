#ifndef HORSE_HPP
#define HORSE_HPP

#include "Entity.hpp"

class Horse : public Entity {
public:
    Horse(int id, float x, float y, float z, float rotX, float rotY, float rotZ, float scale, int animId = -1)
        : Entity(id, EntityType::Horse, x, y, z, rotX, rotY, rotZ, scale, animId, "Horse.glb") {}
};

#endif
