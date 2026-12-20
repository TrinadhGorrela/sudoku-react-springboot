import { useCallback, useRef } from "react";
import { gameAPI } from "../services/api";
import { removeRelatedNotes } from "../utils/sudokuHelpers";
import { GRID_SIZE, MAX_HINTS } from "../constants/gameConstants";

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
  const moveLockRef = useRef(false);

  const syncNotes = useCallback(
    (newNotes) => {
      const currentGameId = stateRef.current.gameId;
      if (!currentGameId) return;

      notesQueueRef.current = notesQueueRef.current
        .catch(() => {})
        .then(() => gameAPI.updateNotes(currentGameId, newNotes))
        .then(() => {
          clearNetworkAlert?.();
        })
        .catch((error) => {
          console.error("Notes sync failed:", error);
          showNetworkAlert?.("Connection hiccup — your notes are safe", () =>
            syncNotes(newNotes),
          );
        });
    },
    [clearNetworkAlert, showNetworkAlert, stateRef],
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
    [setIsProcessing, showNetworkAlert, stateRef, syncFromGameResponse],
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
        syncNotes(newNotes);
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
    syncNotes(newNotes);

    try {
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
    loadGame(stateRef.current.difficulty);
  }, [loadGame, stateRef]);

  const handleDifficultyChange = useCallback(
    (newDifficulty) => {
      loadGame(newDifficulty);
    },
    [loadGame],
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
