#include "game/core/World.hpp"
#include "game/core/Game.hpp"
#include "game/camps/types/Basic.hpp"
#include <cmath>
#include <random>

void World::loadDefault(Game& game) {
    // Camps générés procéduralement par session, sans décor statique legacy.
    std::mt19937 rng(static_cast<uint32_t>(game.getMapSeed()));
    std::uniform_real_distribution<float> jitter(-10.0f, 10.0f);
    std::uniform_real_distribution<float> baseRot(0.0f, 2.0f * 3.14159265359f);

    const int campCount = 5;
    const float ringRadius = 120.0f;
    const float y = 8.0f;
    const float rot = baseRot(rng);

    for (int i = 0; i < campCount; i++) {
        const float a = rot + (2.0f * 3.14159265359f * static_cast<float>(i) / static_cast<float>(campCount));
        const float x = std::cos(a) * ringRadius + jitter(rng);
        const float z = std::sin(a) * ringRadius + jitter(rng);
        game.addCampTyped<Basic>(x, y, z);
    }
}

void World::loadFromFile(Game& game, const std::string& path) {
    (void)path;
    loadDefault(game);
}

