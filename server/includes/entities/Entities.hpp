#ifndef ENTITIES_HPP
#define ENTITIES_HPP

#include <map>
#include <memory>
#include "Entity.hpp"
#include "Tree.hpp"
#include "Horse.hpp"
#include "Grass.hpp"
#include "PinkFlowerCorail.hpp"
#include "BlueFlowers.hpp"

using EntityMap = std::map<int, std::unique_ptr<Entity>>;

#endif
