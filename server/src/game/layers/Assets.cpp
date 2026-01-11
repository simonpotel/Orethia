#include "game/layers/Assets.hpp"

void AssetsLayer::initialize() {
    // rock flat grass
    addEntity<Entity>(-1.5f, 0.0f, 1.0f, 0.0f, 0.0f, 0.0f, 50.0f, 0, "Rock Flat Grass.glb");
    
    // campfire
    addEntity<Entity>(-13.0f, 10.0f, 7.0f, 0.0f, 0.0f, 0.0f, 4.0f, 0, "Campfire (1).glb");
    
    // tent
    addEntity<Entity>(17.5f, 8.2f, 4.5f, 0.0f, -1.0f, 0.0f, 1.3f, 0, "Tent.glb");
    
    // rocks
    addEntity<Entity>(-2.5f, 8.1f, 5.0f, 0.0f, 0.0f, 0.0f, 8.0f, 0, "Rocks.glb");
    addEntity<Entity>(-15.5f, 8.1f, 16.0f, 0.0f, -1.6f, 0.0f, 10.9f, 0, "Rocks.glb");
    addEntity<Entity>(-11.5f, 8.1f, -5.0f, 0.0f, -3.2f, 0.0f, 9.4f, 0, "Rocks.glb");
    addEntity<Entity>(12.0f, 8.1f, -7.5f, 0.0f, -1.2f, 0.0f, 8.0f, 0, "Rocks.glb");
    
    // wood log with moss
    addEntity<Entity>(-24.0f, 8.0f, 9.0f, 0.0f, 0.0f, 0.0f, 6.0f, 0, "Wood Log with Moss.glb");
    
    // tree
    addEntity<Entity>(-5.5f, 8.0f, -4.5f, 0.0f, 0.0f, 0.0f, 0.1f, 0, "Tree.glb");
    
    // flower groups
    addEntity<Entity>(0.0f, 8.2f, 1.5f, 0.0f, 0.0f, 0.0f, 1.0f, 0, "Flower Group.glb");
    addEntity<Entity>(-6.5f, 8.2f, 17.0f, 0.0f, 0.0f, 0.0f, 1.3f, 0, "Flower Group.glb");
    addEntity<Entity>(21.0f, 8.2f, 14.5f, 0.0f, 0.2f, 0.0f, 1.4f, 0, "Flower Group.glb");
    
    // grass
    addEntity<Entity>(0.0f, 10.0f, 0.0f, 0.0f, 0.0f, 0.0f, 10.0f, 0, "Grass (1).glb");
    
    // mushroom
    addEntity<Entity>(-1.5f, 8.3f, -4.0f, 0.0f, 0.0f, 0.0f, 10.0f, 0, "Mushroom (1).glb");
}
