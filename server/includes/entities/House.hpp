#ifndef HOUSE_HPP
#define HOUSE_HPP

#include "Entity.hpp"

class House : public Entity {
public:
    House(int id, float x, float y, float z, float rotX, float rotY, float rotZ, float scale);
};

#endif
