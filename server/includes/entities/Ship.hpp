#ifndef SHIP_HPP
#define SHIP_HPP

#include "Entity.hpp"

class Ship : public Entity {
public:
    Ship(int id, float x, float y, float z, float rotX, float rotY, float rotZ, float scale);
};

#endif
