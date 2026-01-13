#include "game/entities/camps/Seasonic.hpp"
#include <cstdlib>

Seasonic::Seasonic(float x, float y, float z) : Camp("Seasonic Camp", x, y, z) {
}

void Seasonic::setup(EntityCreator createEntity, CharacterCreator createCharacter, std::function<void(Entity*)> onMove) {
    addEntity(createEntity(x - 13.0f, y + 2.0f, z + 7.0f, 0.0f, 0.0f, 0.0f, 4.0f, 0, "Campfire (1).glb"));
    addEntity(createEntity(x + 17.5f, y + 0.2f, z + 4.5f, 0.0f, -1.0f, 0.0f, 1.3f, 0, "Tent.glb"));
    addEntity(createEntity(x - 2.5f, y + 0.1f, z + 5.0f, 0.0f, 0.0f, 0.0f, 8.0f, 0, "Rocks.glb"));
    addEntity(createEntity(x - 15.5f, y + 0.1f, z + 16.0f, 0.0f, -1.6f, 0.0f, 10.9f, 0, "Rocks.glb"));
    addEntity(createEntity(x - 11.5f, y + 0.1f, z - 5.0f, 0.0f, -3.2f, 0.0f, 9.4f, 0, "Rocks.glb"));
    addEntity(createEntity(x + 12.0f, y + 0.1f, z - 7.5f, 0.0f, -1.2f, 0.0f, 8.0f, 0, "Rocks.glb"));
    addEntity(createEntity(x - 24.0f, y, z + 9.0f, 0.0f, 0.0f, 0.0f, 6.0f, 0, "Wood Log with Moss.glb"));
    addEntity(createEntity(x - 5.5f, y, z - 4.5f, 0.0f, 0.0f, 0.0f, 0.1f, 0, "Tree.glb"));
    addEntity(createEntity(x + 0.0f, y + 0.2f, z + 1.5f, 0.0f, 0.0f, 0.0f, 1.0f, 0, "Flower Group.glb"));
    addEntity(createEntity(x - 6.5f, y + 0.2f, z + 17.0f, 0.0f, 0.0f, 0.0f, 1.3f, 0, "Flower Group.glb"));
    addEntity(createEntity(x + 21.0f, y + 0.2f, z + 14.5f, 0.0f, 0.2f, 0.0f, 1.4f, 0, "Flower Group.glb"));
    addEntity(createEntity(x - 1.5f, y + 0.3f, z - 4.0f, 0.0f, 0.0f, 0.0f, 10.0f, 0, "Mushroom (1).glb"));

    for (int i = 0; i < 5; ++i) {
        float ox = (float)(rand() % 30) - 15.0f;
        float oz = (float)(rand() % 30) - 15.0f;
        
        auto* character = createCharacter(x + ox, y, z + oz, 0.0f, (float)(rand() % 360), 0.0f, 6.0f, 4, "Adventurer (1).glb");
        
        character->startRandomPatrol(x, z, 25.0f);
        character->setOnMove(onMove);
        addEntity(character);
    }
}
