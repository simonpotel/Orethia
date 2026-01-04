# Climatic : Seasons Of War

<img src="./client/public/logo.png" alt="Logo" />

### Frontend
![React](https://img.shields.io/badge/react-%2320232a.svg?style=for-the-badge&logo=react&logoColor=%2361DAFB)
![TypeScript](https://img.shields.io/badge/typescript-%23007ACC.svg?style=for-the-badge&logo=typescript&logoColor=white)
![TailwindCSS](https://img.shields.io/badge/tailwindcss-%2338B2AC.svg?style=for-the-badge&logo=tailwind-css&logoColor=white)
![Threejs](https://img.shields.io/badge/threejs-black?style=for-the-badge&logo=three.js&logoColor=white)
![Jest](https://img.shields.io/badge/-jest-%23C21325?style=for-the-badge&logo=jest&logoColor=white)

### Backend
![C++](https://img.shields.io/badge/c++-%2300599C.svg?style=for-the-badge&logo=c%2B%2B&logoColor=white)
![CMake](https://img.shields.io/badge/CMake-%23008FBA.svg?style=for-the-badge&logo=cmake&logoColor=white)
![GoogleTest](https://img.shields.io/badge/GoogleTest-4285F4?style=for-the-badge&logo=google&logoColor=white)
![WebSockets](https://img.shields.io/badge/WebSockets-000000?style=for-the-badge&logo=socket.io&logoColor=white)

### Système & Infrastructure
![Docker](https://img.shields.io/badge/docker-%230db7ed.svg?style=for-the-badge&logo=docker&logoColor=white)
![Nginx](https://img.shields.io/badge/nginx-%23009639.svg?style=for-the-badge&logo=nginx&logoColor=white)
![GitHub Actions](https://img.shields.io/badge/github%20actions-%232671E5.svg?style=for-the-badge&logo=githubactions&logoColor=white)
![Jenkins](https://img.shields.io/badge/jenkins-%232C5263.svg?style=for-the-badge&logo=jenkins&logoColor=white)
![Cloudflare Zero Trust](https://img.shields.io/badge/Cloudflare%20Zero%20Trust-F38020?style=for-the-badge&logo=Cloudflare&logoColor=white)

### Modélisation & Assets
![Blender](https://img.shields.io/badge/blender-%23F5792A.svg?style=for-the-badge&logo=blender&logoColor=white)
![GLTF](https://img.shields.io/badge/GLTF-FF3100.svg?style=for-the-badge&logo=khronosgroup&logoColor=white)

## Documentation

| Document | Description | Utilité |
|----------|-------------|---------|
| [Setup](docs/Setup.md) | Guide d'installation rapide des environnements de développement et de production. | Lancer le projet localement avec hot-reload (Docker/Vite) ou déployer la stack complète. |
| [Réseau](docs/Net.md) | Architecture technique de la couche de transport habitée par le protocole WebSocket. | Comprendre le handshake, le décodage binaire des frames et le système de dispatching de messages. |
| [CI/CD](docs/CICD.md) | Infrastructure d'automatisation incluant Jenkins, GitHub Actions et les tests unitaires GoogleTest. | Suivre le pipeline de compilation, de tests et le déploiement continu vers la production. |
| [Ajout d'Entité](docs/AddEntity.md) | Workflow complet pour intégrer de nouveaux modèles 3D et programmer des comportements IA. | Créer une nouvelle classe d'entité, gérer ses animations et son autonomie via le système de Tick. |
| [Modèles](docs/Models.md) | Pipeline des assets 3D, format GLB/GLTF et gestion du rendu (instancing vs animations). | Gérer l'export Blender, le chargement dynamique et l'optimisation des performances de rendu. |
| [Authoritative Server](docs/AuthoritativeServer.md) | Concepts fondamentaux de l'état faisant autorité, de la prédiction client et de l'interpolation. | Maîtriser la synchronisation d'état fluide, la réconciliation serveur et la réduction de bande passante. |
| [Tests Server](docs/ServerTests.md) | Suite de tests automatisés Google Test pour valider la performance du serveur sous charge. | Exécuter les tests de charge avec CTest, comprendre les métriques et valider la stabilité du serveur. |
| [Daemon](docs/Daemon.md) | Plateforme client headless C++ modulaire. | Permet la création de tests rapides graphic-less, intégration de LLM ou ML dans le jeu. |
