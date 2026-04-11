#include "game/core/Terrain.hpp"
#include <cmath>
#include <algorithm>
#include <cstring>
#include <array>
#include <vector>
#include <functional>

#if defined(__GLIBC__)
#include <malloc.h>
#endif

namespace terrain {

    // --- implémentation de bitset ---

    int BitSet::count() const {
        int c = 0;
        for (auto w : words) c += __builtin_popcountll(w);
        return c;
    }

    bool BitSet::empty() const {
        for (auto w : words) if (w) return false;
        return true;
    }

    // --- implémentation de rng ---

    uint32_t Rng::nextU32() {
        state = state * 1664525u + 1013904223u;
        return state;
    }

    float Rng::next01() {
        return (float)nextU32() / (float)0xFFFFFFFFu;
    }

    // --- utilitaires de bruit procédural (internes au cpp) ---

    static float smoothstep(float t) {
        return t * t * (3.0f - 2.0f * t);
    }

    static float hash2(int seed, int x, int y) {
        uint32_t h = (uint32_t)seed;
        h ^= (uint32_t)x * 0x27d4eb2dU;
        h ^= (uint32_t)y * 0x165667b1U;
        h = (h ^ (h >> 15)) * 0x85ebca6bU;
        h = (h ^ (h >> 13)) * 0xc2b2ae35U;
        h ^= (h >> 16);
        return (float)h / (float)0xFFFFFFFFU;
    }

    static float valueNoise2D(int seed, float x, float y) {
        int x0 = (int)std::floor(x), y0 = (int)std::floor(y);
        float sx = smoothstep(x - x0), sy = smoothstep(y - y0);
        float n00 = hash2(seed, x0, y0), n10 = hash2(seed, x0+1, y0);
        float n01 = hash2(seed, x0, y0+1), n11 = hash2(seed, x0+1, y0+1);
        float a = n00 + (n10 - n00) * sx;
        float b = n01 + (n11 - n01) * sx;
        return a + (b - a) * sy;
    }

    float TerrainGenerator::fbm(float x, float y, int octaves) {
        float amp = 0.5f, freq = 1.0f, sum = 0.0f, norm = 0.0f;
        for (int i = 0; i < octaves; i++) {
            sum += valueNoise2D(m_seed + i * 1013, x * freq, y * freq) * amp;
            norm += amp; amp *= 0.5f; freq *= 2.0f;
        }
        return norm > 0.0f ? sum / norm : 0.0f;
    }

    // --- constructeur et étapes de préparation ---

    // initialisation du générateur avec la graine, le rayon et le pourcentage d'eau
    TerrainGenerator::TerrainGenerator(int seed, int radius, int waterPercent) 
        : m_seed(seed), m_radius(radius), m_waterPercent(waterPercent) {
        m_coords = makeAxialCoords(radius);
        
        // on prépare l'indexation rapide par coordonnées (q, r)
        const int side = radius * 2 + 1;
        m_coordIndex.assign(side * side, -1);
        for (int i = 0; i < (int)m_coords.size(); i++) {
            int qi = m_coords[i].q + radius;
            int ri = m_coords[i].r + radius;
            m_coordIndex[qi * side + ri] = i;
        }

        setupStates();
        setupCompatibility();
    }

    void TerrainGenerator::setupStates() {
        m_states.reserve(MAX_STATES);
        m_slopeTypes.reserve(MAX_STATES);

        for (int t = 0; t < TILE_COUNT; t++) {
            const auto& def = TILES[t];
            bool isSlope = def.levelInc > 0;
            int inc = std::max(1, def.levelInc);
            int maxLvl = isSlope ? LEVELS - 1 - inc : LEVELS - 1;

            // détermine si c'est une pente basse ou haute
            int st = 0;
            if (isSlope) {
                if (std::strstr(def.name, "LOW")) st = 1;
                else if (std::strstr(def.name, "HIGH")) st = 2;
            }

            for (int rot = 0; rot < 6; rot++) {
                for (int lvl = 0; lvl <= maxLvl; lvl++) {
                    // Les tuiles d'eau et de côtes doivent toujours être au niveau de l'océan
                    if (lvl > 0 && (std::strstr(def.name, "WATER") || std::strstr(def.name, "COAST") || std::strstr(def.name, "RIVER_END"))) {
                        continue;
                    }

                    StateInfo si;
                    si.type = t; si.rotation = rot; si.level = lvl;
                    for (int d = 0; d < 6; d++) {
                        // bord après rotation
                        si.edgeTypes[d] = def.edges[(6 + d - rot) % 6];
                        si.edgeLevels[d] = lvl;
                        // si ce bord est le côté haut de la pente, on monte le niveau
                        if (isSlope && def.highEdge[(6 + d - rot) % 6]) {
                            si.edgeLevels[d] = lvl + inc;
                        }
                    }
                    m_states.push_back(si);
                    m_slopeTypes.push_back(st);
                }
            }
        }
    }

