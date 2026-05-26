#ifndef SKILL_HPP
#define SKILL_HPP

#include <string>

class Game;
class Troop;

struct SkillDef {
    int id;
    int troopType;
    std::string name;
    std::string icon;
    std::string color;
    std::string description;
    float cooldown;
};

class Skill {
public:
    virtual ~Skill() = default;
    virtual const SkillDef& getDef() const = 0;
    virtual void execute(Game& game, int playerId, int troopType) = 0;
};

#endif
