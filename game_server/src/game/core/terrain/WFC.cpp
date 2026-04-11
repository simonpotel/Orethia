#include "game/core/terrain/WFC.hpp"
#include <cstring>
#include <algorithm>
#include <random>

namespace terrain {

// propage les contraintes depuis la pile, retourne false si contradiction
bool WFCSolver::propagate(std::vector<BitSet>& possible, std::vector<int>& counts,
                         std::vector<bool>& collapsed, std::vector<int>& propStack) {
    const int stateCount = (int)m_ctx.states.size();

    while (!propStack.empty()) {
        int ci = propStack.back(); propStack.pop_back();

        // on vérifie les 6 directions voisines
        for (int d = 0; d < 6; d++) {
            int ni = m_ctx.getCoordIndex(m_ctx.coords[ci].q + kAxialDirs[d].q, m_ctx.coords[ci].r + kAxialDirs[d].r);
            if (ni < 0 || collapsed[ni]) continue; // hors map ou déjà fixé

            // calcul de l'intersection des états possibles chez le voisin ni
            // basé sur les règles de compatibilité des états restants dans la cellule ci
            BitSet allowed;
            for (int s = 0; s < stateCount; ++s) {
                if (possible[ci].test(s)) {
                    allowed |= m_ctx.compat[d * stateCount + s];
                }
            }

            BitSet newPoss = possible[ni] & allowed;
            if (newPoss != possible[ni]) {
                // on enregistre les bits supprimés dans la trail pour pouvoir annuler si besoin
                for (int s = 0; s < stateCount; ++s) {
                    if (possible[ni].test(s) && !newPoss.test(s)) {
                        m_trail.push_back({ ni, s });
                    }
                }
                possible[ni] = newPoss;
                counts[ni]   = (int)newPoss.count();
                
                // contradiction : plus aucune option possible pour cette cellule
                if (counts[ni] == 0) return false;
                
                // on ajoute le voisin à la pile pour qu'il propage ses propres contraintes
                propStack.push_back(ni);
            }
        }
    }
    return true;
}

// retire d'un voisin toute possibilité d'avoir un type nochain identique
void WFCSolver::pruneChaining(int ci, int tileType,
                              std::vector<BitSet>& possible, std::vector<int>& counts,
                              std::vector<bool>& collapsed, std::vector<int>& propStack) {
    const int stateCount = (int)m_ctx.states.size();
    for (int d = 0; d < 6; d++) {
        int ni = m_ctx.getCoordIndex(m_ctx.coords[ci].q + kAxialDirs[d].q, m_ctx.coords[ci].r + kAxialDirs[d].r);
        if (ni < 0 || collapsed[ni]) continue;

        bool changed = false;
        for (int s = 0; s < stateCount; s++) {
            if (possible[ni].test(s) && m_ctx.states[s].type == tileType) {
                possible[ni].reset(s); counts[ni]--;
                m_trail.push_back({ ni, s }); changed = true;
            }
        }
        if (changed && counts[ni] > 0) propStack.push_back(ni);
    }
}

bool WFCSolver::collapseCell(int ci, int stateIdx,
                            std::vector<BitSet>& possible, std::vector<int>& counts,
                            std::vector<bool>& collapsed, std::vector<int>& propStack,
                            std::vector<int>& result) {
    if (!possible[ci].test(stateIdx)) return false;

    const int stateCount = (int)m_ctx.states.size();
    for (int s = 0; s < stateCount; s++) {
        if (s != stateIdx && possible[ci].test(s)) {
            possible[ci].reset(s);
            m_trail.push_back({ ci, s });
        }
    }
    counts[ci] = 1; collapsed[ci] = true; result[ci] = stateIdx;
    propStack.push_back(ci);

    if (TILES[m_ctx.states[stateIdx].type].noChain)
        pruneChaining(ci, m_ctx.states[stateIdx].type, possible, counts, collapsed, propStack);

    return true;
}

bool WFCSolver::undo(std::vector<BitSet>& possible, std::vector<int>& counts,
                    std::vector<bool>& collapsed, std::vector<int>& propStack,
                    std::vector<int>& result, std::mt19937& rng) {
    if (m_decisions.empty()) return false;

    auto dec = m_decisions.back(); m_decisions.pop_back();

    for (size_t i = m_trail.size(); i > dec.trailStart; i--) {
        auto& e = m_trail[i - 1];
        if (!possible[e.cell].test(e.state)) { possible[e.cell].set(e.state); counts[e.cell]++; }
        collapsed[e.cell] = false; result[e.cell] = -1;
    }
    m_trail.resize(dec.trailStart);

    possible[dec.cell] = dec.prevPoss; counts[dec.cell] = dec.prevCount;
    collapsed[dec.cell] = false; result[dec.cell] = -1;
    propStack.clear();

    int sel = weightedPick(dec.cell, possible[dec.cell], dec.triedStates, rng);
    if (sel < 0) return undo(possible, counts, collapsed, propStack, result, rng);

    dec.triedStates.set(sel);
    m_decisions.push_back(dec);

    if (!collapseCell(dec.cell, sel, possible, counts, collapsed, propStack, result))
        return undo(possible, counts, collapsed, propStack, result, rng);

    return propagate(possible, counts, collapsed, propStack)
        || undo(possible, counts, collapsed, propStack, result, rng);
}

// effectue un tirage au sort pondéré selon les poids définis dans les tuiles
int WFCSolver::weightedPick(int, const BitSet& currentPossible,
                           const BitSet& excluded, std::mt19937& rng) const {
    const int stateCount = (int)m_ctx.states.size();
    int total = 0;
    // calcul de la somme totale des poids disponibles (en excluant les échecs passés)
    for (int s = 0; s < stateCount; ++s) {
        if (currentPossible.test(s) && !excluded.test(s)) {
            total += std::max(1, TILES[m_ctx.states[s].type].weight);
        }
    }
    if (total == 0) return -1;

    std::uniform_int_distribution<int> dist(0, total - 1);
    int r = dist(rng);
    int picked = -1;
    // tirage
    for (int s = 0; s < stateCount; ++s) {
        if (picked >= 0) break;
        if (currentPossible.test(s) && !excluded.test(s)) {
            r -= std::max(1, TILES[m_ctx.states[s].type].weight);
            if (r < 0) picked = s;
        }
    }
    return picked;
}

// recherche la cellule avec le moins d'incertitude (moins d'états possibles)
int WFCSolver::lowestEntropy(const std::vector<int>& counts,
                             const std::vector<bool>& collapsed, std::mt19937& rng) const {
    int best = -1, bestCount = (int)m_ctx.states.size() + 1;
    std::uniform_real_distribution<float> dist01(0.0f, 1.0f);

    for (size_t i = 0; i < m_ctx.coords.size(); i++) {
        if (collapsed[i] || counts[i] == 0) continue;
        int c = counts[i];
        
        // on privilégie les petites entropies, avec un peu d'aléatoire pour briser les égalités
        if (c < bestCount || (c == bestCount && dist01(rng) < 0.3f)) {
            bestCount = c; best = (int)i;
        }
    }
    return best;
}

} // namespace terrain

