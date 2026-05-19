#ifndef PLAYER_HPP
#define PLAYER_HPP

#include <string>

class Player {
public:
    Player(int id, int initialGold = 0, const std::string& pseudo = "", bool isAI = false);
    ~Player();

    // infos du joueur
    int getId() const { return id; }
    int getGold() const { return gold; }
    void setGold(int amount) { gold = amount; }
    const std::string& getPseudo() const { return pseudo; }
    void setPseudo(const std::string& value) { pseudo = value; }
    bool isAI() const { return ai; }

private:
    int id;
    int gold;
    std::string pseudo;
    bool ai;
};

#endif
