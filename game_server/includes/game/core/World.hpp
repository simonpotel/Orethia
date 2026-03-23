#ifndef WORLD_HPP
#define WORLD_HPP

#include <string>

class Game;

// charge le contenu du monde (arbres, fleurs, camps, animaux, bateaux)
class World {
public:
    // charge le monde par défaut dans la partie
    static void loadDefault(Game& game);
    
    // charge un monde depuis un fichier json (implémentation future)
    static void loadFromFile(Game& game, const std::string& path);

private:
    // fonctions de spawn pour chaque type d'élément
    static void spawnCamps(Game& game);
    static void spawnStaticEntities(Game& game);
    static void spawnFlowers(Game& game);
    static void spawnGrass(Game& game);
    static void spawnLamps(Game& game);
    static void spawnShips(Game& game);
    static void spawnAnimals(Game& game);
};

#endif
