# Authoritative Server / Client Prediction/Interpolation

![WebSocket](https://img.shields.io/badge/WebSocket-010101?style=for-the-badge&logo=socketdotio&logoColor=white)
![C++](https://img.shields.io/badge/c++-%2300599C.svg?style=for-the-badge&logo=c%2B%2B&logoColor=white)
![TypeScript](https://img.shields.io/badge/typescript-%23007ACC.svg?style=for-the-badge&logo=typescript&logoColor=white)

## Authoritative Server

Le serveur est la seule source de vérité. Toutes les entités ont leur état géré côté serveur. Le client ne fait que prédire et afficher selon les instructions reçues.

### Game Loop Thread

Un thread dédié gère la logique du monde de manière synchrone, indépendamment des connexions clients.

```cpp
void Game::runAuthoritativeLoop() {
    while (isRunning) { // boucle tant que le jeu est actif
        float deltaTime = calculateDeltaTime(); // mesure du temps entre deux frames
        updateAuthoritativeSystems(deltaTime); // mise à jour de l'IA et de la physique
        std::this_thread::sleep_for(std::chrono::milliseconds(16)); // maintien à ~60 FPS
    }
}
```

### State Synchronization

Pour éviter que le client et le serveur ne divergent trop sur le long terme, une synchronisation forcée est envoyée régulièrement.

```cpp
static float syncTimer = 0.0f; // timer local
syncTimer += deltaTime; // incrémentation par le delta de la frame

if (syncTimer >= 0.5f) { // toutes les 500ms
    syncTimer = 0.0f; // reset du timer
    for (auto& pair : entities) { // pour chaque entité du jeu
        broadcastEntityPosition(pair.second.get()); // envoi de la position réelle (correction de dérive)
    }
}
```

---

## Callback System

Le système de callbacks permet de ne broadcaster que ce qui est nécessaire (Granular Updates), réduisant ainsi drastiquement la bande passante.

### Setup dans Game::addEntity

```cpp
// configuration automatique des déclencheurs réseau à la création
entity->setPositionCallback([this](Entity* e) { broadcastEntityPosition(e); }); // broadcast si position change
entity->setRotationCallback([this](Entity* e) { broadcastEntityRotation(e); }); // broadcast si rotation change
entity->setMoveCallback([this](Entity* e) { broadcastEntityMove(e); }); // broadcast lors d'un nouveau trajet
```

---

## Packet S2C_ENTITY_MOVE

C'est la pièce maîtresse de l'autorité serveur optimisée. Un seul packet définit tout un segment de vie de l'entité.

```cpp
struct PacketEntityMove {
    int id; // identifiant unique de l'entité
    float destX, destY, destZ; // destination finale du mouvement
    float velX, velY, velZ; // vélocité à appliquer par le client
    int moveAnimId; // animation à jouer pendant le trajet (ex: walk)
    int finalAnimId; // animation à jouer à l'arrivée (ex: idle)
};
```

### Principe de fonctionnement

1.  **Instruction Unique** : Le serveur calcule un trajet et envoie un seul packet `S2C_ENTITY_MOVE`.
2.  **Autonomie Client** : Le client reçoit la destination et la vélocité. Il déplace l'entité de manière fluide.
3.  **Animation Prédictive** : Le client joue `moveAnimId` immédiatement et switch sur `finalAnimId` dès qu'il détecte localement qu'il a atteint la destination.

---

## IA & Mouvement (Essential Logic)

Chaque entité gère son comportement. Voici l'IA simplifiée d'un cheval en patrouille.

```cpp
void onTick(float dt) {
    if (distSq(dest, pos) < 0.2f) { // si distance à destination < 0.2
        stopMovement(); // arrêt du cheval
    } else {
        state.x += state.velX * dt; // prédiction serveur : avance x
        state.z += state.velZ * dt; // prédiction serveur : avance z
    }
}

void stopMovement() {
    state.velX = state.velZ = 0; // annulation de la vitesse
    state.animId = 12; // passage en mode idle interne
}

void moveTo(float dx, float dz) {
    setRotation(0.0f, atan2(dx, dz), 0.0f); // orientation vers la cible
    setMove(dx, 0, dz, vx, 0, vz, 9, 12); // envoi trajet + config anims (walk=9, idle=12)
}
```

---

## Client-Side Prediction

Le client ne se contente pas d'afficher des positions, il "joue" la physique dictée par le serveur.

### Dead Reckoning

Le client avance les entités localement en utilisant la vélocité.

```typescript
if (e.velX !== 0 || e.velZ !== 0) { // si l'entité dispose d'une vitesse
    localPos.x += e.velX * delta; // avance sur l'axe X
    localPos.z += e.velZ * delta; // avance sur l'axe Z
}
```

### Server Reconciliation

Si le client diverge de la réalité du serveur (latence, collision), il se recalibre doucement.

```typescript
const drift = localPos.distanceTo(serverPos); // calcul de l'écart
if (drift > 0.5) { // si l'écart dépasse le seuil de tolérance
    const strength = Math.min(drift * 0.02, 0.15); // calcul de la force de correction
    localPos.lerp(serverPos, strength); // interpolation vers la vérité serveur
}
```

### Animation Handling (Local)

Le client gère les transitions d'animations sans attendre de packet de "confirmation d'arrivée".

```typescript
// déclenché lors d'un changement de trajet
useEffect(() => {
    setLocalAnimId(e.animId); // application immédiate manuel (ex: walk)
}, [e.animId, e.destX, e.destZ]); // surveille destination + type anim

// déclenché par le hook d'interpolation à l'arrivée
const onArrival = (finalId) => {
    setLocalAnimId(finalId); // switch local vers l'animation finale (ex: idle)
};
```

---

## Interpolation Techniques

Pour garantir un rendu smooth, nous utilisons deux types d'interpolations :

-   **Lerp (Linear)** : Pour la position et le scale (`localPos.lerp(target, 0.1)`).
-   **Slerp (Spherical Linear)** : Pour la rotation via Quaternions (`quaternion.slerp(target, 0.15)`), évitant les saccades lors des virages.

---

## Bandwidth Optimization

L'architecture actuelle minimise le trafic :
-   **Zéro packet au stop** : Le client s'arrête de lui-même.
-   **Sync massive** uniquement si drift important.
-   **Packet granulaire** : On ne renvoie pas tout l'état de l'entité à chaque changement.

---

## Références

-   [Valve - Source Multiplayer Networking](https://developer.valvesoftware.com/wiki/Source_Multiplayer_Networking)
-   [Gabriel Gambetta - Client-Side Prediction](https://www.gabrielgambetta.com/client-side-prediction-server-reconciliation.html)
