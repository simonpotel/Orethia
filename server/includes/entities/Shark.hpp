#ifndef SHARK_HPP
#define SHARK_HPP

#include "Entity.hpp"

class Shark : public Entity {
public:
    Shark(int id, float x, float y, float z, float rotX, float rotY, float rotZ, float scale);
};

#endif
