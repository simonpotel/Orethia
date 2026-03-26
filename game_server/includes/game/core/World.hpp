#ifndef WORLD_HPP
#define WORLD_HPP

#include <string>

class Game;

// charge le contenu du monde (arbres, fleurs, camps, animaux, bateaux)
class World {
public:
    struct Rng {
        unsigned int state;
        Rng(unsigned int seed) : state(seed) {}

        unsigned int next() {
            state = state * 1664525u + 1013904223u;
            return state;
        }

        // [0, 1)
        float nextFloat() {
            return (next() & 0x7FFFFFFFu) / (float)0x7FFFFFFFu;
        }

        // [min, max)
        float nextFloat(float minV, float maxV) {
            return minV + nextFloat() * (maxV - minV);
        }

        int nextInt(int maxExcl) {
            return (int)(next() % (unsigned int)maxExcl);
        }
    };

    // charge le monde par défaut dans la partie (seed aléatoire)
    static void loadDefault(Game& game);
    
    // charge un monde depuis un fichier json (implémentation future)
    static void loadFromFile(Game& game, const std::string& path);

private:
    static void spawnCamps(Game& game, Rng& rng);
    static void spawnStaticEntities(Game& game, Rng& rng);
    static void spawnFlowers(Game& game, Rng& rng);
    static void spawnGrass(Game& game, Rng& rng);
    static void spawnGlobalForest(Game& game, Rng& rng);
    static void spawnLamps(Game& game);
    static void spawnShips(Game& game);
    static void spawnAnimals(Game& game);
};

#endif
