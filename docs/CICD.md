# CI/CD

![GitHub Actions](https://img.shields.io/badge/github%20actions-%232671E5.svg?style=for-the-badge&logo=githubactions&logoColor=white)
![NodeJS](https://img.shields.io/badge/node.js-6DA55F?style=for-the-badge&logo=node.js&logoColor=white)
![CMake](https://img.shields.io/badge/CMake-%23008FBA.svg?style=for-the-badge&logo=cmake&logoColor=white)
![GoogleTest](https://img.shields.io/badge/GoogleTest-4285F4?style=for-the-badge&logo=google&logoColor=white)
![Jenkins](https://img.shields.io/badge/jenkins-%232C5263.svg?style=for-the-badge&logo=jenkins&logoColor=white)

## GitHub Actions

Nous utilisons GitHub Actions pour l'Intégration Continue (CI). Le workflow défini dans `.github/workflows/ci.yml` s'exécute à chaque push sur la branche `main`.

Il parallélise deux jobs :
1.  **Client** : Setup Node.js (v22), installation rapide des dépendances (cache npm) et build du projet React.
2.  **Serveur** : Setup environnement C++, installation des dépendances système, et compilation du serveur avec CMake (accélérée par `ccache`).

Cela garantit que le code compile toujours des deux côtés avant toute fusion.

## GoogleTest

GoogleTest est le framework de tests unitaires C++ choisi pour le serveur.
Il est intégré via CMake et permet de tester automatiquement la logique critique (encodage frames WebSocket, gestion des messages, crypto) pour éviter les régressions.

## Jenkins

Jenkins gère le Déploiement Continu (CD) en production.
Le pipeline défini dans le `Jenkinsfile` effectue les actions suivantes :

1.  **Checkout** : Récupération du code source.
2.  **Gestion Docker** : Arrêt propre des conteneurs précédents.
3.  **Déploiement** : Build et démarrage des nouveaux conteneurs via `docker-compose`.
4.  **Verification** : Health check basique pour s'assurer que les services tournent.

Cela permet de mettre à jour le site de production (`climatic.simonpotel.com`) automatiquement et sans interruption majeure.
