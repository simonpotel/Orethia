#ifndef MODEL_BOUNDS_HPP
#define MODEL_BOUNDS_HPP

#include <string>
#include <unordered_map>

struct ModelBounds {
    float bbHalfX;
    float bbHalfZ;
    bool collision;
};

class ModelBoundsDB {
public:
    static const ModelBounds* getBounds(const std::string& modelPath) {
        auto it = bounds.find(modelPath);
        return it != bounds.end() ? &it->second : nullptr;
    }
    
    static bool hasCollision(const std::string& modelPath) {
        auto it = bounds.find(modelPath);
        return it != bounds.end() && it->second.collision;
    }

private:
    static const std::unordered_map<std::string, ModelBounds> bounds;
};

#endif
