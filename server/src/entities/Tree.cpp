#include "../../includes/entities/Tree.hpp"

Tree::Tree(int id, float x, float y, float z, float rotY, int animId) 
    : Entity(id, EntityType::TREE, x, y, z, rotY, animId) {
}
