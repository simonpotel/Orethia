# Daemon

![C++](https://img.shields.io/badge/c++-%2300599C.svg?style=for-the-badge&logo=c%2B%2B&logoColor=white)
![CMake](https://img.shields.io/badge/CMake-%23008FBA.svg?style=for-the-badge&logo=cmake&logoColor=white)
![WebSockets](https://img.shields.io/badge/WebSockets-000000?style=for-the-badge&logo=socket.io&logoColor=white)
![Headless](https://img.shields.io/badge/Client-Headless-purple)

Client modulaire headless conçu pour interagir avec le serveur via des messages réseau. Il permet de réaliser des tests de charge massifs et d'automatiser des comportements (IA) sans interface graphique. Daemon peut être déployé indépendamment de l'hôte du jeu.

## Modules & Usages

| Module | Exécutable | Description | Commandes |
|--------|------------|-------------|-----------|
| **Core** | `./daemon` | Client de base pour valider la connectivité et déboguer le protocole. | `cd build && ./daemon` |
| **Stresser** | `./stresser` | Outil de test de charge simulant plus de 1500 clients simultanés sur un lobby. | `./stresser [nb_clients]` |

## IA & Extensions

Daemon permet l'intégration de modules d'intelligence artificielle pour contrôler les entités du jeu ou quelconque modèle de machine learning / algorithme prédéfinis d'actions.

![OpenAI](https://img.shields.io/badge/OpenAI-412991.svg?style=for-the-badge&logo=openai&logoColor=white)
![Google Gemini](https://img.shields.io/badge/Google%20Gemini-8E75B2?style=for-the-badge&logo=google&logoColor=white)
![Ollama](https://img.shields.io/badge/Ollama-black?style=for-the-badge&logo=linux&logoColor=white)
![TensorFlow](https://img.shields.io/badge/TensorFlow-FF6F00?style=for-the-badge&logo=tensorflow&logoColor=white)
![PyTorch](https://img.shields.io/badge/PyTorch-EE4C2C?style=for-the-badge&logo=pytorch&logoColor=white)

Daemon va permettre de définir des fonctions C++ dédiées à l'envoi de messages réseau pour le contrôle d'entités. Grâce à la capture des messages en mode headless, Daemon maintient une représentation précise de l'état du jeu (*Game State*).

Cette abstraction peut être injectée dans un LLM avec un *system prompt* spécifique. Le modèle peut alors choisir de déclencher des "tools" (fonctions C++ exposées) pour piloter une entité en fonction des événements en jeu :
- **Contrôle de navigation** : Gestion de bateaux ou de trajectoires.
- **Commandement d'unités** : Déploiement et micro-management de troupes.
- **Comportements NPC** : Micro-interactions et réactions contextuelles.
- **Dialogues dynamiques** : Interactions textuelles basées sur l'état du monde.

ou toute autre idée sur le jeu.


## Installation

La configuration réseau est modifiable dans `includes/net/Config.hpp`.

```bash
cd daemon
mkdir -p build && cd build
cmake ..
make

# Tester la connectivité
./daemon

# Lancer le stress test (1500+ connexions)
./stresser
```
