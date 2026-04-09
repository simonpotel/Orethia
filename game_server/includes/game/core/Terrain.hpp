#ifndef TERRAIN_HPP
#define TERRAIN_HPP

#include <vector>
#include <cstdint>
#include <cstdlib>
#include <array>
#include <string>
#include "net/Message.hpp"

// coordonnée axiale hexagonale (q, r)
struct AxialCell {
    int q;
    int r;
};

// les six directions voisines autour d'un hexagone
static const AxialCell kAxialDirs[6] = {
    { 1, -1 }, { 1, 0 }, { 0, 1 }, { -1, 1 }, { -1, 0 }, { 0, -1 }
};

// distance hexagonale entre l'origine et une cellule
inline int hexDist(int q, int r) {
    return (std::abs(q) + std::abs(r) + std::abs(-q - r)) / 2;
}

// génère toutes les positions possibles dans un certain rayon
inline std::vector<AxialCell> makeAxialCoords(int radius) {
    std::vector<AxialCell> out;
    out.reserve((radius * 2 + 1) * (radius * 2 + 1));
    for (int q = -radius; q <= radius; q++) {
        const int rMin = std::max(-radius, -q - radius);
        const int rMax = std::min(radius, -q + radius);
        for (int r = rMin; r <= rMax; r++) out.push_back({ q, r });
    }
    return out;
}

namespace terrain {

    // les types de bordure pour gérer les connexions entre tuiles
    enum EdgeType : uint8_t { 
        EDGE_GRASS = 0, 
        EDGE_WATER, 
        EDGE_ROAD, 
        EDGE_COAST, 
        EDGE_COUNT 
    };

    // définition d'une tuile (mesh, poids, bordures, etc.)
    struct TileDef {
        const char* name;
        const char* mesh;
        std::array<EdgeType, 6> edges;
        int weight;
        std::array<bool, 6> highEdge;   // indique si le bord est en hauteur
        int levelInc;                    // combien de niveaux la pente monte
        bool noChain;                    // si vrai, empêche deux tuiles identiques côte à côte
    };

