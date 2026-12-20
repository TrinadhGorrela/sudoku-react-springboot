# Sudoku — Full-Stack Web Application

A full-stack Sudoku web application featuring server-authoritative gameplay, guest play, `@gmail.com` accounts, persistent game state, and player statistics. Built with **React 19 (Vite)**, **Spring Boot 3.5.16**, and **MySQL**.

![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![Spring Boot](https://img.shields.io/badge/Spring_Boot-3.5.16-6DB33F?logo=springboot&logoColor=white)
![Java](https://img.shields.io/badge/Java-17-ED8B00?logo=openjdk&logoColor=white)
![MySQL](https://img.shields.io/badge/MySQL-8-4479A1?logo=mysql&logoColor=white)

<div align="center">
  <br/>
  <img src="screenshots/home.png" alt="Sudoku Application Home Page" width="850"/>
  <br/>
  <em>Sudoku Game Board — Difficulty Selector, Account Menu, Rolling Mistake Counter, Timer &amp; Numpad</em>
</div>

<details>
<summary><strong>More screenshots — How to Play &amp; Quick Tips</strong></summary>
<br/>
<div align="center">
  <img src="screenshots/how-to-play.png" alt="How to Play Sudoku Rules and Controls" width="850"/>
  <br/>
  <em>How to Play — Mini-Board Rules (Row, Column, 3×3 Box) &amp; Keyboard Controls</em>
  <br/><br/>
  <img src="screenshots/quick-tips.png" alt="Sudoku Quick Tips and Footer" width="850"/>
  <br/>
  <em>Quick Tips — Strategy Cards &amp; Application Footer</em>
</div>
</details>

---

## Live Demo

- **Frontend (Vercel):** [https://sudoku-one-steel.vercel.app/](https://sudoku-one-steel.vercel.app/)
- **Backend API (Render):** [https://sudoku-react-springboot.onrender.com](https://sudoku-react-springboot.onrender.com)

> [!NOTE]
> The backend is hosted on Render's free tier and spins down after inactivity (the first request may take 30–60s to wake up).

---

## Table of Contents

- [Live Demo](#live-demo)
- [Engineering Highlights](#engineering-highlights)
- [Features](#features)
- [Tech Stack](#tech-stack)
- [Architecture & Structure](#architecture--structure)
- [Getting Started](#getting-started)
- [Frontend Routes & Shortcuts](#frontend-routes--shortcuts)
- [API Reference](#api-reference)
- [Deployment](#deployment)
- [Author](#author)

---

## Engineering Highlights

- **Server-authoritative gameplay:** The puzzle `solution` never leaves the backend — `GameResponse` exposes only `wrongCells`, `outcome` (`IN_PROGRESS` | `WON` | `LOST`), and server-tracked elapsed time.
- **Pre-generated puzzle bank + algebraic transforms:** 180 verified unique-solution seeds (30 per difficulty) are stored in `puzzles/puzzle-bank.json` and transformed per request (`1–9` digit permutation, row/band & column/stack shuffles, and optional transpose) for microsecond game creation with zero cold-start CPU warmup.
- **In-memory active game cache & coalesced DB writes:** Active games stay in a bounded LRU cache with per-game synchronization so mid-game moves, timer syncs, and notes resolve in memory while coalesced background writes persist to the database (saving synchronously on game creation and completion).
- **Polished, keyboard-first UX:** Smooth vertical odometer mistake counter, completed-digit numpad tickmarks, auto-pause on tab hide or route switch, and full mobile/tablet responsiveness.

---

## Features

- **Gameplay:** Server-side move validation, undo, candidate notes (auto-clearing related notes), smart hints (ignoring wrong cells so real strategies are deduced first), same-value cell highlighting, and completed-digit tickmarks.
- **Outcomes & Modals:** Explicit `WON` / `LOST` (3 mistakes) outcomes, animated star ratings, confetti celebration, board review mode, `"New best time"` detection, and mid-game difficulty-change confirmation.
- **Accounts & Stats:** Instant guest play, or register/sign in (`@gmail.com` unique, `jBCrypt` password hashing, `localStorage` session persistence, password visibility toggle) to track wins and best times on `/stats`.
- **Responsive Visual Guide:** Sudoku.com-inspired **How to play Sudoku** section with mini-board diagrams, shortcut badges, and tips.

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 19, React Router 7, Vite 7, React-Bootstrap / Bootstrap 5, CSS Modules, Fetch API, `react-confetti` |
| **Backend** | Java 17, Spring Boot 3.5.16, Spring Data JPA / Hibernate, Spring Boot Actuator, Jakarta Validation, Lombok, jBCrypt |
| **Database & Infra** | MySQL 8, Docker, Vercel |

---

## Architecture & Structure

```mermaid
graph TD
    Client[Client Browser - React 19 / Vite]
    Backend[REST API - Spring Boot 3.5.16]
    Cache[PuzzleCache Async Pool]
    DB[(MySQL 8 Database)]

    Client -->|HTTP/REST /api| Backend
    Backend --> Cache
    Backend --> DB
```

<details>
<summary><strong>View full project &amp; codebase structure</strong></summary>

```text
Sudoku/
├── Frontend/
│   ├── public/                       # icon.svg, _redirects (Netlify/CF SPA fallback)
│   ├── src/
│   │   ├── components/
│   │   │   ├── Auth/                 # LoginPage, RegisterPage, PasswordInput
│   │   │   ├── ConfirmModal/         # ConfirmNewGameModal
│   │   │   ├── DifficultySelector/   # Difficulty picker
│   │   │   ├── Footer/
│   │   │   ├── GamePanel/            # Rolling mistake counter, timer, tools, numpad
│   │   │   ├── Grid/                 # 9x9 board, notes grid, highlights, pause mask
│   │   │   ├── HintModal/            # Keyboard-accessible hint slides
│   │   │   ├── HowToPlay/            # Mini-board rules, controls, and tips
│   │   │   ├── ResultModal/          # ResultModal, VictoryModal, GameOverModal
│   │   │   └── Stats/                # Player statistics page (/stats)
│   │   ├── hooks/                    # useSudokuGame, useGameActions, useGameTimer
│   │   ├── services/api.js           # Fetch API client (VITE_API_BASE_URL)
│   │   ├── utils/                    # storageManager.js, sudokuHelpers.js
│   │   ├── constants/gameConstants.js
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── .env.production               # Production backend API URL for Vite builds
│   ├── vercel.json                   # Vercel SPA rewrite & security headers
│   └── vite.config.js
├── Backend/
│   ├── src/main/java/com/sudoku/
│   │   ├── config/WebConfig.java
│   │   ├── constants/GameConstants.java
│   │   ├── controller/               # GameController, UserController
│   │   ├── dto/                      # Request & response DTOs + UserStatsDTO
│   │   ├── entity/                   # Game, User
│   │   ├── enums/                    # Difficulty, GameStatus, UserType
│   │   ├── exception/                # GameExceptions, GlobalExceptionHandler
│   │   ├── mapper/GameMapper.java
│   │   ├── model/                    # GameState, MoveHistory
│   │   ├── repository/               # GameRepository, UserRepository
│   │   ├── service/                  # GameService, PuzzleCache, UserService
│   │   ├── util/                     # BoardUtils, BoardValidator, Generators, PuzzleTransformer, SmartHintGenerator
│   ├── src/main/resources/
│   │   ├── puzzles/puzzle-bank.json  # 180 verified seed puzzles across all 6 difficulties
│   │   └── application.properties
│   ├── src/test/java/com/sudoku/     # SudokuLogicTests, SudokuApplicationTests
│   └── Dockerfile                    # Multi-stage Maven + Temurin 17 JRE image
├── screenshots/
│   ├── home.png
│   ├── how-to-play.png
│   └── quick-tips.png
└── README.md
```

</details>

---

## Getting Started

### Prerequisites
- Node.js 18+ and npm
- Java 17+
- MySQL 8+

### 1. Clone & Database Setup

```bash
git clone https://github.com/TrinadhGorrela/sudoku-react-springboot.git
cd Sudoku
```

```sql
CREATE DATABASE sudoku_db;
```

### 2. Backend Setup

```powershell
# Windows (PowerShell)
Copy-Item Backend\.env.example Backend\.env
# Update Backend\.env with your MySQL credentials, then run:
cd Backend
.\mvnw.cmd spring-boot:run
```

```bash
# macOS / Linux
cp Backend/.env.example Backend/.env
cd Backend
./mvnw spring-boot:run
```

Backend runs on `http://localhost:8080`.

### 3. Frontend Setup

```bash
cd Frontend
npm install
npm run dev
```

Frontend runs on `http://localhost:5173` (Vite proxies `/api` to `http://localhost:8080` via `Frontend/vite.config.js`).

### Environment Variables & Tests

<details>
<summary><strong>Environment variables (<code>Backend/.env</code> &amp; <code>Frontend/.env</code>)</strong></summary>

| File | Variable | Description | Default |
| --- | --- | --- | --- |
| `Backend/.env` | `PORT` / `SERVER_PORT` | Backend port (`PORT` takes precedence on PaaS) | `8080` |
| `Backend/.env` | `DB_URL` | MySQL JDBC URL | `jdbc:mysql://localhost:3306/sudoku_db...` |
| `Backend/.env` | `DB_USERNAME` | Database username | `root` |
| `Backend/.env` | `DB_PASSWORD` | Database password | empty |
| `Backend/.env` | `CORS_ALLOWED_ORIGINS` | Comma-separated frontend origins | localhost origins |
| `Backend/.env` | `DDL_AUTO` | Hibernate schema mode (`validate` / `update`) | `validate` |
| `Backend/.env` | `SHOW_SQL` | Log SQL statements | `false` |
| `Frontend/.env` | `VITE_API_BASE_URL` | Backend base URL for split deployments | empty (same-origin `/api`) |

</details>

```bash
# Backend unit tests (SudokuLogicTests)
cd Backend && .\mvnw.cmd test   # or ./mvnw test

# Frontend lint & production build
cd Frontend && npm run lint && npm run build
```

---

## Frontend Routes & Shortcuts

| Route | Page | Behavior |
| --- | --- | --- |
| `/` | Sudoku Board & Guide | Active game, controls, and How to Play |
| `/login` | Sign In | Redirects to `/` when already signed in |
| `/register` | Create Account | Enforces unique `@gmail.com` (usernames may repeat) |
| `/stats` | Player Statistics | Redirects to `/login` for guests |
| `*` | Fallback | Redirects unknown routes to `/` |

| Shortcut | Action |
| --- | --- |
| `1`–`9` | Place digit (or note); resumes timer if paused |
| `Backspace` / `Delete` | Clear selected cell |
| `Arrow keys` | Move selection across cells |
| `N` | Toggle Notes mode (resumes if paused) |
| `Ctrl+Z` / `Cmd+Z` | Undo last move (resumes if paused) |
| `H` | Request smart hint (resumes if paused) |
| `Space` | Pause / Resume timer |
| `Enter` / `Esc` | Advance or apply active hint / dismiss hint modal |

---

## API Reference

### Sample `GameResponse`

```json
{
  "gameId": "a1b2c3d4",
  "difficulty": "medium",
  "mistakes": 1,
  "timeSeconds": 94,
  "timerRunning": true,
  "hintsUsed": 0,
  "completed": false,
  "outcome": "IN_PROGRESS",
  "newBestTime": false,
  "correct": true,
  "wrongCells": [[2, 4]],
  "puzzle": [[5, 3, 0, "..."]],
  "currentBoard": [[5, 3, 4, "..."]],
  "notes": [[[], [], [1, 7], "..."]],
  "hint": null
}
```

<details>
<summary><strong>View all User &amp; Game REST endpoints</strong></summary>

#### User Endpoints
| Method | Endpoint | Description |
| --- | --- | --- |
| `POST` | `/api/user/register` | Register a new user (unique `@gmail.com` required; usernames may repeat) |
| `POST` | `/api/user/login` | Login with `@gmail.com` (or unique username) |
| `GET` | `/api/user/{userId}/stats` | Get user stats & best times per difficulty |

#### Game Endpoints
| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/game/difficulties` | List available difficulty levels |
| `POST` | `/api/game/start?difficulty=MEDIUM&userId={optional}` | Start a new game |
| `GET` | `/api/game/{gameId}` | Get current game state |
| `POST` | `/api/game/{gameId}/move` | Submit a move (`row`, `col`, `value`) |
| `POST` | `/api/game/{gameId}/undo` | Undo last move |
| `POST` | `/api/game/{gameId}/notes` | Save candidate notes |
| `POST` | `/api/game/{gameId}/timer/pause` | Pause timer |
| `POST` | `/api/game/{gameId}/timer/resume` | Resume timer |
| `GET` | `/api/game/{gameId}/hint` | Get smart hint |
| `DELETE` | `/api/game/{gameId}/hint` | Clear active hint |
| `POST` | `/api/game/{gameId}/validate` | Validate current board |
| `DELETE` | `/api/game/{gameId}` | Delete game |

</details>

---

## Deployment

Configure an `index.html` SPA fallback when serving `Frontend/dist` so direct navigation or refreshes on `/login`, `/register`, and `/stats` work cleanly:

- **Backend (Docker):** Deploy `Backend/` using `Backend/Dockerfile`, configure `DB_URL`, `DB_USERNAME`, `DB_PASSWORD`, `DDL_AUTO=validate`, and `CORS_ALLOWED_ORIGINS` (with `/actuator/health` serving healthchecks).
- **Vercel / Netlify / Nginx / Spring Boot SPA fallback:** Included in `Frontend/vercel.json` (`/(.*) -> /index.html`) and `Frontend/public/_redirects` (`/* /index.html 200`), or use `try_files $uri $uri/ /index.html;` on Nginx.

---

## Author

**Siva Satya Trinadh Gorrela**

- **Email:** [trinadh.gorrela2004@gmail.com](mailto:trinadh.gorrela2004@gmail.com)
- **LinkedIn:** [Siva Satya Trinadh Gorrela](https://www.linkedin.com/in/trinadhgorrela/)
- **GitHub:** [TrinadhGorrela](https://github.com/TrinadhGorrela)
