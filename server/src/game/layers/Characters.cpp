#include "game/layers/Characters.hpp"
#include "game/entities/Adventurer.hpp"

void CharactersLayer::initialize() {
    // adventurer NPC qui patrouille
    int id = addEntity<Adventurer>(
        -4.0f, 8.0f, 11.0f, 
        0.0f, 4.0f, 0.0f, 
        6.0f, 9, 
        "Adventurer (1).glb"
    );
    
    // configure la patrouille
    auto it = entities->find(id);
    if (it != entities->end()) {
        if (auto* adv = dynamic_cast<Adventurer*>(it->second.get())) {
            adv->setPatrolPoints(-4.0f, 11.0f, -4.0f, 20.0f);
        }
    }
}

