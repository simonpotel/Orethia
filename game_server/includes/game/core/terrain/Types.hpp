#ifndef TERRAIN_TYPES_HPP
#define TERRAIN_TYPES_HPP

#include <cstdint>
#include <cstdlib>
#include <cstring>
#include <array>
#include <vector>
#include <cmath>
#include <random>
#include <bitset>

// système de coordonnées axiales (q, r) pour la grille hexagonale
struct AxialCell {
    int q; // coordonnée diagonale q
    int r; // coordonnée verticale r
};

// les six directions unitaires pour naviguer entre voisins hex
static const AxialCell kAxialDirs[6] = {
    { 1, -1 }, { 1, 0 }, { 0, 1 }, { -1, 1 }, { -1, 0 }, { 0, -1 }
};

// calcul de la distance de manhattan sur une grille hex
inline int hexDist(int q, int r) {
    return (std::abs(q) + std::abs(r) + std::abs(-q - r)) / 2;
}

// construit une liste de toutes les cellules dans un rayon n
inline std::vector<AxialCell> makeAxialCoords(int radius) {
    std::vector<AxialCell> out;
    out.reserve((radius * 2 + 1) * (radius * 2 + 1)); // pré-allocation pour perf
    for (int q = -radius; q <= radius; q++) {
        // bornes r dépendantes de q pour garder une forme d'hexagone
        const int rMin = std::max(-radius, -q - radius);
        const int rMax = std::min(radius,  -q + radius);
        for (int r = rMin; r <= rMax; r++) out.push_back({ q, r });
    }
    return out;
}