    // définition des tuiles disponibles dans le jeu
    inline constexpr TileDef TILES[] = {
        {"GRASS",            "hex_grass",              {EDGE_GRASS,EDGE_GRASS,EDGE_GRASS,EDGE_GRASS,EDGE_GRASS,EDGE_GRASS}, 500, {0,0,0,0,0,0}, 0, false},
        {"WATER",            "hex_water",              {EDGE_WATER,EDGE_WATER,EDGE_WATER,EDGE_WATER,EDGE_WATER,EDGE_WATER}, 500, {0,0,0,0,0,0}, 0, false},
        {"ROAD_A",           "hex_road_A",             {EDGE_GRASS,EDGE_ROAD,EDGE_GRASS,EDGE_GRASS,EDGE_ROAD,EDGE_GRASS},   30,  {0,0,0,0,0,0}, 0, false},
        {"ROAD_B",           "hex_road_B",             {EDGE_ROAD,EDGE_GRASS,EDGE_GRASS,EDGE_GRASS,EDGE_ROAD,EDGE_GRASS},    8,  {0,0,0,0,0,0}, 0, false},
        {"ROAD_D",           "hex_road_D",             {EDGE_ROAD,EDGE_GRASS,EDGE_ROAD,EDGE_GRASS,EDGE_ROAD,EDGE_GRASS},     2,  {0,0,0,0,0,0}, 0, true },
        {"ROAD_E",           "hex_road_E",             {EDGE_ROAD,EDGE_ROAD,EDGE_GRASS,EDGE_GRASS,EDGE_ROAD,EDGE_GRASS},     2,  {0,0,0,0,0,0}, 0, true },
        {"ROAD_F",           "hex_road_F",             {EDGE_GRASS,EDGE_ROAD,EDGE_ROAD,EDGE_GRASS,EDGE_ROAD,EDGE_GRASS},     2,  {0,0,0,0,0,0}, 0, true },
        {"ROAD_END",         "hex_road_M",             {EDGE_GRASS,EDGE_GRASS,EDGE_GRASS,EDGE_GRASS,EDGE_ROAD,EDGE_GRASS},   1,  {0,0,0,0,0,0}, 0, true },
        {"COAST_A",          "hex_coast_A",            {EDGE_GRASS,EDGE_COAST,EDGE_WATER,EDGE_COAST,EDGE_GRASS,EDGE_GRASS}, 20,  {0,0,0,0,0,0}, 0, false},
        {"COAST_B",          "hex_coast_B",            {EDGE_GRASS,EDGE_COAST,EDGE_WATER,EDGE_WATER,EDGE_COAST,EDGE_GRASS}, 15,  {0,0,0,0,0,0}, 0, false},
        {"COAST_C",          "hex_coast_C",            {EDGE_COAST,EDGE_WATER,EDGE_WATER,EDGE_WATER,EDGE_COAST,EDGE_GRASS}, 15,  {0,0,0,0,0,0}, 0, false},
        {"COAST_D",          "hex_coast_D",            {EDGE_WATER,EDGE_WATER,EDGE_WATER,EDGE_WATER,EDGE_COAST,EDGE_COAST}, 15,  {0,0,0,0,0,0}, 0, true },
        {"COAST_E",          "hex_coast_E",            {EDGE_GRASS,EDGE_GRASS,EDGE_COAST,EDGE_COAST,EDGE_GRASS,EDGE_GRASS}, 10,  {0,0,0,0,0,0}, 0, true },
        {"GRASS_SLOPE_HIGH", "hex_grass_sloped_high",  {EDGE_GRASS,EDGE_GRASS,EDGE_GRASS,EDGE_GRASS,EDGE_GRASS,EDGE_GRASS}, 20,  {1,1,1,0,0,0}, 2, false},
        {"ROAD_A_SLOPE_HIGH","hex_road_A_sloped_high", {EDGE_GRASS,EDGE_ROAD,EDGE_GRASS,EDGE_GRASS,EDGE_ROAD,EDGE_GRASS},  12,  {1,1,1,0,0,0}, 2, false},
        {"GRASS_CLIFF_HIGH", "hex_grass",              {EDGE_GRASS,EDGE_GRASS,EDGE_GRASS,EDGE_GRASS,EDGE_GRASS,EDGE_GRASS},  6,  {1,1,1,0,0,0}, 2, false},
        {"GRASS_CLIFF_HIGH_C","hex_grass",             {EDGE_GRASS,EDGE_GRASS,EDGE_GRASS,EDGE_GRASS,EDGE_GRASS,EDGE_GRASS},  6,  {0,1,0,0,0,0}, 2, false},
        {"GRASS_SLOPE_LOW",  "hex_grass_sloped_low",   {EDGE_GRASS,EDGE_GRASS,EDGE_GRASS,EDGE_GRASS,EDGE_GRASS,EDGE_GRASS}, 20,  {1,1,1,0,0,0}, 1, false},
        {"ROAD_A_SLOPE_LOW", "hex_road_A_sloped_low",  {EDGE_GRASS,EDGE_ROAD,EDGE_GRASS,EDGE_GRASS,EDGE_ROAD,EDGE_GRASS},  12,  {1,1,1,0,0,0}, 1, false},
        {"GRASS_CLIFF_LOW",  "hex_grass",              {EDGE_GRASS,EDGE_GRASS,EDGE_GRASS,EDGE_GRASS,EDGE_GRASS,EDGE_GRASS},  6,  {1,1,1,0,0,0}, 1, false},
        {"GRASS_CLIFF_LOW_C","hex_grass",              {EDGE_GRASS,EDGE_GRASS,EDGE_GRASS,EDGE_GRASS,EDGE_GRASS,EDGE_GRASS},  6,  {0,1,0,0,0,0}, 1, false},
    };

