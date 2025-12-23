#ifndef GRASS_HPP
#define GRASS_HPP

#include "Entity.hpp"

class Grass : public Entity {
public:
    Grass(int id, float x, float y, float z, float rotY, int animId = 0);
};

#endif
