#ifndef SHARK_HPP
#define SHARK_HPP

#include "../game/Entity.hpp"

class Shark : public Entity {
public:
    Shark(int id, float x, float y, float z, float rotX, float rotY, float rotZ, float scale, int animId = -1)
        : Entity(id, EntityType::Shark, x, y, z, rotX, rotY, rotZ, scale, animId, "Shark.glb") {}
};

#endif
