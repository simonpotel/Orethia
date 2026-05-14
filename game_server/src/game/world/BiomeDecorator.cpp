#include "game/world/BiomeDecorator.hpp"
#include "game/world/Biome.hpp"
#include "game/core/Game.hpp"
#include "game/core/terrain/Noise.hpp"
#include "game/core/terrain/Types.hpp"
#include <algorithm>
#include <cmath>
#include <cstdint>
#include <exception>
#include <random>
#include <string>
#include <unordered_set>

namespace game::world {

namespace {

// paramètres partagés avec World.cpp pour coller à la géométrie du monde.
// kHexSize et kTerrainBaseY doivent rester alignés avec ceux de World.cpp.
constexpr float kHexSize           = 1.12f;
constexpr float kTerrainBaseY      = -1.0f;
constexpr float kLobbyModelsGroupY = 0.2f;
constexpr float kDecorYOffset      = 0.04f; // petit lift pour éviter le z-fight avec le sol

// fréquence du bruit qui pilote la sélection de patch :
// plus la valeur est faible, plus les zones (forêts, prairies, ...) sont étendues.
constexpr float kPatchNoiseFreq = 0.08f;

// conversion hex axial -> monde 3d (identique à World.cpp)
inline std::pair<float, float> axialToWorld(int q, int r) {
    const float x = kHexSize * std::sqrt(3.0f) * (static_cast<float>(q) + static_cast<float>(r) * 0.5f);
    const float z = kHexSize * 1.5f * static_cast<float>(r);
    return { x, z };
}

// un mesh est "décorable" si c'est de l'herbe : on exclut eau, côtes, routes
inline bool isDecorableMesh(const char* mesh) {
    if (!mesh) return false;
    const std::string name = mesh;
    if (name.find("water") != std::string::npos) return false;
    if (name.find("coast") != std::string::npos) return false;
    if (name.find("river") != std::string::npos) return false;
    if (name.find("road")  != std::string::npos) return false;
    // on garde grass et grass_sloped_low/high : la végétation pousse en pente légère
    return name.find("grass") != std::string::npos;
}

// un mesh est considéré comme de l'eau ou une côte (périmètre de l'île)
inline bool isWaterOrCoastMesh(const char* mesh) {
    if (!mesh) return true;
    const std::string name = mesh;
    return name.find("water") != std::string::npos || 
           name.find("coast") != std::string::npos || 
           name.find("river") != std::string::npos;
}

// clé axiale 64 bits pour ensembles d'exclusion
inline uint64_t axialKey(int q, int r) {
    return (static_cast<uint64_t>(static_cast<uint32_t>(q)) << 32) |
           static_cast<uint32_t>(r);
}

// tirage pondéré dans un pool d'assets
const BiomeAsset* pickWeighted(const BiomeAssetPool& pool, std::mt19937& rng) {
    if (pool.count == 0) return nullptr;
    int total = 0;
    for (std::size_t i = 0; i < pool.count; ++i) {
        total += std::max(1, pool.data[i].weight);
    }
    if (total <= 0) return &pool.data[0];
    std::uniform_int_distribution<int> dist(0, total - 1);
    int r = dist(rng);
    for (std::size_t i = 0; i < pool.count; ++i) {
        r -= std::max(1, pool.data[i].weight);
        if (r < 0) return &pool.data[i];
    }
    return &pool.data[pool.count - 1];
}

// convertit une densité (ex: 0.35 entités par tuile) en un entier via troncature + bernoulli
int sampleCount(float density, std::mt19937& rng) {
    if (density <= 0.0f) return 0;
    const int whole = static_cast<int>(density);
    const float frac = density - static_cast<float>(whole);
    int n = whole;
    if (frac > 0.0f) {
        std::uniform_real_distribution<float> d01(0.0f, 1.0f);
        if (d01(rng) < frac) n += 1;
    }
    return n;
}

// spawn "count" entités sur une tuile à partir d'un pool d'assets choisi aléatoirement
void spawnCategory(Game& game,
                   float cx, float cy, float cz,
                   const BiomeAssetPool& pool,
                   int count,
                   std::mt19937& rng) {
    if (pool.count == 0 || count <= 0) return;

    // rayon effectif de spawn à l'intérieur d'une tuile hexagonale
    const float tileSpawnRadius = kHexSize * 0.75f;
    std::uniform_real_distribution<float> rDist(0.0f, tileSpawnRadius);
    std::uniform_real_distribution<float> angDist(0.0f, 6.28318530718f);
    std::uniform_real_distribution<float> rotDist(0.0f, 6.28318530718f);
    std::uniform_real_distribution<float> scaleJitter(0.0f, 1.0f);

    for (int i = 0; i < count; ++i) {
        const BiomeAsset* asset = pickWeighted(pool, rng);
        if (!asset) continue;

        // position locale aléatoire à l'intérieur du disque de la tuile
        const float angle = angDist(rng);
        const float rad   = rDist(rng);
        const float lx    = std::cos(angle) * rad;
        const float lz    = std::sin(angle) * rad;

        // facteur d'échelle tiré dans [minScale, maxScale]
        const float s  = asset->minScale + (asset->maxScale - asset->minScale) * scaleJitter(rng);
        const float ry = rotDist(rng);

        // l'échec d'un asset (hitbox inconnue, etc.) ne doit pas tuer la génération :
        // on laisse simplement cet asset absent de la map.
        try {
            game.createStaticEntity(cx + lx, cy, cz + lz,
                                    0.0f, ry, 0.0f,
                                    s, -1, asset->model);
        } catch (const std::exception&) {
            // hitbox manquante pour ce modèle : on saute silencieusement (HitboxData à régénérer)
        }
    }
}

} // namespace

void BiomeDecorator::decorate(Game& game,
                              const std::vector<PacketMapTile>& tiles,
                              int /*mapRadius*/,
                              int mapSeed,
                              const std::vector<std::pair<int, int>>& campExclusions,
                              int campExclusionRadius) {
    if (tiles.empty()) return;

    // pré-calcule les cellules exclues (zones de camp) en axial pour un test O(1)
    std::unordered_set<uint64_t> excluded;
    excluded.reserve(campExclusions.size() * 32);
    for (const auto& c : campExclusions) {
        for (int dq = -campExclusionRadius; dq <= campExclusionRadius; ++dq) {
            const int drMin = std::max(-campExclusionRadius, -dq - campExclusionRadius);
            const int drMax = std::min(campExclusionRadius,  -dq + campExclusionRadius);
            for (int dr = drMin; dr <= drMax; ++dr) {
                excluded.insert(axialKey(c.first + dq, c.second + dr));
            }
        }
    }

    // bruit cohérent qui pilote la sélection de patch (forêt vs prairie vs rocaille...)
    // un seed dédié évite de corréler les patches au relief sous-jacent.
    terrain::NoiseModule patchNoise(mapSeed ^ 0x517cc1b7);

    // rng séquentiel pour les choix internes (count, asset, rotation, jitter).
    // démarrer à partir d'une seed dédiée garde les autres systèmes (camps, météo)
    // indépendants du décor.
    std::mt19937 rng(static_cast<uint32_t>(mapSeed) ^ 0xd5c4e7bau);

    // identifie toutes les tuiles d'eau/côte pour le calcul de distance au périmètre
    std::unordered_set<uint64_t> waterTiles;
    for (const auto& tile : tiles) {
        if (isWaterOrCoastMesh(tile.mesh)) {
            waterTiles.insert(axialKey(tile.q, tile.r));
        }
    }

    for (const auto& tile : tiles) {
        if (!isDecorableMesh(tile.mesh)) continue;

        const int q = static_cast<int>(tile.q);
        const int r = static_cast<int>(tile.r);
        if (excluded.count(axialKey(q, r)) > 0) continue;

        // vérifie la distance minimale de 2 tiles par rapport au périmètre (eau/côte)
        bool tooCloseToWater = false;
        for (int dq = -2; dq <= 2 && !tooCloseToWater; ++dq) {
            for (int dr = std::max(-2, -dq - 2); dr <= std::min(2, -dq + 2); ++dr) {
                if (waterTiles.count(axialKey(q + dq, r + dr)) > 0) {
                    tooCloseToWater = true;
                    break;
                }
            }
        }
        if (tooCloseToWater) continue;

        const BiomeDef& def = getBiomeDef(biomeFromByte(tile.biome));

        // 1. choix du patch local via fbm cohérent (zones contiguës)
        const float n = patchNoise.fbm(static_cast<float>(q) * kPatchNoiseFreq + 11.0f,
                                       static_cast<float>(r) * kPatchNoiseFreq + 47.0f,
                                       3);
        const BiomePatch* patch = selectPatch(def, n);
        if (!patch) continue;

        // 2. application des multiplicateurs globaux du biome (% par catégorie)
        const float treeD   = patch->treeDensity   * def.treeMultiplier;
        const float bushD   = patch->bushDensity   * def.bushMultiplier;
        const float flowerD = patch->flowerDensity * def.flowerMultiplier;
        const float grassD  = patch->grassDensity  * def.grassMultiplier;
        const float rockD   = patch->rockDensity   * def.rockMultiplier;
        const float propD   = patch->propDensity   * def.propMultiplier;

        // 3. position monde de la tuile
        const auto [wx, wz] = axialToWorld(q, r);
        const float wy =
            kTerrainBaseY + static_cast<float>(tile.level) * 0.5f + kDecorYOffset - kLobbyModelsGroupY;

        // 4. spawn par catégorie selon le profil du patch
        spawnCategory(game, wx, wy, wz, def.trees,   sampleCount(treeD,   rng), rng);
        spawnCategory(game, wx, wy, wz, def.bushes,  sampleCount(bushD,   rng), rng);
        spawnCategory(game, wx, wy, wz, def.flowers, sampleCount(flowerD, rng), rng);
        spawnCategory(game, wx, wy, wz, def.grass,   sampleCount(grassD,  rng), rng);
        spawnCategory(game, wx, wy, wz, def.rocks,   sampleCount(rockD,   rng), rng);
        spawnCategory(game, wx, wy, wz, def.props,   sampleCount(propD,   rng), rng);
    }
}

} // namespace game::world
