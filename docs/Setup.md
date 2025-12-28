# Setup

![Docker](https://img.shields.io/badge/docker-%230db7ed.svg?style=for-the-badge&logo=docker&logoColor=white)
![CMake](https://img.shields.io/badge/CMake-%23008FBA.svg?style=for-the-badge&logo=cmake&logoColor=white)
![React](https://img.shields.io/badge/react-%2320232a.svg?style=for-the-badge&logo=react&logoColor=%2361DAFB)
![C++](https://img.shields.io/badge/c++-%2300599C.svg?style=for-the-badge&logo=c%2B%2B&logoColor=white)

## Développement

### Serveur Docker + Client local (recommandé)

```bash
# lance le serveur avec hot-reload
docker compose --profile dev up -d --build

# lance le client avec hmr
cd client && npm install && npm run dev
```

> - Serveur : `ws://localhost:3041`
> - Client : `http://localhost:3040`

### Arrêter le serveur dev

```bash
docker compose --profile dev down
```

---

## Production

Lance l'environnement complet optimisé (serveur compilé + client nginx) :

```bash
docker compose --profile prod up -d --build
```

### Arrêter la prod

```bash
docker compose --profile prod down
```

> - Client : `http://localhost:3040`
> - Serveur : `ws://localhost:3041`

---

## Commandes utiles

| Commande | Description |
|----------|-------------|
| `docker compose --profile dev up -d --build` | Dev avec hot-reload serveur |
| `docker compose --profile prod up -d --build` | Production optimisée |
| `docker compose --profile dev down` | Arrêter le dev |
| `docker compose --profile prod down` | Arrêter la prod |
| `docker compose logs -f` | Logs en temps réel |
| `docker compose ps` | État des containers |
