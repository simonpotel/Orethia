#ifndef HORSE_HPP
#define HORSE_HPP

#include "Entity.hpp"

class Horse : public Entity {
public:
    Horse(int id, float x, float y, float z, float rotY, int animId = 0);
};

#endif
