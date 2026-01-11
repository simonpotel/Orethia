#include "game/layers/Characters.hpp"

void CharactersLayer::initialize() {
    // adventurer npc
    addEntity<Entity>(
        -4.0f, 8.0f, 11.0f, 
        0.0f, 4.0f, 0.0f, 
        6.0f, 9, 
        "Adventurer (1).glb"
    );
}
