#include "game/NPCs.hpp"
#include <cmath>
#include <cstdlib>

void NPCs::initialize() {
    // positions des îles pour spawner les fighters
    float islandPositions[6][3] = {
        {61.5f, 0.0f, 0.0f},
        {-70.0f, 0.0f, -50.0f},
        {20.0f, 0.0f, 85.0f},
        {-90.0f, 0.0f, 30.0f},
        {100.0f, 0.0f, -100.0f},
        {-20.0f, 0.0f, -110.0f}
    };
    
    // génère 5 fighters par île
    for (int island = 0; island < 6; island++) {
        float islandX = islandPositions[island][0];
        float islandZ = islandPositions[island][2];
        
        for (int i = 0; i < 5; i++) {
            float angle = (float)(rand() % 360) * 3.14159f / 180.0f;
            float dist = 25.0f + (rand() % 150) / 10.0f; 
            float x = islandX + dist * std::cos(angle);
            float z = islandZ + dist * std::sin(angle);
            float rotY = (float)(rand() % 360) * 3.14159f / 180.0f;
            addEntity<Fighter>(x, 2.0f, z, 0.0f, rotY, 0.0f, 1.0f);
        }
    }
    
    // génère 15 chevaux
    for (int i = 0; i < 15; i++) {
        float angle = (float)(rand() % 360) * 3.14159f / 180.0f;
        float dist = 3.0f + (rand() % 100) / 10.0f;
        float x = dist * std::cos(angle);
        float z = dist * std::sin(angle);
        float rotY = (float)(rand() % 360) * 3.14159f / 180.0f;
        addEntity<Horse>(x, 0.0f, z, 0.0f, rotY, 0.0f, 1.0f);
    }
}