    void TerrainGenerator::setupCompatibility() {
        const int stateCount = (int)m_states.size();
        m_compat.resize(6 * stateCount);

        for (int d = 0; d < 6; d++) {
            int opp = (d + 3) % 6; // direction opposée chez le voisin
            for (int s = 0; s < stateCount; s++) {
                auto& bs = m_compat[d * stateCount + s];
                for (int n = 0; n < stateCount; n++) {
                    // deux tuiles sont compatibles si leurs bords se touchent parfaitement (type et niveau)
                    if (m_states[s].edgeTypes[d] == m_states[n].edgeTypes[opp] &&
                        m_states[s].edgeLevels[d] == m_states[n].edgeLevels[opp]) {
                        bs.set(n);
                    }
                }
            }
        }
    }

    // --- logique de génération wfc ---

    void TerrainGenerator::applyReliefMask(std::vector<BitSet>& possible, std::vector<int>& counts) {
        const int stateCount = (int)m_states.size();
        for (int i = 0; i < (int)m_coords.size(); i++) {
            // Relief généré par bruit de Perlin stratifié (FBM) pour former de grands plateaux lisibles
            // On utilise des fréquences faibles pour avoir des formations massives plutôt que des zigzags
            float broad = fbm(m_coords[i].q * 0.04f, m_coords[i].r * 0.04f, 2);
            float detail = fbm(m_coords[i].q * 0.08f, m_coords[i].r * 0.08f, 2);
            
            // on adoucit légèrement sur les bords extérieurs extrêmes pour garder les côtes au niveau de la mer
            float dNorm = (float)hexDist(m_coords[i].q, m_coords[i].r) / (float)std::max(1, m_radius);
            float edgeFade = 1.0f - std::pow(std::max(0.0f, dNorm - 0.7f) / 0.3f, 2.0f); // 1.0 -> 0.0 sur les 30% extérieurs
            edgeFade = std::max(0.0f, std::min(1.0f, edgeFade));

            // Hauteur finale basée principalement sur le grand bruit
            float elevation = (broad * 0.7f + detail * 0.3f) * edgeFade;

            // Définition des paliers (step functions) pour forcer des grands plateaux cohérents
            // On étire les seuils pour que les plateaux soient spacieux
            int policy = 0;
            if (elevation > 0.65f) policy = 3;      // Haute montagne
            else if (elevation > 0.45f) policy = 2; // Montagne / Haut Plateau
            else if (elevation > 0.3f) policy = 1;  // Collines / Plateau de base

            for (int s = 0; s < stateCount; s++) {
                if (!possible[i].test(s)) continue;
                int st = m_states[s].level;
                // on interdit de dépasser le niveau autorisé ou d'avoir des pentes au-dessus
                if (st > policy) {
                    possible[i].clear(s);
                    counts[i]--;
                }
            }

            // si on a tout retiré par erreur, on remet de l'herbe par défaut
            if (counts[i] == 0) {
                for (int s = 0; s < stateCount; s++) {
                    if (std::strstr(TILES[m_states[s].type].name, "hex_grass") && m_slopeTypes[s] == 0 && m_states[s].level == 0) {
                        possible[i].set(s);
                        counts[i]++;
                    }
                }
            }
        }
    }

