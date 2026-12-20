import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from "react-router-dom";
import Grid from "./components/Grid/Grid";
import GamePanel from "./components/GamePanel/GamePanel";
import DifficultySelector from "./components/DifficultySelector/DifficultySelector";
import HintModal from "./components/HintModal/HintModal";
import useSudokuGame from "./hooks/useSudokuGame";
import VictoryModal from "./components/ResultModal/VictoryModal";
import GameOverModal from "./components/ResultModal/GameOverModal";
import LoginPage from "./components/Auth/LoginPage";
import RegisterPage from "./components/Auth/RegisterPage";
import StatsPage from "./components/Stats/StatsPage";
import ConfirmNewGameModal from "./components/ConfirmModal/ConfirmNewGameModal";
import HowToPlay from "./components/HowToPlay/HowToPlay";
import Footer from "./components/Footer/Footer";
import {
  ServerConnectionCard,
  ServerWakeOverlay,
} from "./components/ServerStatus/ServerStatusCard";
import { gameAPI } from "./services/api";
import { DEFAULT_DIFFICULTIES } from "./constants/gameConstants";
import {
  clearUserSession,
  loadUserSession,
  saveUserSession,
} from "./utils/sudokuHelpers";
import { Dropdown } from "react-bootstrap";
import "./App.css";
import "bootstrap/dist/css/bootstrap.min.css";

