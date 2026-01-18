#ifndef PLAYER_HPP
#define PLAYER_HPP

class Player {
public:
    Player(int id, int initialGold = 0);
    ~Player();

    // infos du joueur
    int getId() const { return id; }
    int getGold() const { return gold; }
    void setGold(int amount) { gold = amount; }

private:
    int id;
    int gold;
};

#endif
