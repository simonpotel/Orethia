#ifndef CAMPFIRE_HPP
#define CAMPFIRE_HPP

#include "Entity.hpp"

class CampFire : public Entity {
public:
    CampFire(int id, float x, float y, float z, float rotX, float rotY, float rotZ, float scale);
};

#endif
