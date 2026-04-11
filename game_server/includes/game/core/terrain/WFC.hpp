#ifndef TERRAIN_WFC_HPP
#define TERRAIN_WFC_HPP

#include "game/core/terrain/Types.hpp"
#include <vector>
#include <random>

namespace terrain {

// enregistre une modification d'état pour permettre le retour en arrière
struct TrailEntry {
    int cell;  // index de la cellule modifiée
    int state; // état précédent ou valeur sauvegardée
};

// mémorise un choix wfc pour le backtracking
struct Decision {
    int    cell;           // cellule choisie pour le collapse
    BitSet prevPoss;       // possibilités avant le collapse
    int    prevCount;      // nombre de choix avant collapse
    size_t trailStart;     // point de départ dans l'historique (trail)
    BitSet triedStates;    // états déjà testés et ayant échoué à cet index
};

// solveur wave function collapse
class WFCSolver {
public:
    WFCSolver(GeneratorContext& ctx, std::vector<Decision>& decisions, std::vector<TrailEntry>& trail) 
        : m_ctx(ctx), m_decisions(decisions), m_trail(trail) {}

    // propage les contraintes
    bool propagate(std::vector<BitSet>& possible, std::vector<int>& counts, std::vector<bool>& collapsed, std::vector<int>& propStack);

    // collapse une cellule sur un état précis
    bool collapseCell(int ci, int stateIdx, std::vector<BitSet>& possible, std::vector<int>& counts, std::vector<bool>& collapsed, std::vector<int>& propStack, std::vector<int>& result);

    // annule le dernier choix (backtracking)
    bool undo(std::vector<BitSet>& possible, std::vector<int>& counts, std::vector<bool>& collapsed, std::vector<int>& propStack, std::vector<int>& result, std::mt19937& rng);

    // sélectionne l'état suivant
    int weightedPick(int ci, const BitSet& currentPossible, const BitSet& excluded, std::mt19937& rng) const;

    // trouve la cellule à plus basse entropie
    int lowestEntropy(const std::vector<int>& counts, const std::vector<bool>& collapsed, std::mt19937& rng) const;

private:
    GeneratorContext& m_ctx;
    std::vector<Decision>& m_decisions;
    std::vector<TrailEntry>& m_trail;

    // retire les types répétitifs (nochain)
    void pruneChaining(int ci, int tileType, std::vector<BitSet>& possible, std::vector<int>& counts, std::vector<bool>& collapsed, std::vector<int>& propStack);
};

} // namespace terrain

#endif