namespace terrain {

// types de jonctions entre les bords des tuiles pour le wfc
enum EdgeType : uint8_t {
    EDGE_GRASS = 0, // herbe simple
    EDGE_WATER,     // eau profonde
    EDGE_ROAD,      // chemin de terre
    EDGE_COAST,     // transition sable/côte
    EDGE_COUNT      // nombre de types (utilisé pour les index)
};

// définition statique d'un modèle de tuile (data-driven)
struct TileDef {
    const char* name;              // identifiant unique (ex: "grass")
    const char* mesh;              // nom de l'asset 3d côté client
    std::array<EdgeType, 6> edges; // type de chaque bord (6 faces)
    int weight;                    // probabilité relative d'apparition
    std::array<bool, 6> highEdge;  // indique si le bord est surélevé (pente)
    int levelInc;                  // dénivelé apporté par cette tuile
    bool noChain;                  // empêche la répétition directe si vrai
};

// catalogue exhaustif des tuiles disponibles dans le monde
inline constexpr TileDef TILES[] = {
    {"GRASS",             "hex_grass",              {EDGE_GRASS,EDGE_GRASS,EDGE_GRASS,EDGE_GRASS,EDGE_GRASS,EDGE_GRASS}, 700, {0,0,0,0,0,0}, 0, false},
    {"WATER",             "hex_water",              {EDGE_WATER,EDGE_WATER,EDGE_WATER,EDGE_WATER,EDGE_WATER,EDGE_WATER}, 800, {0,0,0,0,0,0}, 0, false},
    {"ROAD_A",            "hex_road_A",             {EDGE_GRASS,EDGE_ROAD,EDGE_GRASS,EDGE_GRASS,EDGE_ROAD,EDGE_GRASS},   30, {0,0,0,0,0,0}, 0, false},
    {"ROAD_B",            "hex_road_B",             {EDGE_ROAD,EDGE_GRASS,EDGE_GRASS,EDGE_GRASS,EDGE_ROAD,EDGE_GRASS},    8, {0,0,0,0,0,0}, 0, false},
    {"ROAD_D",            "hex_road_B",             {EDGE_ROAD,EDGE_GRASS,EDGE_ROAD,EDGE_GRASS,EDGE_ROAD,EDGE_GRASS},     2, {0,0,0,0,0,0}, 0, true },
    {"ROAD_E",            "hex_road_B",             {EDGE_ROAD,EDGE_ROAD,EDGE_GRASS,EDGE_GRASS,EDGE_ROAD,EDGE_GRASS},     2, {0,0,0,0,0,0}, 0, true },
    {"ROAD_F",            "hex_road_B",             {EDGE_GRASS,EDGE_ROAD,EDGE_ROAD,EDGE_GRASS,EDGE_ROAD,EDGE_GRASS},     2, {0,0,0,0,0,0}, 0, true },
    {"ROAD_END",          "hex_road_M",             {EDGE_GRASS,EDGE_GRASS,EDGE_GRASS,EDGE_GRASS,EDGE_ROAD,EDGE_GRASS},   1, {0,0,0,0,0,0}, 0, true },
    {"COAST_A",           "hex_coast_A",            {EDGE_GRASS,EDGE_COAST,EDGE_WATER,EDGE_COAST,EDGE_GRASS,EDGE_GRASS}, 30, {0,0,0,0,0,0}, 0, false},
    {"COAST_B",           "hex_coast_B",            {EDGE_GRASS,EDGE_COAST,EDGE_WATER,EDGE_WATER,EDGE_COAST,EDGE_GRASS}, 25, {0,0,0,0,0,0}, 0, false},
    {"COAST_C",           "hex_coast_C",            {EDGE_COAST,EDGE_WATER,EDGE_WATER,EDGE_WATER,EDGE_COAST,EDGE_GRASS}, 25, {0,0,0,0,0,0}, 0, false},
    {"COAST_D",           "hex_coast_C",            {EDGE_WATER,EDGE_WATER,EDGE_WATER,EDGE_WATER,EDGE_COAST,EDGE_COAST}, 20, {0,0,0,0,0,0}, 0, true },
    {"COAST_E",           "hex_coast_A",            {EDGE_GRASS,EDGE_GRASS,EDGE_COAST,EDGE_COAST,EDGE_GRASS,EDGE_GRASS}, 15, {0,0,0,0,0,0}, 0, true },
    {"GRASS_SLOPE_HIGH",  "hex_grass_sloped_high",  {EDGE_GRASS,EDGE_GRASS,EDGE_GRASS,EDGE_GRASS,EDGE_GRASS,EDGE_GRASS}, 20, {1,1,1,0,0,0}, 2, false},
    {"ROAD_A_SLOPE_HIGH", "hex_road_A_sloped_high", {EDGE_GRASS,EDGE_ROAD,EDGE_GRASS,EDGE_GRASS,EDGE_ROAD,EDGE_GRASS},  12, {1,1,1,0,0,0}, 2, false},
    {"GRASS_CLIFF_HIGH",  "hex_grass",              {EDGE_GRASS,EDGE_GRASS,EDGE_GRASS,EDGE_GRASS,EDGE_GRASS,EDGE_GRASS},  6, {1,1,1,0,0,0}, 2, false},
    {"GRASS_CLIFF_HIGH_C","hex_grass",              {EDGE_GRASS,EDGE_GRASS,EDGE_GRASS,EDGE_GRASS,EDGE_GRASS,EDGE_GRASS},  6, {0,1,0,0,0,0}, 2, false},
    {"GRASS_SLOPE_LOW",   "hex_grass_sloped_low",   {EDGE_GRASS,EDGE_GRASS,EDGE_GRASS,EDGE_GRASS,EDGE_GRASS,EDGE_GRASS}, 20, {1,1,1,0,0,0}, 1, false},
    {"ROAD_A_SLOPE_LOW",  "hex_road_A_sloped_low",  {EDGE_GRASS,EDGE_ROAD,EDGE_GRASS,EDGE_GRASS,EDGE_ROAD,EDGE_GRASS},  12, {1,1,1,0,0,0}, 1, false},
    {"GRASS_CLIFF_LOW",   "hex_grass",              {EDGE_GRASS,EDGE_GRASS,EDGE_GRASS,EDGE_GRASS,EDGE_GRASS,EDGE_GRASS},  6, {1,1,1,0,0,0}, 1, false},
    {"GRASS_CLIFF_LOW_C", "hex_grass",              {EDGE_GRASS,EDGE_GRASS,EDGE_GRASS,EDGE_GRASS,EDGE_GRASS,EDGE_GRASS},  6, {0,1,0,0,0,0}, 1, false},
};

static constexpr int TILE_COUNT = sizeof(TILES) / sizeof(TILES[0]);

// représente un état possible après spécialisation d'une tuile (rotation + niveau)
struct StateInfo {
    int type;                          // index dans le tableau tiles
    int rotation;                      // 0 à 5 (sens horaire)
    int level;                         // altitude absolue (0 à levels-1)
    std::array<EdgeType, 6> edgeTypes; // types de bord après rotation
    std::array<int, 6>      edgeLevels; // niveaux de chaque bord pour continuité relief
};

// stockage compact de bits pour gérer les possibilités wfc par cellule
using BitSet = std::bitset<512>;

// regroupe l'état de la génération pour le passer aux modules
struct GeneratorContext {
    int seed;
    int radius;

    const std::vector<AxialCell>&  coords;
    const std::vector<int>&        coordIndex;
    const std::vector<StateInfo>&  states;
    const std::vector<int>&        slopeTypes;
    const std::vector<BitSet>&     compat;

    // retrouve l'index d'une cellule par ses coordonnées axiales
    inline int getCoordIndex(int q, int r) const {
        const int side = radius * 2 + 1;
        int qi = q + radius, ri = r + radius;
        if (qi < 0 || qi >= side || ri < 0 || ri >= side) return -1;
        return coordIndex[qi * side + ri];
    }
};

// valeurs numériques fixes utilisées dans tout le module
namespace cst {
    static constexpr float kHexSize = 1.12f;      // taille visuelle d'un hexagone
    static constexpr int LEVELS     = 5;          // nombre d'étages de relief
    static constexpr int T_GRASS    = 0;          // index de la tuile grass
    static constexpr int T_WATER    = 1;          // index de la tuile water
    static constexpr int MAX_STATES = TILE_COUNT * 6 * LEVELS; // limite haute des états
} // namespace cst

} // namespace terrain

#endif // TERRAIN_TYPES_HPP