    bool TerrainGenerator::propagate(std::vector<BitSet>& possible, std::vector<int>& counts, std::vector<bool>& collapsed, std::vector<int>& propStack) {
        const int stateCount = (int)m_states.size();
        const int side = m_radius * 2 + 1;
        
        // aide pour trouver l'index d'une cellule par ses coordonnées q,r
        auto getIdx = [&](int q, int r) {
            int qi = q + m_radius, ri = r + m_radius;
            if (qi < 0 || qi >= side || ri < 0 || ri >= side) return -1;
            return m_coordIndex[qi * side + ri];
        };

        // tant qu'il y a des changements à propager
        while (!propStack.empty()) {
            int ci = propStack.back(); propStack.pop_back();

            for (int d = 0; d < 6; d++) {
                int nq = m_coords[ci].q + kAxialDirs[d].q;
                int nr = m_coords[ci].r + kAxialDirs[d].r;
                
                int ni = getIdx(nq, nr);
                if (ni < 0 || collapsed[ni]) continue;

                // union des voisins compatibles via m_compat
                BitSet allowed;
                possible[ci].forEach([&](int s) {
                    const auto& c = m_compat[d * stateCount + s];
                    for (int w = 0; w < 8; w++) allowed.words[w] |= c.words[w];
                });

                // intersection avec les possibilités actuelles du voisin
                BitSet newPoss;
                bool changed = false;
                for (int w = 0; w < 8; w++) {
                    newPoss.words[w] = possible[ni].words[w] & allowed.words[w];
                    if (newPoss.words[w] != possible[ni].words[w]) changed = true;
                }

                if (changed) {
                    // enregistre ce qu'on retire pour pouvoir annuler si on arrive dans une impasse
                    for (int w = 0; w < 8; w++) {
                        uint64_t removed = possible[ni].words[w] & ~newPoss.words[w];
                        while (removed) {
                            int bit = __builtin_ctzll(removed);
                            m_trail.push_back({ ni, w * 64 + bit });
                            removed &= removed - 1;
                        }
                    }
                    possible[ni] = newPoss;
                    counts[ni] = newPoss.count();
                    if (counts[ni] == 0) return false; // contradiction trouvée
                    propStack.push_back(ni);
                }
            }
        }
        return true;
    }

    void TerrainGenerator::pruneChaining(int ci, int tileType, std::vector<BitSet>& possible, std::vector<int>& counts, std::vector<bool>& collapsed, std::vector<int>& propStack) {
        const int stateCount = (int)m_states.size();
        const int side = m_radius * 2 + 1;
        for (int d = 0; d < 6; d++) {
            int nq = m_coords[ci].q + kAxialDirs[d].q;
            int nr = m_coords[ci].r + kAxialDirs[d].r;
            
            int qi = nq + m_radius, ri = nr + m_radius;
            int ni = -1;
            if (qi >= 0 && qi < side && ri >= 0 && ri < side) {
                ni = m_coordIndex[qi * side + ri];
            }
            
            if (ni < 0 || collapsed[ni]) continue;
            bool changed = false;
            for (int s = 0; s < stateCount; s++) {
                if (possible[ni].test(s) && m_states[s].type == tileType) {
                    possible[ni].clear(s);
                    counts[ni]--;
                    m_trail.push_back({ ni, s });
                    changed = true;
                }
            }
            if (changed && counts[ni] > 0) propStack.push_back(ni);
        }
    }

    bool TerrainGenerator::collapseCell(int ci, int stateIdx, std::vector<BitSet>& possible, std::vector<int>& counts, std::vector<bool>& collapsed, std::vector<int>& propStack, std::vector<int>& result) {
        if (!possible[ci].test(stateIdx)) return false;
        
        // on retire toutes les autres options pour cette cellule
        const int stateCount = (int)m_states.size();
        for (int s = 0; s < stateCount; s++) {
            if (s != stateIdx && possible[ci].test(s)) {
                possible[ci].clear(s);
                m_trail.push_back({ ci, s });
            }
        }
        
        counts[ci] = 1;
        collapsed[ci] = true;
        result[ci] = stateIdx;
        propStack.push_back(ci);

        // si la tuile refuse le chaînage, on l'enlève de ses voisins
        if (TILES[m_states[stateIdx].type].noChain) {
            pruneChaining(ci, m_states[stateIdx].type, possible, counts, collapsed, propStack);
        }
        return true;
    }

