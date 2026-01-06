#include "entities/npc/Fighter.hpp"
#include <cmath>
#include <cstdlib>

Fighter::Fighter(int id, float x, float y, float z, float rotX, float rotY, float rotZ, float scale, int animId)
    : Entity(id, EntityType::Fighter, x, y, z, rotX, rotY, rotZ, scale, animId, "Whale.glb") {
    // génère deux waypoints de patrol opposés (plus larges pour l'eau)
    float radius = 10.0f + (rand() % 100) / 10.0f;
    float angle = (rand() % 360) * 3.14159f / 180.0f;
    waypointA[0] = x + radius * std::cos(angle);
    waypointA[1] = z + radius * std::sin(angle);
    waypointB[0] = x - radius * std::cos(angle);
    waypointB[1] = z - radius * std::sin(angle);
    moveSpeed = 1.5f + (rand() % 20) / 10.0f;
}

void Fighter::onTick(float dt) {
    if (state.velX != 0.0f || state.velZ != 0.0f) {
        // mouvement: dead reckoning
        state.x += state.velX * dt;
        state.z += state.velZ * dt;
        // arrivé à destination?
        float dx = state.destX - state.x;
        float dz = state.destZ - state.z;
        if (dx * dx + dz * dz < 0.2f) {
            setMove(state.destX, state.destY, state.destZ, 0, 0, 0, 0, 0);
        }
    } else {
        // idle: attend puis bouge
        idleTimer += dt;
        if (idleTimer >= 3.0f) {
            idleTimer = 0.0f;
            startMove();
        }
    }
}

void Fighter::startMove() {
    float destX = targetingA ? waypointA[0] : waypointB[0];
    float destZ = targetingA ? waypointA[1] : waypointB[1];
    targetingA = !targetingA;

    float dx = destX - state.x;
    float dz = destZ - state.z;
    float dist = std::sqrt(dx * dx + dz * dz);
    if (dist < 0.1f) return;

    setRotation(0.0f, std::atan2(dx, dz), 0.0f);
    setMove(destX, state.y, destZ, (dx / dist) * moveSpeed, 0.0f, (dz / dist) * moveSpeed, 0, 0);
}
