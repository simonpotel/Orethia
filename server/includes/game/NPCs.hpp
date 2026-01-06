#ifndef NPCS_HPP
#define NPCS_HPP

#include "game/EntityContainer.hpp"

class NPCs : public EntityContainer {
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
