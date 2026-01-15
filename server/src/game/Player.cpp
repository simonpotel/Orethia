#include "game/Player.hpp"

Player::Player(int id, int initialGold) : id(id), gold(initialGold) {}

Player::~Player() {}

int Player::getId() const {
    return id;
}

int Player::getGold() const {
    return gold;
}

void Player::setGold(int amount) {
    gold = amount;
}

void Player::addGold(int amount) {
    gold += amount;
}