    bool TerrainGenerator::undo(std::vector<BitSet>& possible, std::vector<int>& counts, std::vector<bool>& collapsed, std::vector<int>& propStack, std::vector<int>& result, Rng& rng) {
        if (m_decisions.empty()) return false;
        
        auto dec = m_decisions.back(); m_decisions.pop_back();
        
        // on remonte le temps via le trail
        for (size_t i = m_trail.size(); i > dec.trailStart; i--) {
            auto& e = m_trail[i - 1];
            if (!possible[e.cell].test(e.state)) {
                possible[e.cell].set(e.state);
                counts[e.cell]++;
            }
            collapsed[e.cell] = false;
            result[e.cell] = -1;
        }
        m_trail.resize(dec.trailStart);
        
        // on restaure l'état de la cellule qui a causé le backtracking
        possible[dec.cell] = dec.prevPoss;
        counts[dec.cell] = dec.prevCount;
        collapsed[dec.cell] = false;
        result[dec.cell] = -1;
        propStack.clear();

        // on essaie une autre option pour cette même cellule
        int sel = weightedPick(dec.cell, possible[dec.cell], dec.triedStates, rng);
        if (sel < 0) return undo(possible, counts, collapsed, propStack, result, rng);
        
        dec.triedStates.set(sel);
        m_decisions.push_back(dec);
        
        if (!collapseCell(dec.cell, sel, possible, counts, collapsed, propStack, result)) 
            return undo(possible, counts, collapsed, propStack, result, rng);
            
        return propagate(possible, counts, collapsed, propStack) || undo(possible, counts, collapsed, propStack, result, rng);
    }

    int TerrainGenerator::weightedPick(int ci, const BitSet& currentPossible, const BitSet& excluded, Rng& rng) {
        int total = 0;
        currentPossible.forEach([&](int s) {
            if (!excluded.test(s)) total += std::max(1, TILES[m_states[s].type].weight);
        });
        
        if (total == 0) return -1;
        int r = std::min((int)(rng.next01() * total), total - 1);
        int picked = -1;
        
        currentPossible.forEach([&](int s) {
            if (picked >= 0 || excluded.test(s)) return;
            r -= std::max(1, TILES[m_states[s].type].weight);
            if (r < 0) picked = s;
        });
        return picked;
    }

    int TerrainGenerator::lowestEntropy(const std::vector<int>& counts, const std::vector<bool>& collapsed, Rng& rng) {
        int best = -1;
        int bestCount = (int)m_states.size() + 1;
        for (size_t i = 0; i < m_coords.size(); i++) {
            if (collapsed[i] || counts[i] == 0) continue;
            int c = counts[i];
            // on choisit la cellule avec le moins d'options (entropie minimale)
            if (c < bestCount || (c == bestCount && rng.next01() < 0.3f)) {
                bestCount = c;
                best = (int)i;
            }
        }
        return best;
    }

    // --- fonction principale de génération ---

