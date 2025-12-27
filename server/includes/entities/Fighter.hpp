#ifndef FIGHTER_HPP
#define FIGHTER_HPP

#include "Entity.hpp"
#include <cmath>
#include <cstdlib>

class Fighter : public Entity {
private:
    // patrol waypoints
    float waypointA[2];
    float waypointB[2];
    bool targetingA = true;
    float idleTimer = 0.0f;
    float moveSpeed = 1.5f;

public:
    Fighter(int id, float x, float y, float z, float rotX, float rotY, float rotZ, float scale, int animId = 0)
        : Entity(id, EntityType::Fighter, x, y, z, rotX, rotY, rotZ, scale, animId, "Whale.glb") {
        // génère deux waypoints de patrol aléatoires (plus larges pour l'eau)
        float radius = 10.0f + (rand() % 100) / 10.0f; // rayon entre 10 et 20
        float angle = (rand() % 360) * 3.14159f / 180.0f;
        waypointA[0] = x + radius * std::cos(angle);
        waypointA[1] = z + radius * std::sin(angle);
        waypointB[0] = x - radius * std::cos(angle);
        waypointB[1] = z - radius * std::sin(angle);
        moveSpeed = 1.5f + (rand() % 20) / 10.0f; // vitesse entre 1.5 et 3.5
    }

    void onTick(float dt) override {
        if (isMoving()) {
            updateMovement(dt);
        } else {
            updateIdle(dt);
        }
    }

private:
    bool isMoving() const {
        return state.velX != 0.0f || state.velZ != 0.0f;
    }

    void updateMovement(float dt) {
        // dead reckoning: avance selon vélocité
        state.x += state.velX * dt;
        state.z += state.velZ * dt;

        // vérifie si arrivé à destination
        float dx = state.destX - state.x;
        float dz = state.destZ - state.z;
        if (dx * dx + dz * dz < 0.2f) {
            stopMovement();
        }
    }

    void updateIdle(float dt) {
        idleTimer += dt;
        if (idleTimer >= 3.0f) { 
            idleTimer = 0.0f;
            moveToNextWaypoint();
        }
    }

    void stopMovement() {
        state.x = state.destX;
        state.z = state.destZ;
        state.velX = 0;
        state.velZ = 0;
        state.animId = 0; 
    }

    void moveToNextWaypoint() {
        float destX = targetingA ? waypointA[0] : waypointB[0];
        float destZ = targetingA ? waypointA[1] : waypointB[1];
        targetingA = !targetingA;

        float dx = destX - state.x;
        float dz = destZ - state.z;
        float dist = std::sqrt(dx * dx + dz * dz);
        if (dist < 0.1f) return;

        float velX = (dx / dist) * moveSpeed;
        float velZ = (dz / dist) * moveSpeed;

        setRotation(0.0f, std::atan2(dx, dz), 0.0f);
        setMove(destX, state.y, destZ, velX, 0.0f, velZ, 0, 0); 
    }
};

#endif
