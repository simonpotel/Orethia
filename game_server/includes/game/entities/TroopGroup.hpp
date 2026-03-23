#ifndef TROOP_GROUP_HPP
#define TROOP_GROUP_HPP

#include <vector>

class Troop;

// Un groupe de troupes (squad) qui peut être attaché à un camp.
// Les camps peuvent avoir plusieurs groupes; chaque troupe appartient à au plus un groupe.
struct TroopGroup {
    int id = 0;
    int ownerId = 0;          // 0 = neutre / non assigné
    int attachedCampId = -1;  // -1 = en transit / non attaché
    std::vector<Troop*> troops;

    bool empty() const { return troops.empty(); }
};

#endif

