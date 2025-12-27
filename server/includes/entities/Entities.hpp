#ifndef ENTITIES_HPP
#define ENTITIES_HPP

#include <map>
#include <memory>
#include "Entity.hpp"
#include "House.hpp"
#include "Whale.hpp"
#include "CampFire.hpp"
#include "Ship.hpp"
#include "Island.hpp"
#include "Shark.hpp"
#include "Dock.hpp"
#include "Bridge.hpp"
#include "Horse.hpp"
#include "Fighter.hpp"
#include "PinkFlowerCorail.hpp"

using EntityMap = std::map<int, std::unique_ptr<Entity>>;

#endif
