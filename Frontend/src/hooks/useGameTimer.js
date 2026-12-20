import { useCallback, useEffect, useRef } from "react";
import { gameAPI } from "../services/api";

export default function useGameTimer({
  stateRef,
  gameId,
  isTimerRunning,
  isCompleted,
  loading,
  setTime,
  setIsProcessing,
  applyServerSummary,
}) {
  useEffect(() => {
    let interval;
    if (isTimerRunning && !isCompleted) {
      interval = setInterval(() => {
        setTime((prev) => prev + 1);
      }, 1000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isTimerRunning, isCompleted, setTime]);

  useEffect(() => {
    if (!gameId || !isTimerRunning || isCompleted) return undefined;
    const interval = setInterval(async () => {
      try {
        const data = await gameAPI.getGame(gameId);
        applyServerSummary(data);
      } catch (error) {
        console.error("Timer sync failed:", error);
      }
    }, 10000);
    return () => clearInterval(interval);
  }, [gameId, isTimerRunning, isCompleted, applyServerSummary]);

  const toggleLockRef = useRef(false);

  const runTimerChange = useCallback(
    async (action, fetchOptions = {}) => {
      const state = stateRef.current;
      if (
        loading ||
        !state.gameId ||
        state.isCompleted ||
        state.isProcessing ||
        toggleLockRef.current
      ) {
        return;
      }

      toggleLockRef.current = true;
      setIsProcessing(true);
      try {
        const gameData =
          action === "pause"
            ? await gameAPI.pauseTimer(state.gameId, fetchOptions)
            : await gameAPI.resumeTimer(state.gameId);
        applyServerSummary(gameData);
      } catch (error) {
        console.error("Timer change failed:", error);
      } finally {
        toggleLockRef.current = false;
        setIsProcessing(false);
      }
    },
    [applyServerSummary, loading, setIsProcessing, stateRef],
  );

  const pauseTimerIfRunning = useCallback(
    async (fetchOptions = {}) => {
      if (!stateRef.current.isTimerRunning || stateRef.current.isCompleted) return;
      await runTimerChange("pause", fetchOptions);
    },
    [runTimerChange, stateRef],
  );

  const resumeTimerIfPaused = useCallback(async () => {
    if (stateRef.current.isTimerRunning || stateRef.current.isCompleted) return;
    await runTimerChange("resume");
  }, [runTimerChange, stateRef]);

  const handleTimerToggle = useCallback(async () => {
    const action = stateRef.current.isTimerRunning ? "pause" : "resume";
    await runTimerChange(action);
  }, [runTimerChange, stateRef]);

  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === "hidden") {
        pauseTimerIfRunning({ keepalive: true });
      }
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [pauseTimerIfRunning]);

  return { handleTimerToggle, pauseTimerIfRunning, resumeTimerIfPaused };
}
