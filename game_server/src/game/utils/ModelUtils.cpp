#include "game/utils/ModelUtils.hpp"

namespace {
bool modelContains(const std::string& model, const char* needle) {
    return model.find(needle) != std::string::npos;
}
}

namespace game::model {

bool isTerrainTileModel(const std::string& modelPath) {
    return modelContains(modelPath, "/tiles/");
}

bool modelIsWaterLike(const std::string& modelPath) {
    return modelContains(modelPath, "water") ||
           modelContains(modelPath, "coast") ||
           modelContains(modelPath, "river");
}

bool modelIsSlopeLike(const std::string& modelPath) {
    return modelContains(modelPath, "sloped");
}

bool getApproxStaticCollisionBounds(const std::string& modelPath, float scale, float& halfX, float& halfY, float& halfZ) {
    if (modelContains(modelPath, "/buildings/")) {
        halfX = 0.58f * scale;
        halfY = 0.75f * scale;
        halfZ = 0.58f * scale;
        return true;
    }

    if ((modelContains(modelPath, "/decoration/nature/tree") || modelContains(modelPath, "Tree")) &&
        !modelContains(modelPath, "Firewood") &&
        !modelContains(modelPath, "Log")) {
        halfX = 0.28f * scale;
        halfY = 1.00f * scale;
        halfZ = 0.28f * scale;
        return true;
    }

    if (modelContains(modelPath, "/decoration/props/") ||
        modelContains(modelPath, "Rock") ||
        modelContains(modelPath, "Rocks") ||
        modelContains(modelPath, "Stump")) {
        halfX = 0.35f * scale;
        halfY = 0.45f * scale;
        halfZ = 0.35f * scale;
        return true;
    }

    return false;
}

const char* boatModelForType(int boatType) {
    switch (boatType) {
        case 0: return "destroyer_boat.glb";
        case 1: return "frigates_boat.glb";
        case 2: return "transports_boat.glb";
        default: return nullptr;
    }
}

}
