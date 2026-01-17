#ifndef WORLDLOADER_HPP
#define WORLDLOADER_HPP

#include <string>
#include <functional>

class Entity;
class Character;
class Game;

// classe responsable du chargement des donn\u00e9es du monde dans une instance Game
// extrait les ~160 lignes de donn\u00e9es du monde depuis Game::loadWorld()
class WorldLoader {
public:
    using EntityCreator = std::function<Entity*(float x, float y, float z, 
                                                  float rotX, float rotY, float rotZ, 
                                                  float scale, int animId, 
                                                  const std::string& model)>;
    
    using CharacterCreator = std::function<Character*(float x, float y, float z, 
                                                       float rotX, float rotY, float rotZ, 
                                                       float scale, int animId, 
                                                       const std::string& model)>;
    
    using MoveCallback = std::function<void(Entity*)>;
    
    // charge le monde par d\u00e9faut dans la game
    static void loadDefault(Game& game);
    
    // charge un monde depuis un fichier json (impl\u00e9mentation future)
    static void loadFromFile(Game& game, const std::string& path);

private:
    static void spawnCamps(Game& game);
    static void spawnStaticEntities(Game& game);
    static void spawnFlowers(Game& game);
    static void spawnGrass(Game& game);
    static void spawnLamps(Game& game);
    static void spawnShips(Game& game);
    static void spawnAnimals(Game& game);
};

#endif