    std::vector<PacketMapTile> TerrainGenerator::generate() {
        const int cellCount = (int)m_coords.size();
        const int stateCount = (int)m_states.size();
        
        std::vector<BitSet> possible(cellCount);
        std::vector<int> counts(cellCount, stateCount);
        std::vector<bool> collapsed(cellCount, false);
        std::vector<int> result(cellCount, -1);
        std::vector<int> propStack;
        
        BitSet allBits;
        for (int s = 0; s < stateCount; s++) allBits.set(s);
        for (int i = 0; i < cellCount; i++) possible[i] = allBits;

        // application du masque de relief (réactivé pour forcer des grands plateaux cohérents)
        applyReliefMask(possible, counts);

        Rng rng((uint32_t)m_seed ^ 0x9e3779b9u);
        int backtracks = 0;
        const int maxBacktracks = 20000;

        // force le centre en herbe pour avoir un point de départ propre
        int grassZero = -1;
        for (int s = 0; s < stateCount; s++) {
            if (m_states[s].type == T_GRASS && m_states[s].rotation == 0 && m_states[s].level == 0) {
                grassZero = s; break;
            }
        }
        
        // on cherche l'index de (0,0)
        int centerIdx = -1;
        for (size_t i = 0; i < m_coords.size(); i++) if (m_coords[i].q == 0 && m_coords[i].r == 0) { centerIdx = (int)i; break; }

        if (centerIdx >= 0 && grassZero >= 0) {
            collapseCell(centerIdx, grassZero, possible, counts, collapsed, propStack, result);
            if (!propagate(possible, counts, collapsed, propStack)) {
                // si le centre pose problème, on retourne une map d'herbe simple en fallback
                std::vector<PacketMapTile> out(cellCount);
                for (int i = 0; i < cellCount; i++) {
                    out[i] = {};
                    out[i].q = (int16_t)m_coords[i].q; out[i].r = (int16_t)m_coords[i].r;
                    std::strncpy(out[i].mesh, "hex_grass", sizeof(out[i].mesh) - 1);
                }
                return out;
            }
        }

        // placement de l'océan sur les bords selon le pourcentage d'eau voulu
        if (m_waterPercent > 0) {
            int waterState = -1;
            for (int s = 0; s < stateCount; s++) {
                if (m_states[s].type == T_WATER && m_states[s].rotation == 0 && m_states[s].level == 0) {
                    waterState = s; break;
                }
            }

            if (waterState >= 0) {
                // on force TOUTES les cellules du bord extérieur en eau
                // cela garantit que la carte forme une île naturelle
                std::vector<int> borderRing;
                for (int i = 0; i < cellCount; i++) {
                    if (hexDist(m_coords[i].q, m_coords[i].r) == m_radius) {
                        borderRing.push_back(i);
                    }
                }
                for (int idx : borderRing) {
                    if (!collapsed[idx]) {
                        collapseCell(idx, waterState, possible, counts, collapsed, propStack, result);
                    }
                }
                propagate(possible, counts, collapsed, propStack);

                // on restreint l'anneau intérieur (radius-1) à eau ou côtes uniquement
                // cela force une zone de transition naturelle avant d'atteindre les terres
                if (m_radius > 1) {
                    for (int i = 0; i < cellCount; i++) {
                        if (hexDist(m_coords[i].q, m_coords[i].r) != m_radius - 1) continue;
                        if (collapsed[i]) continue;
                        bool changed = false;
                        for (int s = 0; s < stateCount; s++) {
                            if (!possible[i].test(s)) continue;
                            const char* nm = TILES[m_states[s].type].name;
                            bool isWaterOrCoast = (std::strstr(nm, "WATER") || std::strstr(nm, "COAST"));
                            if (!isWaterOrCoast) {
                                possible[i].clear(s);
                                counts[i]--;
                                m_trail.push_back({ i, s });
                                changed = true;
                            }
                        }
                        if (changed && counts[i] > 0) propStack.push_back(i);
                    }
                    propagate(possible, counts, collapsed, propStack);
                }
            }
        }

        // boucle principale de collapse itératif
        while (true) {
            int target = lowestEntropy(counts, collapsed, rng);
            if (target < 0) break; // terminé !

            BitSet emptyExcl;
            m_decisions.push_back({ target, possible[target], counts[target], m_trail.size(), emptyExcl });
            
            int sel = weightedPick(target, possible[target], m_decisions.back().triedStates, rng);
            if (sel < 0) {
                if (++backtracks > maxBacktracks || !undo(possible, counts, collapsed, propStack, result, rng)) break;
                continue;
            }
            
            m_decisions.back().triedStates.set(sel);
            if (!collapseCell(target, sel, possible, counts, collapsed, propStack, result) || 
                !propagate(possible, counts, collapsed, propStack)) {
                if (++backtracks > maxBacktracks || !undo(possible, counts, collapsed, propStack, result, rng)) break;
            }
        }

        // transformation des états en paquets réseau pour les clients
        std::vector<PacketMapTile> out;
        out.reserve(cellCount);
        for (int i = 0; i < cellCount; i++) {
            int si = result[i];
            if (si < 0) {
                // si une cellule n'est pas remplie, on prend la première option possible ou de l'herbe
                if (!possible[i].empty()) possible[i].forEach([&](int s) { if (si < 0) si = s; });
                if (si < 0) si = grassZero;
            }
            const auto& s = m_states[si];
            PacketMapTile packet{};
            packet.q = (int16_t)m_coords[i].q;
            packet.r = (int16_t)m_coords[i].r;
            packet.rotation = (uint8_t)((s.rotation % 6 + 6) % 6);
            packet.level = (uint8_t)std::clamp(s.level, 0, 255);
            
            float biomeNoise = fbm(m_coords[i].q * 0.08f + 12.3f, m_coords[i].r * 0.08f + 45.6f, 3);
            uint8_t biome = 0; // spring
            if (biomeNoise > 0.65f) biome = 3; // winter
            else if (biomeNoise > 0.45f) biome = 2; // fall
            else if (biomeNoise > 0.30f) biome = 1; // summer
            packet.biome = biome;

            std::memset(packet.mesh, 0, sizeof(packet.mesh));
            std::strncpy(packet.mesh, TILES[s.type].mesh, sizeof(packet.mesh) - 1);
            out.push_back(packet);
        }

#if defined(__GLIBC__)
        malloc_trim(0); // libère la mémoire inutilisée
#endif
        return out;
    }

} // namespace terrain
