#include "game/Terrain.hpp"
#include <cmath>
#include <cstdlib>

void Terrain::initialize() {
    // bâtiments et structures principales
    addEntity<House>(0.0f, 0.0f, 11.0f, 0.0f, 11.5f, 0.0f, 200.0f);
    addEntity<CampFire>(-2.0f, 0.0f, 0.0f, 0.0f, -22.9f, 0.0f, 0.035f);
    addEntity<Ship>(1.0f, -0.3f, -36.5f, 0.0f, 0.0f, 0.0f, 300.0f);
    addEntity<Bridge>(22.0f, 5.0f, -1.0f, 0.0f, 0.0f, 0.0f, 400.0f);
    
    // créatures marines statiques
    addEntity<Whale>(-31.0f, 0.0f, -27.0f, -146.9f, 0.0f, 0.0f, 300.0f);
    addEntity<Shark>(24.5f, 0.0f, -30.5f, -103.1f, 0.0f, 0.0f, 200.0f);
    
    // îles
    addEntity<Island>(61.5f, 0.0f, 0.0f, 0.0f, 0.0f, 0.0f, 0.40f);
    addEntity<Island>(-70.0f, 0.0f, -50.0f, 0.0f, 45.0f, 0.0f, 0.35f);
    addEntity<Island>(20.0f, 0.0f, 85.0f, 0.0f, -30.0f, 0.0f, 0.45f);
    addEntity<Island>(-90.0f, 0.0f, 30.0f, 0.0f, 120.0f, 0.0f, 0.30f);
    addEntity<Island>(100.0f, 0.0f, -100.0f, 0.0f, 0.0f, 0.0f, 0.50f);
    addEntity<Island>(-20.0f, 0.0f, -110.0f, 0.0f, -15.0f, 0.0f, 0.40f);
    
    // génération des fleurs
    int flowersToSpawn = 100;
    float grassBaseRadius = 20.0f * 0.92f;
    
    for (int i = 0; i < flowersToSpawn; i++) {
        float angle = (float)(rand() % 3600) / 10.0f * (3.14159f / 180.0f);
        float variation = std::sin(angle * 6.0f) * 0.03f + std::cos(angle * 9.0f) * 0.018f;
        float maxRadius = grassBaseRadius * (1.0f + variation);
        float dist = ((float)(rand() % 1000) / 1000.0f) * (maxRadius - 0.5f);
        
        float x = dist * cos(angle);
        float z = dist * sin(angle);
        
        // évite la zone du feu de camp
        if (std::sqrt((x + 2.0f) * (x + 2.0f) + z * z) < 2.0f) {
            i--;
            continue;
        }

        float rotY = (float)(rand() % 360);
        addEntity<PinkFlowerCorail>(x, 0.0f, z, 0.0f, rotY, 0.0f, 0.4f);
    }
}
