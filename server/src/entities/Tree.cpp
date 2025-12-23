#include "../../includes/entities/Tree.hpp"

Tree::Tree(int id, float x, float y, float z, float rotY, int animId) 
    : Entity(id, EntityType::TREE, x, y, z, rotY, 0.005f, animId, "Tree.glb") {
}
