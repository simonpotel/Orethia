#ifndef BRIDGE_HPP
#define BRIDGE_HPP

#include "Entity.hpp"

class Bridge : public Entity {
public:
    Bridge(int id, float x, float y, float z, float rotX, float rotY, float rotZ, float scale);
};

#endif
