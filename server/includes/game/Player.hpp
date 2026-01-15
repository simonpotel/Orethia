#ifndef PLAYER_HPP
#define PLAYER_HPP

class Player {
public:
    Player(int id, int initialGold = 0);
    ~Player();

    int getId() const;
    int getGold() const;
    void setGold(int gold);
    void addGold(int amount);

private:
    int id;
    int gold;
};

#endif
