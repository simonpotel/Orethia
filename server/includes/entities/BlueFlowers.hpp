#ifndef BLUE_FLOWERS_HPP
#define BLUE_FLOWERS_HPP

#include "Entity.hpp"

class BlueFlowers : public Entity {
public:
    BlueFlowers(int id, float x, float y, float z, float rotY, int animId = 0);
};

#endif
