#ifndef WHALE_HPP
#define WHALE_HPP

#include "Entity.hpp"

class Whale : public Entity {
public:
    Whale(int id, float x, float y, float z, float rotX, float rotY, float rotZ, float scale);
};

#endif
