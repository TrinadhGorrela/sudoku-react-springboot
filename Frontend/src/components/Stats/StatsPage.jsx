import React, { useEffect, useState } from "react";
import { userAPI } from "../../services/api";
import { formatTime } from "../../utils/sudokuHelpers";
import styles from "./StatsPage.module.css";

const DIFFICULTY_FIELDS = [
  { value: "EASY", label: "Easy", key: "bestTimeEasy" },
  { value: "MEDIUM", label: "Medium", key: "bestTimeMedium" },
  { value: "HARD", label: "Hard", key: "bestTimeHard" },
  { value: "EXPERT", label: "Expert", key: "bestTimeExpert" },
  { value: "MASTER", label: "Master", key: "bestTimeMaster" },
  { value: "EXTREME", label: "Extreme", key: "bestTimeExtreme" },
];

const StatsPage = React.memo(({ user, difficulties = [], onBack, onLogout }) => {
  const userId = user?.id ?? user?.userId;
  const [result, setResult] = useState({
    loadedFor: null,
    stats: null,
    error: "",
  });

  useEffect(() => {
    if (!userId) return undefined;
    let cancelled = false;

    userAPI
      .getUserStats(userId)
      .then((data) => {
        if (!cancelled) {
          setResult({ loadedFor: userId, stats: data, error: "" });
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setResult({
            loadedFor: userId,
            stats: null,
            error: err.message || "Failed to load user stats",
          });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [userId]);

  const loading = Boolean(userId) && result.loadedFor !== userId;
  const stats = result.loadedFor === userId ? result.stats : null;
  const error = result.loadedFor === userId ? result.error : "";

  const totalPlayed = stats?.totalGamesPlayed ?? 0;
  const gamesWon = stats?.gamesWon ?? 0;
  const winRate =
    totalPlayed > 0 ? Math.round((gamesWon / totalPlayed) * 100) : 0;
  const initial = user?.username?.trim()?.charAt(0)?.toUpperCase() || "U";

  return (
    <div className={styles.statsContainer}>
      <div className={styles.statsCard}>
        <div className={styles.topBar}>
          <div className={styles.profileInfo}>
            <div className={styles.avatar} aria-hidden="true">
              {initial}
            </div>
            <div>
              <h2 className={styles.title}>{stats?.username || user?.username}</h2>
              <p className={styles.subtitle}>
                {user?.email || "Player Statistics"}
              </p>
            </div>
          </div>
          <button type="button" className={styles.backBtn} onClick={onBack}>
            Back to Game
          </button>
        </div>

        {loading && (
          <div className={styles.loadingState}>Loading your statistics...</div>
        )}

        {!loading && error && (
          <div className={styles.errorBox}>
            <p className={styles.errorText}>{error}</p>
            <div className={styles.errorActions}>
              <button type="button" className={styles.secondaryBtn} onClick={onBack}>
                Return to Board
              </button>
              {onLogout && (
                <button type="button" className={styles.logoutBtn} onClick={onLogout}>
                  Sign out
                </button>
              )}
            </div>
          </div>
        )}

        {!loading && !error && stats && (
          <>
            <div className={styles.summaryGrid}>
              <div className={styles.summaryCard}>
                <span className={styles.summaryLabel}>Games Played</span>
                <span className={styles.summaryValue}>{totalPlayed}</span>
              </div>
              <div className={styles.summaryCard}>
                <span className={styles.summaryLabel}>Games Won</span>
                <span className={styles.summaryValue}>{gamesWon}</span>
              </div>
              <div className={styles.summaryCard}>
                <span className={styles.summaryLabel}>Win Rate</span>
                <span className={styles.summaryValue}>{winRate}%</span>
              </div>
            </div>

            <div className={styles.sectionHeader}>
              <h3 className={styles.sectionTitle}>Best Times by Difficulty</h3>
              <span className={styles.sectionHint}>
                Fastest completed puzzles
              </span>
            </div>

            <div className={styles.bestTimesGrid}>
              {DIFFICULTY_FIELDS.map((item) => {
                const label =
                  difficulties.find((d) => d.value === item.value)?.label ||
                  item.label;
                const bestSeconds = stats[item.key];
                const hasBest =
                  bestSeconds !== null && bestSeconds !== undefined;
                return (
                  <div
                    key={item.value}
                    className={`${styles.timeCard} ${hasBest ? styles.hasBest : ""}`}
                  >
                    <span className={styles.timeDifficulty}>{label}</span>
                    <span className={styles.timeValue}>
                      {hasBest ? formatTime(bestSeconds) : "--:--"}
                    </span>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>
    </div>
  );
});

export default StatsPage;
