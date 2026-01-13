#ifndef CAMP_TYPE_1_HPP
#define CAMP_TYPE_1_HPP

#include "game/entities/Camp.hpp"
#include "game/entities/Character.hpp"
#include <functional>

class Seasonic : public Camp {
public:
    using EntityCreator = std::function<Entity*(float, float, float, float, float, float, float, int, const std::string&)>;
    using CharacterCreator = std::function<Character*(float, float, float, float, float, float, float, int, const std::string&)>;

    Seasonic(float x, float y, float z);
    void setup(EntityCreator createEntity, CharacterCreator createCharacter, std::function<void(Entity*)> onMove);
};

#endif
