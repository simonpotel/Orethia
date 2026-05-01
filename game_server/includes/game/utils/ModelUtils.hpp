#ifndef GAME_UTILS_MODEL_UTILS_HPP
#define GAME_UTILS_MODEL_UTILS_HPP

#include <string>

namespace game::model {

bool isTerrainTileModel(const std::string& modelPath);
bool modelIsWaterLike(const std::string& modelPath);
bool modelIsSlopeLike(const std::string& modelPath);
bool getApproxStaticCollisionBounds(const std::string& modelPath, float scale, float& halfX, float& halfY, float& halfZ);

// retourne le nom du modèle 3d associé à un boatType (0/1/2), nullptr si inconnu
const char* boatModelForType(int boatType);

}

#endif
