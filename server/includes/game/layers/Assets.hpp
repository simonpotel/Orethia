#ifndef ASSETS_LAYER_HPP
#define ASSETS_LAYER_HPP

#include "game/EntityContainer.hpp"

// layer pour les objets décoratifs statiques
class AssetsLayer : public EntityContainer {
public:
    void initialize() override;
};

#endif
