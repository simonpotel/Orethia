#ifndef BASIC_HPP
#define BASIC_HPP

#include "game/camps/Camp.hpp"
#include <cstdint>
#include <functional>

class Basic : public Camp {
public:
    using EntityCreator = std::function<Entity*(float, float, float, float, float, float, float, int, const std::string&)>;

    Basic(float x, float y, float z, uint8_t centerTileRotation);

    void setup(EntityCreator createEntity, std::function<void(Entity*)> onMove);

    void onInteract(int actionType, int troopType = 0) override;

private:
    uint8_t centerTileRotation = 0;
};

#endif
