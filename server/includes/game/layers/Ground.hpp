#ifndef GROUND_LAYER_HPP
#define GROUND_LAYER_HPP

#include "game/EntityContainer.hpp"

// layer pour le sol/terrain de base
class GroundLayer : public EntityContainer {
public:
    void initialize() override;
};

#endif
