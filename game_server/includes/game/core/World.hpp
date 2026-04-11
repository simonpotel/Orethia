#ifndef WORLD_HPP
#define WORLD_HPP

#include <string>

class Game;

// charge la logique monde
class World {
public:
    // charge le monde par défaut dans la partie
    static void loadDefault(Game& game);
};

#endif
