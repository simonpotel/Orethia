#ifndef WORLD_HPP
#define WORLD_HPP

#include <string>

class Game;

// charge la logique monde
class World {
public:
    // charge le monde par défaut dans la partie
    static void loadDefault(Game& game);
    
    // charge un monde depuis un fichier json (implémentation future)
    static void loadFromFile(Game& game, const std::string& path);
};

#endif
