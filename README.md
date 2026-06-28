# Sudoku - Full-Stack Application

A comprehensive, full-stack Sudoku web application featuring user authentication, game state management, and persistent gameplay data. Built with a modern React frontend and a robust Spring Boot backend.

## Table of Contents

| Section                              | Description                             |
| ------------------------------------ | --------------------------------------- |
| [Features](#features)               | Interactive gameplay, Auth, State tracking |
| [Tech Stack](#tech-stack)           | React, Spring Boot, MySQL               |
| [Architecture](#architecture)       | System design & Data flow diagrams      |
| [Structure](#project-structure)     | Codebase organization & modules         |
| [Getting Started](#getting-started) | Setup guide for Backend & Frontend      |
| [API Docs](#api-documentation)      | REST Endpoints & Usage                  |
| [Screenshots](#screenshots)         | App preview                             |
| [Contributing](#contributing)       | Guidelines for contributing             |

## Features

### Core Functionality

- **Interactive Sudoku Game** - Play classic Sudoku with move validation, undo capabilities, and intelligent hints.
- **User Authentication** - Secure user registration and login to track personal progress and statistics.
- **Game State Management** - Start new games, resume stored games automatically, and track progress (board, mistakes, notes).
- **Dynamic Difficulties** - Multiple difficulty levels ranging from Easy to Extreme.
- **User Statistics** - Comprehensive tracking of total games played, games won, and best completion times per difficulty.
- **Note Mode** - Pencil in possibilities in empty cells, just like on paper.
- **Responsive Design** - Styled with modern CSS and React-Bootstrap to provide a seamless experience on both desktop and mobile devices.
- **Celebration Animations** - React-Confetti triggers upon successfully solving a puzzle.

## Tech Stack

### Frontend

| Technology          | Purpose                             |
| ------------------- | ----------------------------------- |
| **React 19.2**      | UI framework with hooks and state   |
| **Vite**            | Build tool and fast dev server      |
| **React-Bootstrap** | UI component library and styling    |
| **CSS Modules**     | Component-scoped styling            |
| **Fetch API**       | HTTP client for REST API calls      |
| **React-Confetti**  | Celebration animations              |

### Backend

| Technology           | Purpose                            |
| -------------------- | ---------------------------------- |
| **Spring Boot 3.5.5**| Java application framework         |
| **Spring Data JPA**  | Database ORM                       |
| **Hibernate**        | ORM Implementation                 |
| **MySQL**            | Primary relational database        |
| **Lombok**           | Boilerplate reduction              |
| **Jackson**          | JSON serialization                 |
| **Java Validation**  | Securing data integrity            |

## Architecture

### System Architecture

```mermaid
graph TD
    Client[Client Browser - React App]
    Backend[Backend Server - Spring Boot]
    DB[(MySQL Database)]

    Client -->|HTTP/REST| Backend
    Backend --> DB
```

### Frontend Architecture

```text
src/
├── components/            # Reusable UI components
│   ├── Auth/              # Login & Register pages
│   ├── DifficultySelector/# Difficulty selection buttons
│   ├── Footer/            # Page footer
│   ├── GamePanel/         # Timer, mistakes, tools (undo/hint/note) & numpad
│   ├── Grid/              # Interactive 9x9 Sudoku board
│   ├── HintModal/         # Dialog showing smart hint explanations
│   └── VictoryModal/      # Post-game statistics and celebration
│
├── hooks/                 # Custom React hooks
│   └── useSudokuGame.js   # Core game logic, state, and API integration
│
├── services/              # API service layer
│   └── api.js             # Fetch wrappers and endpoints mapping
│
├── utils/                 # Shared utilities
│   ├── gameConstants.js   # Grid sizes, max hints, max mistakes
│   └── sudokuHelpers.js   # Time formatting, local storage management
│
└── App.jsx                # Root component and layout wrapper
```

### Backend Architecture

```text
src/main/java/com/sudoku/
├── config/
│   └── WebConfig.java            → CORS configuration mapping
│
├── constants/
│   └── GameConstants.java        → Global game constraints (GRID_SIZE, MAX_MISTAKES)
│
├── controller/
│   ├── GameController.java       → REST endpoints for game actions (start, move, hint)
│   └── UserController.java       → REST endpoints for auth & statistics
│
├── dto/                          # Data Transfer Objects (powered by Lombok)
│   ├── request/                  # LoginRequest, MoveRequest, RegisterRequest
│   ├── response/                 # AuthResponse, GameResponse, HintResponse
│   └── GameState.java            → Structured state payload
│
├── entity/
│   ├── Game.java                 → JPA entity for active & completed games
│   └── User.java                 → JPA entity for user profiles & stats
│
├── enums/
│   ├── Difficulty.java           → Enums for game difficulty levels
│   ├── GameStatus.java           → IN_PROGRESS, COMPLETED, ABANDONED
│   └── UserType.java             → ANONYMOUS, REGISTERED
│
├── exception/
│   └── GameExceptions.java       → Custom business exceptions
│
├── mapper/
│   └── GameMapper.java           → Converts entities to/from DTOs & JSON serialization
│
├── repository/
│   ├── GameRepository.java       → JPA queries for games
│   └── UserRepository.java       → JPA queries for users
│
├── service/
│   ├── GameService.java          → Core game business logic (moves, undo, hints)
│   └── UserService.java          → User management & statistics aggregation
│
└── util/
    ├── BoardValidator.java       → Validates Sudoku moves
    ├── PuzzleGenerator.java      → Generates valid boards & removes cells
    └── SmartHintGenerator.java   → Calculates logical hints for the player
```

## Project Structure

```text
Sudoku/
├── Frontend/                     # React application
│   ├── public/                   # Static assets
│   ├── src/
│   │   ├── components/           # React components
│   │   ├── hooks/                # Custom logic hooks
│   │   ├── services/             # API service layer
│   │   ├── utils/                # Helper functions
│   │   ├── App.jsx               # Root component
│   │   ├── App.css               # Root component styles
│   │   ├── main.jsx              # React entry point
│   │   └── index.css             # Global styles
│   ├── package.json
│   ├── vite.config.js            # Vite configuration + API proxy
│   └── index.html
│
└── Backend/                              # Spring Boot application
    ├── src/main/java/com/sudoku/
    │   ├── config/                       # CORS config
    │   ├── controller/                   # REST controllers
    │   ├── entity/                       # Database entities
    │   ├── repository/                   # JPA repositories
    │   ├── service/                      # Business logic
    │   ├── dto/                          # Request/Response models
    │   └── SudokuApplication.java        # Spring Boot main class
    ├── src/main/resources/
    │   ├── application.properties        # DB config, server port
    ├── mvnw / mvnw.cmd                   # Maven wrapper
    └── pom.xml                           # Maven dependencies
```

## Getting Started

### Prerequisites

- Node.js 18+ and npm
- Java 17+
- MySQL 8.0+

### Backend Setup

1. Clone the repository:
   ```bash
   git clone https://github.com/TrinadhGorrela/sudoku-react-springboot.git
   cd Sudoku/Backend
   ```
2. Create MySQL database:
   ```sql
   CREATE DATABASE sudoku_db;
   ```
3. Configure `application.properties`:

   Update the database credentials in `Backend/src/main/resources/application.properties` if they differ from the defaults:
   ```properties
   spring.datasource.url=jdbc:mysql://localhost:3306/sudoku_db
   spring.datasource.username=root
   spring.datasource.password=your_password
   spring.jpa.hibernate.ddl-auto=update
   server.port=8080
   ```

4. Build and run using the Maven Wrapper:
   ```bash
   # On Windows
   ./mvnw.cmd spring-boot:run
   
   # On macOS/Linux
   ./mvnw spring-boot:run
   ```
   Backend runs on `http://localhost:8080`

### Frontend Setup

1. Navigate to frontend:
   ```bash
   cd ../Frontend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Start dev server:
   ```bash
   npm run dev
   ```
   Frontend runs on `http://localhost:5173` (with Vite proxying API calls to 8080)

## API Documentation

### User Endpoints

| Method | Endpoint                        | Description                        |
| ------ | ------------------------------- | ---------------------------------- |
| POST   | `/api/user/register`            | Register new user                  |
| POST   | `/api/user/login`               | Login and return user info         |
| GET    | `/api/user/{userId}/stats`      | Retrieve comprehensive user stats  |

### Game Endpoints

| Method | Endpoint                            | Description             |
| ------ | ----------------------------------- | ----------------------- |
| POST   | `/api/game/start?difficulty=MEDIUM` | Create a new game       |
| GET    | `/api/game/{gameId}`                | Get current board state |
| POST   | `/api/game/{gameId}/move`           | Place a number in cell  |
| POST   | `/api/game/{gameId}/undo`           | Undo the last move      |
| GET    | `/api/game/{gameId}/hint`           | Get a smart logic hint  |
| POST   | `/api/game/{gameId}/validate`       | Validate if game is won |
| DELETE | `/api/game/{gameId}`                | Delete/abandon a game   |

## Screenshots

<div align="center">
  <img src="screenshots/home.png" alt="Home Page" width="800"/>
  <br/>
  <em>Sudoku Application Dashboard</em>
</div>

## Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit changes (`git commit -m 'Add amazing feature'`)
4. Push to branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## Author

**Siva Satya Trinadh Gorrela**

- **Email:** [trinadh.gorrela2004@gmail.com](mailto:trinadh.gorrela2004@gmail.com)
- **LinkedIn:** [Siva Satya Trinadh Gorrela](https://www.linkedin.com/in/trinadhgorrela/)
- **GitHub:** [TrinadhGorrela](https://github.com/TrinadhGorrela)
