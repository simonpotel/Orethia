#ifndef BASIC_HPP
#define BASIC_HPP

#include "game/camps/Camp.hpp"
#include <functional>

// camp de base 
class Basic : public Camp {
public:
    using EntityCreator = std::function<Entity*(float, float, float, float, float, float, float, int, const std::string&)>;

    bool spawnDecorations;
    Basic(float x, float y, float z, bool withDecorations = true);
    
    // crée tous les éléments statiques du camp
    void setup(EntityCreator createEntity, std::function<void(Entity*)> onMove);
    
    void onInteract(int actionType, int troopType = 0) override;
};

#endif