    static constexpr int TILE_COUNT = sizeof(TILES) / sizeof(TILES[0]);

    // infos sur une configuration précise d'une tuile (après rotation et niveau)
    struct StateInfo {
        int type;
        int rotation;
        int level;
        std::array<EdgeType, 6> edgeTypes;   // types de bords tournés
        std::array<int, 6> edgeLevels;       // niveaux de bords tournés
    };

    // gestionnaire de bits pour optimiser le calcul des possibilités
    struct BitSet {
        uint64_t words[8] = {};
        void set(int i) { words[i >> 6] |= (1ULL << (i & 63)); }
        void clear(int i) { words[i >> 6] &= ~(1ULL << (i & 63)); }
        bool test(int i) const { return (words[i >> 6] >> (i & 63)) & 1; }
        void clearAll() { for (auto& w : words) w = 0; }
        int count() const;
        bool empty() const;
        template<typename F> void forEach(F&& fn) const {
            for (int w = 0; w < 8; w++) {
                uint64_t bits = words[w];
                while (bits) {
                    int bit = __builtin_ctzll(bits);
                    fn(w * 64 + bit);
                    bits &= bits - 1;
                }
            }
        }
    };

    // générateur de nombres aléatoires déterministe
    struct Rng {
        uint32_t state;
        explicit Rng(uint32_t seed) : state(seed ? seed : 1u) {}
        uint32_t nextU32();
        float next01();
    };

    // structure pour stocker un retrait de possibilité (backtracking)
    struct TrailEntry { 
        int cell; 
        int state; 
    };

    // structure pour stocker un choix effectué (backtracking)
    struct Decision {
        int cell;
        BitSet prevPoss;
        int prevCount;
        size_t trailStart;
        BitSet triedStates;
    };

    // classe principale pour générer le terrain avec wfc
    class TerrainGenerator {
    public:
        TerrainGenerator(int seed, int radius, int waterPercent);

        // lance la génération complète de la carte
        std::vector<PacketMapTile> generate();

    private:
        int m_seed;
        int m_radius;
        int m_waterPercent;
        std::vector<AxialCell> m_coords;
        std::vector<int> m_coordIndex; // indexation rapide q,r -> index
        std::vector<StateInfo> m_states;
        std::vector<int> m_slopeTypes;
        std::vector<BitSet> m_compat; // compatibilité précalculée
        std::vector<Decision> m_decisions;
        std::vector<TrailEntry> m_trail;

        // constantes internes
        static constexpr int LEVELS = 5;
        static constexpr int T_GRASS = 0;
        static constexpr int T_WATER = 1;
        static constexpr int MAX_STATES = TILE_COUNT * 6 * LEVELS;

        // étapes internes de la génération
        void setupStates();
        void setupCompatibility();
        void applyReliefMask(std::vector<BitSet>& possible, std::vector<int>& counts);
        bool propagate(std::vector<BitSet>& possible, std::vector<int>& counts, std::vector<bool>& collapsed, std::vector<int>& propStack);
        void pruneChaining(int ci, int tileType, std::vector<BitSet>& possible, std::vector<int>& counts, std::vector<bool>& collapsed, std::vector<int>& propStack);
        bool collapseCell(int ci, int stateIdx, std::vector<BitSet>& possible, std::vector<int>& counts, std::vector<bool>& collapsed, std::vector<int>& propStack, std::vector<int>& result);
        bool undo(std::vector<BitSet>& possible, std::vector<int>& counts, std::vector<bool>& collapsed, std::vector<int>& propStack, std::vector<int>& result, Rng& rng);
        int weightedPick(int ci, const BitSet& currentPossible, const BitSet& excluded, Rng& rng);
        int lowestEntropy(const std::vector<int>& counts, const std::vector<bool>& collapsed, Rng& rng);

        // utilitaires de bruit
        float fbm(float x, float y, int octaves = 4);
    };

} // namespace terrain

#endif
