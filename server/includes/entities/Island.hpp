#ifndef ISLAND_HPP
#define ISLAND_HPP

#include "Entity.hpp"

class Island : public Entity {
public:
    Island(int id, float x, float y, float z, float rotX, float rotY, float rotZ, float scale);
};

#endif
