import { useCallback, useEffect, useRef } from "react";
import { gameAPI } from "../services/api";
import { removeRelatedNotes } from "../utils/sudokuHelpers";
import { GRID_SIZE, MAX_HINTS } from "../constants/gameConstants";

const NOTES_DEBOUNCE_MS = 500;

export default function useGameActions({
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
}) {
  const notesQueueRef = useRef(Promise.resolve());
  const notesDebounceTimerRef = useRef(null);
  const pendingNotesRef = useRef(null);
  const dispatchNotesRef = useRef(null);
  const moveLockRef = useRef(false);

  const clearPendingNotesTimer = useCallback(() => {
    if (notesDebounceTimerRef.current) {
      clearTimeout(notesDebounceTimerRef.current);
      notesDebounceTimerRef.current = null;
    }
    pendingNotesRef.current = null;
  }, []);

  const dispatchNotes = useCallback(
    (targetGameId, notesToSave) => {
      if (!targetGameId) return Promise.resolve();
      const request = notesQueueRef.current
        .catch(() => {})
        .then(() => gameAPI.updateNotes(targetGameId, notesToSave))
        .then(() => {
          clearNetworkAlert?.();
        })
        .catch((error) => {
          console.error("Notes sync failed:", error);
          showNetworkAlert?.("Connection hiccup — your notes are safe", () =>
            dispatchNotesRef.current?.(targetGameId, notesToSave),
          );
        });
      notesQueueRef.current = request;
      return request;
    },
    [clearNetworkAlert, showNetworkAlert],
  );

  useEffect(() => {
    dispatchNotesRef.current = dispatchNotes;
  }, [dispatchNotes]);

  const flushPendingNotes = useCallback(async () => {
    if (notesDebounceTimerRef.current) {
      clearTimeout(notesDebounceTimerRef.current);
      notesDebounceTimerRef.current = null;
    }
    const pending = pendingNotesRef.current;
    pendingNotesRef.current = null;
    if (pending && pending.gameId === stateRef.current.gameId) {
      await dispatchNotes(pending.gameId, pending.notes);
    }
  }, [dispatchNotes, stateRef]);

  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === "hidden") {
        flushPendingNotes();
      }
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      if (notesDebounceTimerRef.current) {
        clearTimeout(notesDebounceTimerRef.current);
        notesDebounceTimerRef.current = null;
      }
    };
  }, [flushPendingNotes]);

  const syncNotes = useCallback(
    (newNotes, { immediate = false } = {}) => {
      const currentGameId = stateRef.current.gameId;
      if (!currentGameId) return Promise.resolve();

      clearPendingNotesTimer();
      if (immediate) {
        return dispatchNotes(currentGameId, newNotes);
      }

      pendingNotesRef.current = { gameId: currentGameId, notes: newNotes };
      notesDebounceTimerRef.current = setTimeout(() => {
        notesDebounceTimerRef.current = null;
        const pending = pendingNotesRef.current;
        pendingNotesRef.current = null;
        if (pending && pending.gameId === stateRef.current.gameId) {
          dispatchNotes(pending.gameId, pending.notes);
        }
      }, NOTES_DEBOUNCE_MS);
      return Promise.resolve();
    },
    [clearPendingNotesTimer, dispatchNotes, stateRef],
  );

  const updateNotes = useCallback(
    (rIdx, cIdx, value) => {
      const state = stateRef.current;
      if (value !== null && state.board[rIdx]?.[cIdx] === null) {
        const newNotes = state.notes.map((row) => row.map((cell) => [...cell]));
        if (newNotes[rIdx][cIdx].includes(value)) {
          newNotes[rIdx][cIdx] = newNotes[rIdx][cIdx].filter(
            (n) => n !== value,
          );
        } else {
          newNotes[rIdx][cIdx] = [...newNotes[rIdx][cIdx], value].sort();
        }
        setNotes(newNotes);
        syncNotes(newNotes);
      }
    },
    [setNotes, stateRef, syncNotes],
  );

  const submitMove = useCallback(
    async (rIdx, cIdx, value) => {
      if (moveLockRef.current) return;
      moveLockRef.current = true;
      setIsProcessing(true);
      try {
        await flushPendingNotes();
        const gameData = await gameAPI.makeMove(
          stateRef.current.gameId,
          rIdx,
          cIdx,
          value,
        );
        syncFromGameResponse(gameData);
      } catch (error) {
        console.error("Backend error:", error);
        try {
          const gameData = await gameAPI.getGame(stateRef.current.gameId);
          syncFromGameResponse(gameData);
        } catch (fetchError) {
          console.error("Failed to fetch game state:", fetchError);
          showNetworkAlert?.("Connection lost — your board is safe", () =>
            submitMove(rIdx, cIdx, value),
          );
        }
      } finally {
        moveLockRef.current = false;
        setIsProcessing(false);
      }
    },
    [
      flushPendingNotes,
      setIsProcessing,
      showNetworkAlert,
      stateRef,
      syncFromGameResponse,
    ],
  );

  const handleInput = useCallback(
    async (rIdx, cIdx, value) => {
      const state = stateRef.current;
      if (!state.gameId || state.isCompleted || state.outcome !== "IN_PROGRESS") {
        return;
      }
      if (!state.isTimerRunning) {
        await resumeTimerIfPaused();
        return;
      }
      if (state.puzzle[rIdx]?.[cIdx] !== null) return;
      if (state.isProcessing || moveLockRef.current) return;
      if (value !== null && (value < 1 || value > GRID_SIZE)) return;

      if (state.isNoteMode) {
        updateNotes(rIdx, cIdx, value);
        return;
      }

      const currentValue = state.board[rIdx]?.[cIdx] ?? null;
      // Same number again toggles erase; erase-then-reenter counts as a new placement.
      const valueToSend =
        value !== null && currentValue === value ? null : value;
      if (valueToSend === null && currentValue === null) return;

      if (valueToSend !== null) {
        const newNotes = removeRelatedNotes(
          state.notes,
          rIdx,
          cIdx,
          valueToSend,
        );
        setNotes(newNotes);
        await syncNotes(newNotes, { immediate: true });
      }

      await submitMove(rIdx, cIdx, valueToSend);
    },
    [
      resumeTimerIfPaused,
      setNotes,
      stateRef,
      submitMove,
      syncNotes,
      updateNotes,
    ],
  );

  const handleUndo = useCallback(async () => {
    const state = stateRef.current;
    if (!state.gameId || state.isCompleted || state.isProcessing || moveLockRef.current) {
      return;
    }
    if (!state.isTimerRunning) {
      await resumeTimerIfPaused();
      return;
    }
    moveLockRef.current = true;
    setIsProcessing(true);
    try {
      await flushPendingNotes();
      const gameData = await gameAPI.undoMove(state.gameId);
      syncFromGameResponse(gameData);
    } catch (error) {
      if (error.message?.toLowerCase().includes("no moves")) {
        showToast("Nothing to undo yet.");
      } else {
        console.error("Undo failed:", error);
        showNetworkAlert?.("Connection lost — your board is safe", () =>
          handleUndo(),
        );
      }
    } finally {
      moveLockRef.current = false;
      setIsProcessing(false);
    }
  }, [
    flushPendingNotes,
    resumeTimerIfPaused,
    setIsProcessing,
    showNetworkAlert,
    showToast,
    stateRef,
    syncFromGameResponse,
  ]);

  const handleHintRequest = useCallback(async () => {
    const state = stateRef.current;
    if (!state.gameId || state.isCompleted || state.isProcessing || moveLockRef.current) {
      return;
    }
    if (!state.isTimerRunning) {
      await resumeTimerIfPaused();
      return;
    }
    if (state.hintsUsed >= MAX_HINTS) {
      showToast(`No more hints available (${MAX_HINTS}/${MAX_HINTS} used).`);
      return;
    }

    moveLockRef.current = true;
    setIsProcessing(true);
    try {
      await flushPendingNotes();
      const hintData = await gameAPI.getHint(state.gameId);
      clearNetworkAlert?.();
      if (
        hintData &&
        hintData.row !== undefined &&
        hintData.col !== undefined
      ) {
        const newHintInfo = {
          row: hintData.row,
          col: hintData.col,
          value: hintData.value,
          strategy: hintData.strategy || "Basic Strategy",
          explanation:
            hintData.explanation || `Try placing ${hintData.value} here`,
        };
        setHintInfo(newHintInfo);
        setHighlightedCell(`${hintData.row}-${hintData.col}`);
        setHintsUsed(hintData.hintsUsed ?? state.hintsUsed + 1);
      }
    } catch (error) {
      console.error("Hint failed:", error);
      const msg = error.message || "";
      if (msg.toLowerCase().includes("unable to reach")) {
        showNetworkAlert?.("Connection lost — your board is safe", () =>
          handleHintRequest(),
        );
      } else {
        showToast(msg || "No hints available for this puzzle.");
      }
    } finally {
      moveLockRef.current = false;
      setIsProcessing(false);
    }
  }, [
    clearNetworkAlert,
    flushPendingNotes,
    resumeTimerIfPaused,
    setHighlightedCell,
    setHintInfo,
    setHintsUsed,
    setIsProcessing,
    showNetworkAlert,
    showToast,
    stateRef,
  ]);

  const handleHintAccept = useCallback(async () => {
    const state = stateRef.current;
    if (!state.hintInfo || state.isProcessing || moveLockRef.current) return;

    moveLockRef.current = true;
    setIsProcessing(true);

    const { row, col, value } = state.hintInfo;
    const newNotes = removeRelatedNotes(state.notes, row, col, value);
    newNotes[row][col] = [];
    setNotes(newNotes);

    try {
      await syncNotes(newNotes, { immediate: true });
      const gameData = await gameAPI.makeMove(state.gameId, row, col, value);
      syncFromGameResponse(gameData);
    } catch (error) {
      console.error("Hint placement failed:", error);
      showNetworkAlert?.("Connection lost — your board is safe", () =>
        handleHintAccept(),
      );
    } finally {
      moveLockRef.current = false;
      setIsProcessing(false);
    }
  }, [
    setIsProcessing,
    setNotes,
    showNetworkAlert,
    stateRef,
    syncFromGameResponse,
    syncNotes,
  ]);

  const handleHintDismiss = useCallback(async () => {
    const currentGameId = stateRef.current.gameId;
    setHintInfo(null);
    setHighlightedCell(null);
    if (!currentGameId) return;
    try {
      const gameData = await gameAPI.clearHint(currentGameId);
      applyServerSummary(gameData);
    } catch (error) {
      console.error("Failed to clear hint:", error);
    }
  }, [applyServerSummary, setHighlightedCell, setHintInfo, stateRef]);

  const handleNewGame = useCallback(() => {
    clearPendingNotesTimer();
    loadGame(stateRef.current.difficulty);
  }, [clearPendingNotesTimer, loadGame, stateRef]);

  const handleDifficultyChange = useCallback(
    (newDifficulty) => {
      clearPendingNotesTimer();
      loadGame(newDifficulty);
    },
    [clearPendingNotesTimer, loadGame],
  );

  return {
    handleInput,
    handleUndo,
    handleHintRequest,
    handleHintAccept,
    handleHintDismiss,
    handleNewGame,
    handleDifficultyChange,
  };
}
