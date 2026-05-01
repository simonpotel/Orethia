#include "game/camps/types/Port.hpp"
#include "game/core/Game.hpp"

namespace {
constexpr float kPortScale = 10.0f;
constexpr float kPortYOffset = 0.08f;
}

Port::Port(Game& game, float x, float y, float z, uint8_t shoreTileRotation,
           float modelX, float modelZ, float berthX, float berthZ, float dockRotationY)
    : Camp(game, "Shipping Port", x, y, z),
      shoreTileRotation(shoreTileRotation),
      modelX(modelX),
      modelZ(modelZ),
      berthX(berthX),
      berthZ(berthZ),
      dockRotationY(dockRotationY) {
}

void Port::initialize() {
    (void)shoreTileRotation;
    Entity* port = game.createStaticEntity(
        modelX,
        y + kPortYOffset,
        modelZ,
        0.0f,
        dockRotationY,
        0.0f,
        kPortScale,
        -1,
        "Shipping Port.glb"
    );
    addEntity(port);
}

void Port::onInteract(int actionType, int boatType) {
    if (actionType == 2) {
        game.spawnBoatFromPort(getCampId(), -1, boatType, true);
    }
}
