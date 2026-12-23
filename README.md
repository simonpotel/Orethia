# Orethia

A real-time strategy game played in the browser, where Viking commanders capture camps, raise armies and fight for a procedurally generated hexagonal map, against other players or AI.

![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![C++](https://img.shields.io/badge/C++-00599C?style=for-the-badge&logo=cplusplus&logoColor=white)
![CMake](https://img.shields.io/badge/CMake-064F8C?style=for-the-badge&logo=cmake&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-646CFF?style=for-the-badge&logo=vite&logoColor=white)
![React](https://img.shields.io/badge/React-61DAFB?style=for-the-badge&logo=react&logoColor=black)
![NestJS](https://img.shields.io/badge/NestJS-E0234E?style=for-the-badge&logo=nestjs&logoColor=white)
![Three.js](https://img.shields.io/badge/Three.js-000000?style=for-the-badge&logo=threedotjs&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)
![Socket.IO](https://img.shields.io/badge/Socket.IO-010101?style=for-the-badge&logo=socketdotio&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?style=for-the-badge&logo=postgresql&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-2496ED?style=for-the-badge&logo=docker&logoColor=white)
![GitHub Actions](https://img.shields.io/badge/GitHub_Actions-2088FF?style=for-the-badge&logo=githubactions&logoColor=white)
![Jenkins](https://img.shields.io/badge/Jenkins-D24939?style=for-the-badge&logo=jenkins&logoColor=white)
![Blender](https://img.shields.io/badge/Blender-E87D0D?style=for-the-badge&logo=blender&logoColor=white)

![An army crossing the island between two camps](docs/public/screenshots/battle.webp)

<img src="client/public/photos/ARVR.webp" alt="The Orethia team holding a Meta Quest 3 headset" width="600" />

*The Orethia team, with the Meta Quest 3 used for the AR and VR version.*

---

## Table of Contents

- [Stack](#stack)
- [Screenshots](#screenshots)
- [Features](#features)
- [Architecture](#architecture)
- [Installation](#installation)
- [Usage](#usage)
- [Project Structure](#project-structure)
- [Documentation](#documentation)
- [Glossary](#glossary)
- [License](#license)

---

## Stack

| Layer | Technology | Version |
|---|---|---|
| Client | React / TypeScript / Vite | 19.2.3 / 5.9.3 / 7.3.0 |
| 3D and XR | Three.js / React Three Fiber / Drei / React Three XR | 0.173.0 / 9.4.2 / 10.7.7 / 6.6.29 |
| Client styling and state | Tailwind CSS / Zustand / i18next | 4.1.18 / 5.0.9 / 26.2.0 |
| Game server | C++ / CMake / OpenSSL / libcurl | 17 / 3.15+ / — / — |
| Auth server | NestJS / Socket.IO / argon2 | 10.4.22 / 4.8.1 / 0.41.1 |
| Database | PostgreSQL | 16 |
| Documentation site | Next.js / Mermaid | 16.1.6 / 11.14.0 |
| Tests | Jest / GoogleTest | 29.7.0 / 1.14.0 |
| Delivery | Docker Compose / GitHub Actions / Jenkins | v2 / — / — |
| Hosting | Nginx / Cloudflare Zero Trust | — |
| Assets | Blender / glTF / Midjourney | — / 2.0 / — |

---

## Screenshots

| ![The whole island, with its camps, ports and biomes](docs/public/screenshots/island.webp) | ![Troops capturing an enemy camp on the coast](docs/public/screenshots/capture.webp) |
|---|---|
| **Generated island** | **Camp capture** |
| ![A transport unloading troops on a small island at night](docs/public/screenshots/landing.webp) | ![An army attacking a port at night](docs/public/screenshots/night-assault.webp) |
| **Landing on a small island** | **Night assault** |
| ![Two troops crossing the snow biome](docs/public/screenshots/snow.webp) | ![The battlefield at dusk](docs/public/screenshots/dusk.webp) |
| **Snow biome** | **Dusk** |
| ![The map in augmented reality, with tracked hands](client/public/photos/ARRender.webp) | ![The daily avatars in the shop](docs/public/screenshots/shop.webp) |
| **Augmented reality** | **Avatar shop** |

---

## Features

- **Territory control** — capture camps by holding troops in their radius, earn gold from each one, and own every camp of a region for a gold and unit bonus.
- **Land army** — recruit Vikings, Archers, Supports, Healers, Tanks, Anti-Armors and Mortars, each with its own cost, range, speed and formation time.
- **Navy** — build Destroyers, Frigates and Transports at ports; a sunk Transport loses its passengers.
- **Skills** — trigger Bloodlust, Bonebreaker, Bulwark, Hailstorm, Runemend, Siegefall or Warhorn on compatible troops, each with a cooldown.
- **Generated maps** — replay or share a map with its seed, and choose its size, biomes and small islands.
- **Weather and time** — rain, snow and a day and night cycle, synchronized between players.
- **AI opponents** — play against Drengr (easy), Hersir (medium) or Jarl (hard).
- **Game modes** — ranked, unranked, AI training, or a private lobby of up to 9 players joined with a 6-character code.
- **Ranked ladder** — ELO matchmaking and a leaderboard, from Bronze through Silver, Gold, Platinum, Diamond, Champion and Grand Champion to Orethian Legend.
- **Social and shop** — friends, private messages, lobby invitations, and avatars bought with coins earned in matches.
- **VR and AR** — experimental headset support through WebXR.
- **Languages** — English, French, German, Spanish, Italian, Portuguese, Russian and Chinese.

---

## Architecture

```mermaid
flowchart LR
    player([Player]) --> client["client<br/>React, Three.js"]
    reader([Reader]) --> docs["docs<br/>Next.js"]
    client -- "HTTP, Socket.IO<br/>account, social, matchmaking" --> auth["auth_server<br/>NestJS"]
    client -- "binary WebSocket<br/>match" --> game["game_server<br/>C++"]
    game -- "HTTP<br/>token validation, match report" --> auth
    auth -- SQL --> db[("database<br/>PostgreSQL")]
    daemon["daemon<br/>C++ test clients"] -- "binary WebSocket" --> game
```

The game server is the only authority on a running match, and the auth server on everything that outlives it.

---

## Installation

Prerequisites: Docker with Compose v2, and Node.js 22 with npm (the version used by [CI](.github/workflows/ci.yml)).

```bash
git clone https://github.com/simonpotel/Orethia.git
cd Orethia
cp .env.example .env

# database, auth server and game server
docker compose --profile dev up database auth_server-dev game_server-dev -d --build

# client
cd client
npm ci
npm run dev
```

This starts the client on `http://localhost:3040`, with hot reload on the client and both servers.

---

## Usage

Commands run from the repository root.

| Command | Description |
|---|---|
| `docker compose --profile dev logs -f game_server-dev` | Follow the game server logs |
| `docker compose --profile dev up docs-dev -d --build` | Start the documentation site |
| `docker compose --profile dev down` | Stop the development stack |
| `docker compose --profile prod up -d --build` | Build and start the production stack |
| `npm --prefix client run build` | Type-check and build the client |
| `npm --prefix client test` | Run the client tests |
| `npm --prefix client run generate-hitboxes` | Regenerate the model hitboxes used by the game server |
| `npm --prefix client run compress-images` | Compress the client images |
| `npm --prefix client run draco` | Compress the 3D models |
| `npm --prefix auth_server test` | Run the auth server unit and fast HTTP tests, after `npm --prefix auth_server ci` |
| `npm --prefix auth_server run test:integration` | Run the auth server integration tests against a temporary PostgreSQL container |
| `cmake -B game_server/build -S game_server -DBUILD_TESTS=ON` | Configure a native game server build |
| `cmake --build game_server/build` | Build the game server and its tests |
| `ctest --test-dir game_server/build --output-on-failure` | Run the game server tests |
| `cmake -B daemon/build -S daemon && cmake --build daemon/build` | Build the test client and the load tester |

> The programs in `daemon` connect to the production server by default. Change the host in [Config.hpp](daemon/includes/net/Config.hpp) before running them.

### Services

| Service | Address |
|---|---|
| Client | `http://localhost:3040` |
| Game server | `ws://localhost:3041` |
| Documentation | `http://localhost:3042` |
| Auth server | `http://localhost:3043` |

### Environment Variables

Read from `.env` at the root. Replace the secrets of `.env.example` before any deployment.

| Variable | Description |
|---|---|
| `ENV` | `dev` skips token validation in the game server; never use it in production |
| `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB` | Database created by the container |
| `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` | Database connection of the auth server |
| `VITE_AUTH_SERVER_HOST` | Auth server address used by the browser |
| `AUTH_SERVER_URL` | Auth server address used by the game server |
| `AUTH_SERVER_PEPPER` | Secret added to password hashes |
| `AUTH_SERVER_LOCKOUT_MAX_ATTEMPTS`, `AUTH_SERVER_LOCKOUT_MS` | Failed logins allowed, and lockout duration |
| `CORS_ORIGINS` | Browser origins the auth server accepts |
| `GAME_SERVER_HOST`, `GAME_SERVER_PORT`, `GAME_SERVER_SECURE` | Game server address the auth server gives to players |
| `INTERNAL_API_SECRET` | Secret shared by both servers for match reports |

### Controls

| Input | Action |
|---|---|
| Left click | Select a camp |
| Shift + left click | Add a troop to the selection |
| Right click | Send the selected troops |
| Left drag / right drag / wheel | Pan / rotate / zoom the camera |
| Escape | Open the menu |

---

## Project Structure

| Folder | Role |
|---|---|
| [client](client) | Browser game: interface, 3D rendering, network worker, assets |
| [game_server](game_server) | Match simulation, terrain generation, AI, lobbies |
| [auth_server](auth_server) | Accounts, sessions, social, matchmaking, ranking, shop |
| [database](database) | PostgreSQL image and schema |
| [docs](docs) | Documentation site and its content |
| [daemon](daemon) | Command-line test client and load tester for the game server |

---

## Documentation

The full documentation is published at [docs.orethia.com](https://docs.orethia.com).

| Document | Content |
|---|---|
| [Setup](docs/content/docs/setup.mdx) | Development, native builds and production |
| [Player guide](docs/content/docs/player-guide/overview.mdx) | Rules, units, modes and controls |
| [Client](docs/content/docs/client/architecture.mdx) | Client architecture |
| [Game server networking](docs/content/docs/server/networking.mdx) | Binary protocol and messages |
| [Auth server](docs/content/docs/auth_server/overview.mdx) | Accounts and social backend |
| [GitOps](docs/content/docs/gitops/overview.mdx) | Integration and deployment |
| [Technical documentation (French)](documentation-technique-fr.mdx) | Technical summary in one file |
| [Player manual (French)](manuel-joueur-fr.mdx) | Player manual in one file |

---

## Glossary

| Term | Definition |
|---|---|
| Lobby | Room where players gather before a match |
| Camp | Control point that earns gold, produces units and can be captured |
| Port | Camp on the shore that produces ships |
| Region | Group of neighboring camps that gives a bonus to a player who owns them all |
| Capture | Taking a camp by keeping troops in its radius without its owner present |
| Formation | Delay after recruitment during which a troop can neither move nor fight |
| Troop | Land unit recruited at a camp |
| Skill | Timed power tied to one type of troop |
| ELO | Rating updated after each ranked match, which sets the rank |
| Coins | Currency earned in matches and spent on avatars, separate from in-match gold |

More terms in the [full glossary](docs/content/docs/glossary.mdx).

---

## License

Released under the MIT License. See [LICENSE](LICENSE).

Bundled third-party work keeps its own license:

- [KayKit Medieval Hexagon Pack](client/public/models/KayKit_Medieval_Hexagon_Pack_1.0_EXTRA/License.txt) by Kay Lousberg, CC0.
- Geist and Geist Mono by Vercel, SIL Open Font License 1.1.
- Satoshi by Indian Type Foundry, Fontshare free font license.