function App() {
  const navigate = useNavigate();
  const location = useLocation();
  const [user, setUser] = useState(() => loadUserSession());
  const [difficulties, setDifficulties] = useState(DEFAULT_DIFFICULTIES);
  const [dismissedGameId, setDismissedGameId] = useState(null);
  const [pendingDifficulty, setPendingDifficulty] = useState(null);
  const difficultiesSyncedRef = useRef(false);

  const loadDifficulties = useCallback(() => {
    gameAPI
      .getDifficulties()
      .then((list) => {
        if (Array.isArray(list) && list.length > 0) {
          difficultiesSyncedRef.current = true;
          setDifficulties(list);
        }
      })
      .catch((error) => console.error("Failed to load difficulties:", error));
  }, []);

  const persistAuthUser = useCallback(
    (userData) => {
      const normalized = { ...userData, id: userData.id ?? userData.userId };
      saveUserSession(normalized);
      setUser(normalized);
      navigate("/", { replace: true });
    },
    [navigate],
  );

  const handleLoginSuccess = persistAuthUser;
  const handleRegisterSuccess = persistAuthUser;

  const handleLogout = useCallback(() => {
    clearUserSession();
    setUser(null);
  }, []);

  const goToGame = useCallback(() => navigate("/"), [navigate]);
  const goToLogin = useCallback(() => navigate("/login"), [navigate]);
  const goToRegister = useCallback(() => navigate("/register"), [navigate]);
  const goToStats = useCallback(() => navigate("/stats"), [navigate]);
  const isRegistered = Boolean(user && user.userType === "REGISTERED");

  const {
    selected,
    difficulty,
    mistakes,
    time,
    isTimerRunning,
    board,
    puzzle,
    loading,
    loadingMessage,
    gameId,
    outcome,
    newBestTime,
    notes,
    isNoteMode,
    hintsUsed,
    maxHints,
    completedNumbers,
    toast,
    dismissToast,
    networkAlert,
    retryNetworkAlert,
    dismissNetworkAlert,
    hintInfo,
    highlightedCell,
    setSelected,
    toggleNoteMode,
    handleInput,
    handleNewGame,
    handleDifficultyChange,
    handleTimerToggle,
    pauseTimerIfRunning,
    handleUndo,
    handleHintRequest,
    isError,
    handleHintAccept,
    handleHintDismiss,
    isCompleted,
  } = useSudokuGame("MEDIUM", user?.id ?? user?.userId ?? null);

  useEffect(() => {
    if (location.pathname !== "/") {
      pauseTimerIfRunning();
    }
  }, [location.pathname, pauseTimerIfRunning]);

  useEffect(() => {
    if (location.pathname !== "/") return undefined;

    const onKeyDown = (e) => {
      if (
        isCompleted ||
        pendingDifficulty ||
        hintInfo ||
        document.querySelector(".modal.show")
      ) {
        return;
      }

      const target = e.target;
      const tag = target?.tagName;
      const isGridCell = Boolean(target?.id?.startsWith("cell-"));
      if ((tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") && !isGridCell) {
        return;
      }

      const keyLower = e.key.toLowerCase();
      if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && keyLower === "z") {
        e.preventDefault();
        handleUndo();
        return;
      }

      if (e.ctrlKey || e.metaKey || e.altKey) return;

      if (keyLower === "n") {
        e.preventDefault();
        toggleNoteMode();
      } else if (keyLower === "h") {
        e.preventDefault();
        handleHintRequest();
      } else if (e.code === "Space" && tag !== "BUTTON") {
        e.preventDefault();
        handleTimerToggle();
      } else if (!isGridCell && e.key >= "1" && e.key <= "9" && selected) {
        e.preventDefault();
        handleInput(selected[0], selected[1], parseInt(e.key, 10));
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    handleHintRequest,
    handleInput,
    handleTimerToggle,
    handleUndo,
    hintInfo,
    isCompleted,
    location.pathname,
    pendingDifficulty,
    selected,
    toggleNoteMode,
  ]);

  const [loadingVisible, setLoadingVisible] = useState(false);

  useEffect(() => {
    if (!loading) return undefined;
    const timer = setTimeout(() => setLoadingVisible(true), 200);
    return () => {
      clearTimeout(timer);
      setLoadingVisible(false);
    };
  }, [loading]);

  const startNewGame = useCallback(() => {
    setDismissedGameId(null);
    handleNewGame();
  }, [handleNewGame]);

  const changeDifficulty = useCallback(
    (newDifficulty) => {
      setDismissedGameId(null);
      setPendingDifficulty(null);
      handleDifficultyChange(newDifficulty);
    },
    [handleDifficultyChange],
  );

  const hasActiveProgress =
    !isCompleted &&
    board.length > 0 &&
    puzzle.length > 0 &&
    (mistakes > 0 ||
      hintsUsed > 0 ||
      board.some((row, r) => row.some((val, c) => val !== puzzle[r]?.[c])) ||
      notes.some((row) => row.some((cell) => cell.length > 0)));

  const requestDifficultyChange = useCallback(
    (newDifficulty) => {
      if (hasActiveProgress) {
        setPendingDifficulty(newDifficulty);
        return;
      }
      changeDifficulty(newDifficulty);
    },
    [changeDifficulty, hasActiveProgress],
  );

  const getDifficultyLabel = useCallback(
    (value) =>
      difficulties.find((d) => d.value === value)?.label ||
      (value ? value.charAt(0) + value.slice(1).toLowerCase() : ""),
    [difficulties],
  );

  const cancelDifficultyChange = useCallback(() => {
    setPendingDifficulty(null);
  }, []);

  const confirmDifficultyChange = useCallback(() => {
    if (!pendingDifficulty) return;
    changeDifficulty(pendingDifficulty);
  }, [changeDifficulty, pendingDifficulty]);

  const handleReviewBoard = useCallback(() => {
    setDismissedGameId(gameId);
  }, [gameId]);

  useEffect(() => {
    if (board.length > 0 && !difficultiesSyncedRef.current) {
      loadDifficulties();
    }
  }, [board.length, loadDifficulties]);

  const showConnectionCard = board.length === 0;
  const showBoardLoadingOverlay = loading && board.length > 0 && loadingVisible;

  const gamePage = (
    <div className="app-container">
      {showBoardLoadingOverlay && (
        <ServerWakeOverlay loadingMessage={loadingMessage} />
      )}

      {networkAlert && (
        <div className="game-toast game-toast-recovery" role="status" aria-live="polite">
          <span>{networkAlert.message}</span>
          <button
            type="button"
            className="game-toast-retry"
            onClick={retryNetworkAlert}
            disabled={networkAlert.retrying}
          >
            {networkAlert.retrying ? "Retrying..." : "Retry"}
          </button>
          <button
            type="button"
            className="game-toast-close"
            onClick={dismissNetworkAlert}
            aria-label="Dismiss connection notice"
          >
            ×
          </button>
        </div>
      )}

      {toast && !networkAlert && (
        <div className="game-toast" role="status" aria-live="polite">
          <span>{toast.message}</span>
          <button
            type="button"
            className="game-toast-close"
            onClick={dismissToast}
            aria-label="Dismiss notification"
          >
            ×
          </button>
        </div>
      )}

      <VictoryModal
        key={`won-${gameId}`}
        show={outcome === "WON" && dismissedGameId !== gameId}
        timeElapsed={time}
        difficulty={difficulty}
        mistakes={mistakes}
        hintsUsed={hintsUsed}
        newBestTime={newBestTime}
        difficulties={difficulties}
        onNewGame={startNewGame}
        onChangeDifficulty={changeDifficulty}
        onReviewBoard={handleReviewBoard}
      />
      <GameOverModal
        key={`lost-${gameId}`}
        show={outcome === "LOST" && dismissedGameId !== gameId}
        timeElapsed={time}
        difficulty={difficulty}
        mistakes={mistakes}
        hintsUsed={hintsUsed}
        newBestTime={newBestTime}
        difficulties={difficulties}
        onNewGame={startNewGame}
        onChangeDifficulty={changeDifficulty}
        onReviewBoard={handleReviewBoard}
      />

      <header className="header">
        <div className="header-top">
          <h1 className="heading">Sudoku</h1>
          <div className="auth-container">
            <Dropdown align="end">
              <Dropdown.Toggle
                variant="light"
                className="user-dropdown-toggle"
                id="dropdown-basic"
                aria-label={
                  user && user.userType === "REGISTERED"
                    ? `Account menu for ${user.username}`
                    : "Sign in or register"
                }
              >
                {user && user.userType === "REGISTERED" ? (
                  <>
                    <span className="user-avatar-badge" aria-hidden="true">
                      {user.username?.trim()?.charAt(0)?.toUpperCase() || "U"}
                    </span>
                    <span className="user-trigger-label">{user.username}</span>
                  </>
                ) : (
                  <>
                    <span className="user-guest-badge" aria-hidden="true">
                      <svg
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.1"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <circle cx="12" cy="8" r="4" />
                        <path d="M4.5 20a7.5 7.5 0 0 1 15 0" />
                      </svg>
                    </span>
                    <span className="user-trigger-label">Sign in</span>
                  </>
                )}
                <svg
                  className="user-chevron"
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <polyline points="6 9 12 15 18 9" />
                </svg>
              </Dropdown.Toggle>
              <Dropdown.Menu className="user-dropdown-menu">
                {user && user.userType === "REGISTERED" ? (
                  <>
                    <div className="user-menu-header">
                      <span className="user-avatar-badge" aria-hidden="true">
                        {user.username?.trim()?.charAt(0)?.toUpperCase() || "U"}
                      </span>
                      <div className="user-menu-meta">
                        <span className="user-menu-name">{user.username}</span>
                        <span className="user-menu-sub">
                          {user.email || "Signed in"}
                        </span>
                      </div>
                    </div>
                    <Dropdown.Divider className="user-menu-divider" />
                    <Dropdown.Item onClick={goToStats}>
                      <svg
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <line x1="18" y1="20" x2="18" y2="10" />
                        <line x1="12" y1="20" x2="12" y2="4" />
                        <line x1="6" y1="20" x2="6" y2="14" />
                      </svg>
                      <span>My Stats</span>
                    </Dropdown.Item>
                    <Dropdown.Item
                      onClick={handleLogout}
                      className="user-menu-item-danger"
                    >
                      <svg
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                        <polyline points="16 17 21 12 16 7" />
                        <line x1="21" y1="12" x2="9" y2="12" />
                      </svg>
                      <span>Logout</span>
                    </Dropdown.Item>
                  </>
                ) : (
                  <>
                    <div className="user-guest-banner">
                      <span className="user-guest-title">Guest player</span>
                      <span className="user-guest-sub">
                        Sign in to save your best times
                      </span>
                    </div>
                    <Dropdown.Divider className="user-menu-divider" />
                    <Dropdown.Item onClick={goToLogin}>
                      <svg
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4" />
                        <polyline points="10 17 15 12 10 7" />
                        <line x1="15" y1="12" x2="3" y2="12" />
                      </svg>
                      <span>Login</span>
                    </Dropdown.Item>
                    <Dropdown.Item
                      onClick={goToRegister}
                      className="user-menu-item-primary"
                    >
                      <svg
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                        <circle cx="9" cy="7" r="4" />
                        <line x1="19" y1="8" x2="19" y2="14" />
                        <line x1="22" y1="11" x2="16" y2="11" />
                      </svg>
                      <span>Create account</span>
                    </Dropdown.Item>
                  </>
                )}
              </Dropdown.Menu>
            </Dropdown>
          </div>
        </div>
        <DifficultySelector
          difficulty={difficulty}
          difficulties={difficulties}
          setDifficulty={requestDifficultyChange}
          disabled={loading}
        />
      </header>
      <ConfirmNewGameModal
        show={Boolean(pendingDifficulty)}
        currentLabel={getDifficultyLabel(difficulty)}
        targetLabel={getDifficultyLabel(pendingDifficulty)}
        isSameDifficulty={pendingDifficulty === difficulty}
        onConfirm={confirmDifficultyChange}
        onCancel={cancelDifficultyChange}
      />

      <main className="main">
        {showConnectionCard ? (
          <ServerConnectionCard />
        ) : (
          <>
            <div>
              <Grid
                board={board}
                puzzle={puzzle}
                notes={notes}
                selected={selected}
                setSelected={setSelected}
                handleInput={handleInput}
                isError={isError}
                onTimerToggle={handleTimerToggle}
                isTimerRunning={isTimerRunning}
                isCompleted={isCompleted}
                highlightedCell={highlightedCell}
                hintInfo={hintInfo}
              />
            </div>
            <div className="panel-wrapper">
              <GamePanel
                mistakes={mistakes}
                time={time}
                isTimerRunning={isTimerRunning}
                selected={selected}
                handleInput={handleInput}
                onTimerToggle={handleTimerToggle}
                onUndo={handleUndo}
                onPencil={toggleNoteMode}
                isNoteMode={isNoteMode}
                onHintRequest={handleHintRequest}
                hintsUsed={hintsUsed}
                maxHints={maxHints}
                completedNumbers={completedNumbers}
                isCompleted={isCompleted}
              />
              <HintModal
                show={!!hintInfo}
                hintInfo={hintInfo}
                onHintAccept={handleHintAccept}
                onHintDismiss={handleHintDismiss}
              />
            </div>
          </>
        )}
      </main>
      <HowToPlay />
      <Footer />
    </div>
  );

  return (
    <Routes>
      <Route path="/" element={gamePage} />
      <Route
        path="/login"
        element={
          isRegistered ? (
            <Navigate to="/" replace />
          ) : (
            <LoginPage
              onBack={goToGame}
              onRegisterClick={goToRegister}
              onLoginSuccess={handleLoginSuccess}
            />
          )
        }
      />
      <Route
        path="/register"
        element={
          isRegistered ? (
            <Navigate to="/" replace />
          ) : (
            <RegisterPage
              onBack={goToGame}
              onLoginClick={goToLogin}
              onRegisterSuccess={handleRegisterSuccess}
            />
          )
        }
      />
      <Route
        path="/stats"
        element={
          isRegistered ? (
            <StatsPage
              user={user}
              difficulties={difficulties}
              onBack={goToGame}
              onLogout={handleLogout}
            />
          ) : (
            <Navigate to="/login" replace />
          )
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;
