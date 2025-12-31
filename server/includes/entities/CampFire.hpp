#ifndef CAMPFIRE_HPP
#define CAMPFIRE_HPP

#include "../game/Entity.hpp"

class CampFire : public Entity {
public:
    CampFire(int id, float x, float y, float z, float rotX, float rotY, float rotZ, float scale, int animId = -1)
        : Entity(id, EntityType::CampFire_Space, x, y, z, rotX, rotY, rotZ, scale, animId, "Camp fire.glb") {}
};

#endif
