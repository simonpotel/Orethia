#ifndef CHARACTERS_LAYER_HPP
#define CHARACTERS_LAYER_HPP

#include "game/EntityContainer.hpp"

// layer pour les personnages animés (npcs, joueurs)
class CharactersLayer : public EntityContainer {
public:
    using OnMoveCallback = std::function<void(Entity*)>;
    
    void setOnMoveCallback(OnMoveCallback callback) {
        onMoveCallback = callback;
    }
    
    void initialize() override;

protected:
    void onEntityCreated(Entity* entity) override {
        if (onMoveCallback) {
            entity->setOnMove(onMoveCallback);
        }
    }

private:
    OnMoveCallback onMoveCallback;
};

#endif
