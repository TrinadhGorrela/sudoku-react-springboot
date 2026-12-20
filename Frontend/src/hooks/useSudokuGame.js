import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import {
  saveGameIdentity,
  loadGameIdentity,
  clearGameIdentity,
  getEmptyNotes,
} from "../utils/sudokuHelpers";
import { gameAPI } from "../services/api";
import {
  GRID_SIZE,
  MAX_HINTS,
  MAX_MISTAKES,
} from "../constants/gameConstants";
import useGameTimer from "./useGameTimer";
import useGameActions from "./useGameActions";

const useSudokuGame = (initialDifficulty = "MEDIUM", userId = null) => {
  const [selected, setSelected] = useState([0, 0]);
  const [difficulty, setDifficulty] = useState(
    () => loadGameIdentity().difficulty || initialDifficulty,
  );
  const [mistakes, setMistakes] = useState(0);
  const [time, setTime] = useState(0);
  const [isTimerRunning, setIsTimerRunning] = useState(false);
  const [gameId, setGameId] = useState(null);
  const [board, setBoard] = useState([]);
  const [puzzle, setPuzzle] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingMessage, setLoadingMessage] = useState("Loading game...");
  const [wrongCells, setWrongCells] = useState([]);
  const [isCompleted, setIsCompleted] = useState(false);
  const [outcome, setOutcome] = useState("IN_PROGRESS");
  const [newBestTime, setNewBestTime] = useState(false);
  const [isNoteMode, setIsNoteMode] = useState(false);
  const [notes, setNotes] = useState(getEmptyNotes);
  const [hintInfo, setHintInfo] = useState(null);
  const [highlightedCell, setHighlightedCell] = useState(null);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [isProcessing, setIsProcessing] = useState(false);
  const [toast, setToast] = useState(null);
  const [networkAlert, setNetworkAlert] = useState(null);

  const toastTimerRef = useRef(null);
  const retryActionRef = useRef(null);
  const wakeRetryTimerRef = useRef(null);
  const isMountedRef = useRef(true);
  const loadGameRef = useRef(null);
  const loadExistingGameRef = useRef(null);

  const showToast = useCallback((message) => {
    if (!message) return;
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
    setToast({ id: Date.now(), message });
    toastTimerRef.current = setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, 3200);
  }, []);

  const dismissToast = useCallback(() => {
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
    setToast(null);
  }, []);

  const showNetworkAlert = useCallback((message, retryFn) => {
    retryActionRef.current = typeof retryFn === "function" ? retryFn : null;
    setNetworkAlert({
      id: Date.now(),
      message: message || "Connection lost — your board is safe",
      retrying: false,
    });
  }, []);

  const clearNetworkAlert = useCallback(() => {
    retryActionRef.current = null;
    setNetworkAlert(null);
  }, []);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
      if (wakeRetryTimerRef.current) {
        clearTimeout(wakeRetryTimerRef.current);
      }
    };
  }, []);

  const stateRef = useRef({});
  useEffect(() => {
    stateRef.current = {
      userId,
      gameId,
      board,
      puzzle,
      difficulty,
      mistakes,
      time,
      isTimerRunning,
      wrongCells,
      isCompleted,
      outcome,
      isNoteMode,
      notes,
      hintInfo,
      highlightedCell,
      hintsUsed,
      isProcessing,
      loading,
    };
  });

  const applyServerSummary = useCallback(
    (data) => {
      clearNetworkAlert();
      setMistakes(data.mistakes ?? stateRef.current.mistakes);
      setTime(data.timeSeconds ?? stateRef.current.time);
      setIsTimerRunning(data.timerRunning ?? stateRef.current.isTimerRunning);
      setHintsUsed(data.hintsUsed ?? stateRef.current.hintsUsed);
    },
    [clearNetworkAlert],
  );

  const syncFromGameResponse = useCallback(
    (gameData, extra = {}) => {
      clearNetworkAlert();
      const completed = !!gameData.completed;
      const resolvedOutcome =
        gameData.outcome ||
        (gameData.mistakes >= MAX_MISTAKES
          ? "LOST"
          : completed
            ? "WON"
            : "IN_PROGRESS");
      const currentHint =
        extra.hintInfo !== undefined
          ? extra.hintInfo
          : completed
            ? null
            : gameData.hint || null;
      setGameId(gameData.gameId || stateRef.current.gameId);
      setBoard(gameData.currentBoard);
      setPuzzle(gameData.puzzle || stateRef.current.puzzle);
      setMistakes(gameData.mistakes || 0);
      setWrongCells(gameData.wrongCells || []);
      setIsCompleted(completed);
      setOutcome(resolvedOutcome);
      setNewBestTime(!!gameData.newBestTime);
      setTime(gameData.timeSeconds ?? stateRef.current.time);
      // Lost/won games must not be paused-hidden by the timer overlay.
      setIsTimerRunning(
        resolvedOutcome === "IN_PROGRESS"
          ? (gameData.timerRunning ?? stateRef.current.isTimerRunning)
          : false,
      );
      setHintsUsed(gameData.hintsUsed ?? stateRef.current.hintsUsed);
      setNotes(gameData.notes || stateRef.current.notes);
      setHintInfo(currentHint);
      setHighlightedCell(
        currentHint ? `${currentHint.row}-${currentHint.col}` : null,
      );
      if (resolvedOutcome !== "IN_PROGRESS") {
        clearGameIdentity();
      }
    },
    [clearNetworkAlert],
  );

  const loadGame = useCallback(
    async (targetDifficulty = "MEDIUM") => {
      if (wakeRetryTimerRef.current) {
        clearTimeout(wakeRetryTimerRef.current);
        wakeRetryTimerRef.current = null;
      }
      setLoading(true);
      setLoadingMessage("Starting new game...");
      try {
        const gameData = await gameAPI.startGame(
          targetDifficulty,
          stateRef.current.userId,
        );
        if (!isMountedRef.current) return;
        setSelected([0, 0]);
        setIsNoteMode(false);
        setDifficulty(targetDifficulty);
        saveGameIdentity(gameData.gameId, targetDifficulty);
        syncFromGameResponse(gameData);
        setLoading(false);
      } catch (err) {
        console.error("Error loading game:", err);
        if (!isMountedRef.current) return;
        if (stateRef.current.board.length > 0) {
          setLoading(false);
          showNetworkAlert("Could not start new game — your board is safe", () =>
            loadGameRef.current?.(targetDifficulty),
          );
        } else {
          wakeRetryTimerRef.current = setTimeout(() => {
            if (isMountedRef.current) {
              loadGameRef.current?.(targetDifficulty);
            }
          }, 3000);
        }
      }
    },
    [showNetworkAlert, syncFromGameResponse],
  );

  const { handleTimerToggle, pauseTimerIfRunning, resumeTimerIfPaused } =
    useGameTimer({
      stateRef,
      gameId,
      isTimerRunning,
      isCompleted,
      loading,
      setTime,
      setIsProcessing,
      applyServerSummary,
    });

  const actions = useGameActions({
    stateRef,
    setNotes,
    setHintInfo,
    setHighlightedCell,
    setHintsUsed,
    setIsProcessing,
    applyServerSummary,
    syncFromGameResponse,
    loadGame,
    resumeTimerIfPaused,
    showToast,
    showNetworkAlert,
    clearNetworkAlert,
  });

  const loadExistingGame = useCallback(
    async (savedGameId, savedDifficulty) => {
      if (wakeRetryTimerRef.current) {
        clearTimeout(wakeRetryTimerRef.current);
        wakeRetryTimerRef.current = null;
      }
      setLoading(true);
      setLoadingMessage("Loading game...");
      try {
        const gameData = await gameAPI.getGame(savedGameId);
        if (!isMountedRef.current) return;
        setDifficulty(savedDifficulty);
        setSelected([0, 0]);
        saveGameIdentity(savedGameId, savedDifficulty);
        syncFromGameResponse(gameData);
        setLoading(false);
      } catch (err) {
        console.error("Failed to load existing game:", err);
        if (!isMountedRef.current) return;
        const msg = err?.message?.toLowerCase() || "";
        if (!msg.includes("game not found")) {
          wakeRetryTimerRef.current = setTimeout(() => {
            if (isMountedRef.current) {
              loadExistingGameRef.current?.(savedGameId, savedDifficulty);
            }
          }, 3000);
          return;
        }
        clearGameIdentity();
        loadGame(savedDifficulty || "MEDIUM");
      }
    },
    [loadGame, syncFromGameResponse],
  );

  useEffect(() => {
    loadGameRef.current = loadGame;
    loadExistingGameRef.current = loadExistingGame;
  }, [loadGame, loadExistingGame]);

  const retryNetworkAlert = useCallback(async () => {
    setNetworkAlert((prev) => (prev ? { ...prev, retrying: true } : prev));
    const retryFn = retryActionRef.current;
    if (retryFn) {
      await retryFn();
      setNetworkAlert((prev) => (prev ? { ...prev, retrying: false } : prev));
      return;
    }
    const currentGameId = stateRef.current.gameId;
    if (!currentGameId) {
      clearNetworkAlert();
      return;
    }
    try {
      const gameData = await gameAPI.getGame(currentGameId);
      syncFromGameResponse(gameData);
    } catch (err) {
      console.error("Reconnect failed:", err);
      setNetworkAlert((prev) => (prev ? { ...prev, retrying: false } : prev));
    }
  }, [clearNetworkAlert, syncFromGameResponse]);

  const isError = useCallback(
    (row, col) => wrongCells.includes(`${row}-${col}`),
    [wrongCells],
  );

  const toggleNoteMode = useCallback(async () => {
    const state = stateRef.current;
    if (!state.gameId || state.isCompleted) return;
    if (!state.isTimerRunning) {
      await resumeTimerIfPaused();
      return;
    }
    setIsNoteMode((prev) => !prev);
  }, [resumeTimerIfPaused]);

  const completedNumbers = useMemo(() => {
    const counts = Array(GRID_SIZE + 1).fill(0);
    const errorSet = new Set(wrongCells);
    board.forEach((row, r) => {
      row.forEach((val, c) => {
        if (val >= 1 && val <= GRID_SIZE && !errorSet.has(`${r}-${c}`)) {
          counts[val] += 1;
        }
      });
    });
    const done = [];
    for (let d = 1; d <= GRID_SIZE; d++) {
      if (counts[d] === GRID_SIZE) {
        done.push(d);
      }
    }
    return done;
  }, [board, wrongCells]);

  useEffect(() => {
    const initTimer = setTimeout(() => {
      const identity = loadGameIdentity();
      if (identity.gameId) {
        loadExistingGameRef.current?.(identity.gameId, identity.difficulty);
      } else {
        loadGameRef.current?.("MEDIUM");
      }
    }, 0);
    return () => clearTimeout(initTimer);
  }, []);

  return {
    selected,
    setSelected,
    difficulty,
    mistakes,
    time,
    isTimerRunning,
    gameId,
    board,
    puzzle,
    loading,
    loadingMessage,
    isCompleted,
    outcome,
    newBestTime,
    notes,
    isNoteMode,
    hintInfo,
    highlightedCell,
    hintsUsed,
    maxHints: MAX_HINTS,
    completedNumbers,
    toast,
    showToast,
    dismissToast,
    networkAlert,
    retryNetworkAlert,
    dismissNetworkAlert: clearNetworkAlert,
    loadGame,
    ...actions,
    handleTimerToggle,
    pauseTimerIfRunning,
    resumeTimerIfPaused,
    isError,
    toggleNoteMode,
    setHintInfo,
    setHighlightedCell,
    isProcessing,
  };
};

export default useSudokuGame;
