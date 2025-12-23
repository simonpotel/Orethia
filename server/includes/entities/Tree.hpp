#ifndef TREE_HPP
#define TREE_HPP

#include "Entity.hpp"

class Tree : public Entity {
public:
    Tree(int id, float x, float y, float z, float rotY, int animId = 0);
};

#endif
