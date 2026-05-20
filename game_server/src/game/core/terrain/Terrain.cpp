#include "game/core/terrain/Terrain.hpp"
#include "game/core/terrain/WFC.hpp"
#include "game/core/terrain/Masks.hpp"
#include "game/core/terrain/Biomes.hpp"
#include "game/core/terrain/Zonemap.hpp"
#include "game/core/terrain/Noise.hpp"

#include <cstring>
#include <algorithm>
#include <chrono>

#if defined(__GLIBC__)
#include <malloc.h>
#endif

namespace terrain {

// constructeur : initialise les structures de données et pré-calcule les règles wfc
TerrainGenerator::TerrainGenerator(int seed, int radius, int satelliteIslandCount)
    : m_seed(seed), m_radius(radius), m_satelliteIslandCount(satelliteIslandCount) {

    m_coords = makeAxialCoords(radius); // génère la grille de base

    const int side = radius * 2 + 1; // dimension du bounding box
    m_coordIndex.assign(side * side, -1); // table de hash spatiale pour accès rapide
    for (int i = 0; i < (int)m_coords.size(); i++) {
        m_coordIndex[(m_coords[i].q + radius) * side + (m_coords[i].r + radius)] = i; // indexing axial -> lineaire
    }

    setupStates(); // crée les variantes de tuiles (rotations/altitudes)
    setupCompatibility(); // pré-calcule les adjacences autorisées
}


// énumère tous les états valides : tuile × rotation × niveau, filtre les absurdités
void TerrainGenerator::setupStates() {
    m_states.reserve(cst::MAX_STATES);
    m_slopeTypes.reserve(cst::MAX_STATES);

    for (int t = 0; t < TILE_COUNT; t++) {
        const auto& def  = TILES[t];
        bool isSlope     = def.levelInc > 0;
        int  inc         = std::max(1, def.levelInc);
        int  maxLvl      = isSlope ? cst::LEVELS - 1 - inc : cst::LEVELS - 1;

        // classification des pentes pour les masques de relief
        int slopeCategory = 0;
        if (isSlope) {
            if      (std::strstr(def.name, "LOW"))  slopeCategory = 1;
            else if (std::strstr(def.name, "HIGH")) slopeCategory = 2;
        }

        for (int rot = 0; rot < 6; rot++) {
            for (int lvl = 0; lvl <= maxLvl; lvl++) {
                // eau et côtes restent au ras de l'océan (niveau 0)
                // cela évite d'avoir des lacs ou des plages sur des montagnes
                if (lvl > 0 && (std::strstr(def.name, "WATER") ||
                                 std::strstr(def.name, "COAST") ||
                                 std::strstr(def.name, "RIVER_END"))) continue;

                StateInfo si;
                si.type = t; si.rotation = rot; si.level = lvl;
                
                // calcul des connecteurs (types et niveaux) pour chaque direction d'hexagone
                for (int d = 0; d < 6; d++) {
                    int src = (6 + d - rot) % 6;
                    si.edgeTypes[d]  = def.edges[src];
                    si.edgeLevels[d] = lvl;
                    // si c'est une tuile montante (pente), certains bords sont au niveau supérieur
                    if (isSlope && def.highEdge[src]) si.edgeLevels[d] = lvl + inc;
                }
                m_states.push_back(si);
                m_slopeTypes.push_back(slopeCategory);
            }
        }
    }
}

// précalcule quels états sont compatibles voisin-à-voisin pour chaque direction
void TerrainGenerator::setupCompatibility() {
    const int stateCount = (int)m_states.size();
    m_compat.resize(6 * stateCount);

    for (int d = 0; d < 6; d++) {
        int opp = (d + 3) % 6;
        for (int s = 0; s < stateCount; s++) {
            auto& bs = m_compat[d * stateCount + s];
            for (int n = 0; n < stateCount; n++) {
                if (m_states[s].edgeTypes[d]  == m_states[n].edgeTypes[opp] &&
                    m_states[s].edgeLevels[d] == m_states[n].edgeLevels[opp]) {
                    bs.set(n);
                }
            }
        }
    }
}


// wrapper autour de generateWithReport pour garder la compatibilité API
std::vector<PacketMapTile> TerrainGenerator::generate() {
    return generateWithReport().tiles;
}

// fonction principale avec récolte de métriques
GenerationReport TerrainGenerator::generateWithReport() {
    const int cellCount  = (int)m_coords.size();
    const int stateCount = (int)m_states.size();
    GenerationReport report;

    auto startTotal = std::chrono::high_resolution_clock::now();

    GeneratorContext ctx { m_seed, m_radius, m_coords, m_coordIndex, m_states, m_slopeTypes, m_compat };

    BitSet allBits; 
    for (int s = 0; s < stateCount; s++) allBits.set(s);

    // initialisation : toutes les cellules peuvent être n'importe quel état (entropie max)
    std::vector<BitSet> possible(cellCount, allBits); 
    std::vector<int>    counts(cellCount, stateCount); 
    std::vector<bool>   collapsed(cellCount, false);   
    std::vector<int>    result(cellCount, -1);          
    std::vector<int>    propStack; // pile pour la propagation des contraintes                     

    // initialisation des modules
    ZonemapModule zonemap(ctx, m_satelliteIslandCount);
    MaskModule    masks(ctx);
    WFCSolver     solver(ctx, m_decisions, m_trail);
    BiomeModule   biomes(ctx);

    // étape 1 : définition des formes
    // on crée une carte sémantique (terre ou eau) pour guider le solver
    auto t1 = std::chrono::high_resolution_clock::now();
    std::mt19937 zoneRng((uint32_t)m_seed ^ 0xdeadbeef);
    std::vector<ZoneType> zones = zonemap.compute(zoneRng);
    report.stepMs["Zonemap"] = std::chrono::duration<float, std::milli>(std::chrono::high_resolution_clock::now() - t1).count();

    // étape 2 : masques de précontrainte
    // on élague les possibilités wfc selon la zonemap et le relief souhaité
    auto t2 = std::chrono::high_resolution_clock::now();
    masks.applyRelief(zones, possible, counts); 
    masks.applyWater(zones, possible, counts);  
    report.stepMs["Masks"] = std::chrono::duration<float, std::milli>(std::chrono::high_resolution_clock::now() - t2).count();

    // étape 3 : ancrage et wfc
    auto t3 = std::chrono::high_resolution_clock::now();
    
    // helper pour retrouver l'index d'un état spécifique (type/rot/lvl)
    auto findState = [&](int type, int rot, int lvl) {
        for (int s = 0; s < stateCount; s++)
            if (m_states[s].type == type && m_states[s].rotation == rot && m_states[s].level == lvl) return s;
        return -1;
    };
    int grassZero = findState(cst::T_GRASS, 0, 0); 
    int waterState = findState(cst::T_WATER, 0, 0); 

    // ancrage : on force le centre à être terrestre pour garantir la jouabilité
    int centerIdx = -1;
    for (int i = 0; i < cellCount; i++)
        if (m_coords[i].q == 0 && m_coords[i].r == 0) { centerIdx = i; break; }

    if (centerIdx >= 0 && grassZero >= 0) {
        solver.collapseCell(centerIdx, grassZero, possible, counts, collapsed, propStack, result);
        solver.propagate(possible, counts, collapsed, propStack);
    }

    // pré-remplissage : toutes les zones océaniques sont forcées en eau profonde
    if (waterState >= 0) {
        for (int i = 0; i < cellCount; i++) {
            if (zones[i] == ZoneType::OCEAN) {
                solver.collapseCell(i, waterState, possible, counts, collapsed, propStack, result);
            }
        }
        solver.propagate(possible, counts, collapsed, propStack);
    }

    // étape 4 : boucle principale wfc (wave function collapse)
    std::mt19937 rng((uint32_t)m_seed ^ 0x9e3779b9u); 
    int backtracks = 0;
    while (true) {
        // sélection de la cellule la plus contrainte (plus basse entropie)
        int target = solver.lowestEntropy(counts, collapsed, rng); 
        if (target < 0) break; // terminé quand tout est fixé

        // mémorisation pour le backtracking
        BitSet emptyExcl; 
        m_decisions.push_back({ target, possible[target], (int)possible[target].count(), m_trail.size(), emptyExcl });

        // choix pondéré d'un état parmi ceux restants
        int sel = solver.weightedPick(target, possible[target], m_decisions.back().triedStates, rng);
        if (sel < 0) {
            // impasse : on annule les derniers choix et on repart plus haut
            if (++backtracks > 20000 || !solver.undo(possible, counts, collapsed, propStack, result, rng)) break;
            continue;
        }

        m_decisions.back().triedStates.set(sel); 
        
        // effondrement et propagation des conséquences aux voisins
        if (!solver.collapseCell(target, sel, possible, counts, collapsed, propStack, result) ||
            !solver.propagate(possible, counts, collapsed, propStack)) {
            // conflit : backtracking nécessaire
            if (++backtracks > 20000 || !solver.undo(possible, counts, collapsed, propStack, result, rng)) break;
        }
    }
    report.stepMs["WFC"] = std::chrono::duration<float, std::milli>(std::chrono::high_resolution_clock::now() - t3).count();

    // étape 5 : calcul des biomes finaux et empaquetage réseau
    auto t4 = std::chrono::high_resolution_clock::now();
    report.tiles.reserve(cellCount);
    for (int i = 0; i < cellCount; i++) {
        int si = result[i]; 
        if (si < 0) {
            // secours pour les cellules non résolues (peu probable avec backtracking suffisant)
            if (!possible[i].none()) {
                for (int s = 0; s < stateCount; ++s) { if (possible[i].test(s)) { si = s; break; } }
            }
            if (si < 0) si = grassZero;
        }

        const auto& s = m_states[si];
        PacketMapTile packet{};
        packet.q = (int16_t)m_coords[i].q; packet.r = (int16_t)m_coords[i].r; 
        packet.rotation = (uint8_t)((s.rotation % 6 + 6) % 6); packet.level = (uint8_t)s.level; 
        packet.biome = biomes.compute(i, s); // ajout du détail visuel (neige, automne, etc.)
        std::memset(packet.mesh, 0, sizeof(packet.mesh));
        std::strncpy(packet.mesh, TILES[s.type].mesh, sizeof(packet.mesh) - 1); 
        report.tiles.push_back(packet);
    }
    report.stepMs["Biomes"] = std::chrono::duration<float, std::milli>(std::chrono::high_resolution_clock::now() - t4).count();
    report.stepMs["Total"] = std::chrono::duration<float, std::milli>(std::chrono::high_resolution_clock::now() - startTotal).count();

#if defined(__GLIBC__)
    malloc_trim(0); 
#endif
    return report;
}

} // namespace terrain
