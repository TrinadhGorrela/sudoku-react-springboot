import React, { useEffect, useState } from "react";
import { Modal } from "react-bootstrap";
import Confetti from "react-confetti";
import { formatTime } from "../../utils/sudokuHelpers";
import { MAX_MISTAKES } from "../../constants/gameConstants";
import styles from "./ResultModal.module.css";

const prefersReducedMotion = () =>
  typeof window !== "undefined" &&
  window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

const getStars = (mistakes, hintsUsed) => {
  if (mistakes === 0 && hintsUsed === 0) return 3;
  if (mistakes <= 1 && hintsUsed <= 1) return 2;
  return 1;
};

const TrophyIcon = () => (
  <svg
    width="36"
    height="36"
    viewBox="0 0 24 24"
    fill="none"
    aria-hidden="true"
  >
    <path
      d="M7 4h10v4a5 5 0 0 1-10 0V4Z"
      stroke="rgba(255,255,255,0.95)"
      strokeWidth="1.8"
      strokeLinejoin="round"
    />
    <path
      d="M7 7H5.5A1.5 1.5 0 0 1 4 5.5V5h3v2Zm10 0h1.5A1.5 1.5 0 0 0 20 5.5V5h-3v2Z"
      stroke="rgba(255,255,255,0.85)"
      strokeWidth="1.6"
      strokeLinejoin="round"
    />
    <path
      d="M12 13v3m-4 4h8m-6 0v-1a2 2 0 0 1 4 0v1"
      stroke="rgba(255,255,255,0.95)"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const LossIcon = () => (
  <svg
    width="34"
    height="34"
    viewBox="0 0 24 24"
    fill="none"
    aria-hidden="true"
  >
    <circle
      cx="12"
      cy="12"
      r="8"
      stroke="rgba(255,255,255,0.9)"
      strokeWidth="1.7"
    />
    <path
      d="M12 7v5l3 2"
      stroke="rgba(255,255,255,0.9)"
      strokeWidth="1.7"
      strokeLinecap="round"
    />
  </svg>
);

const StatIcon = ({ children }) => (
  <span className={styles.statIcon} aria-hidden="true">
    {children}
  </span>
);

const ResultModal = React.memo(
  ({
    show,
    result,
    timeElapsed,
    difficulty,
    mistakes,
    hintsUsed = 0,
    newBestTime = false,
    difficulties = [],
    onNewGame,
    onChangeDifficulty,
    onReviewBoard,
  }) => {
    const [windowDimension, setWindowDimension] = useState({
      width: window.innerWidth,
      height: window.innerHeight,
    });
    const [showDifficultyPicker, setShowDifficultyPicker] = useState(false);
    const [recycleConfetti, setRecycleConfetti] = useState(false);

    const isWin = result === "WON";
    const timeStr = formatTime(timeElapsed || 0);
    const stars = getStars(mistakes, hintsUsed);
    const grade =
      stars === 3 ? "Perfect!" : stars === 2 ? "Great job!" : "Completed";
    const difficultyLabel =
      difficulties.find((d) => d.value === difficulty)?.label ||
      (difficulty
        ? difficulty.charAt(0) + difficulty.slice(1).toLowerCase()
        : "");
    const currentIndex = difficulties.findIndex((d) => d.value === difficulty);
    const nextDifficulty =
      isWin && currentIndex >= 0 && currentIndex < difficulties.length - 1
        ? difficulties[currentIndex + 1]
        : null;

    useEffect(() => {
      const detectSize = () => {
        setWindowDimension({
          width: window.innerWidth,
          height: window.innerHeight,
        });
      };
      window.addEventListener("resize", detectSize);
      return () => window.removeEventListener("resize", detectSize);
    }, []);

    useEffect(() => {
      if (!show || !isWin || prefersReducedMotion()) return undefined;
      const start = setTimeout(() => setRecycleConfetti(true), 0);
      const stop = setTimeout(() => setRecycleConfetti(false), 4000);
      return () => {
        clearTimeout(start);
        clearTimeout(stop);
      };
    }, [show, isWin]);

    const showConfetti = isWin && show && !prefersReducedMotion();

    return (
      <>
        {showConfetti && (
          <Confetti
            width={windowDimension.width}
            height={windowDimension.height}
            recycle={recycleConfetti}
            numberOfPieces={220}
            gravity={0.25}
            style={{
              position: "fixed",
              top: 0,
              left: 0,
              zIndex: 2000,
              pointerEvents: "none",
            }}
          />
        )}
        <Modal
          show={show}
          onHide={isWin ? onNewGame : onReviewBoard}
          centered
          backdrop="static"
          keyboard={false}
          className={styles.resultModal}
        >
          <Modal.Header
            className={`${isWin ? styles.winHeader : styles.lossHeader} text-white border-0`}
          >
            <Modal.Title className="w-100 text-center">
              <div className={styles.headerContent}>
                <div className={styles.headerIcon}>
                  {isWin ? <TrophyIcon /> : <LossIcon />}
                </div>
                <h2 className={styles.title}>
                  {isWin ? "Victory!" : "Game Over"}
                </h2>
                {isWin ? (
                  <>
                    <div
                      className={styles.starsDisplay}
                      aria-label={`${stars} out of 3 stars`}
                    >
                      {[1, 2, 3].map((star) => (
                        <span
                          key={star}
                          className={`${styles.star} ${star <= stars ? styles.filled : styles.empty} ${star <= stars ? styles.starPop : ""}`}
                          style={
                            star <= stars
                              ? { animationDelay: `${star * 0.08}s` }
                              : undefined
                          }
                        >
                          ★
                        </span>
                      ))}
                    </div>
                    <span className={styles.gradeBadge}>{grade}</span>
                  </>
                ) : (
                  <p className={styles.lossSubtitle}>
                    You used all {MAX_MISTAKES} mistakes.
                  </p>
                )}
              </div>
            </Modal.Title>
          </Modal.Header>

          <Modal.Body className={styles.body}>
            <div className="text-center mb-3 mt-1">
              <p className={styles.message}>
                {isWin
                  ? "Puzzle solved. Nice work."
                  : "Take a breath and try a new puzzle."}
              </p>
              {isWin && newBestTime && (
                <span className={styles.bestTimeBadge}>New best time</span>
              )}
              {isWin && nextDifficulty && stars === 3 && (
                <div className={styles.nextHint}>
                  Ready for {nextDifficulty.label}?
                </div>
              )}
            </div>

            <div className={styles.statsGrid}>
              <div className={styles.statCard}>
                <StatIcon>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                    <circle
                      cx="12"
                      cy="12"
                      r="8"
                      stroke="currentColor"
                      strokeWidth="1.8"
                    />
                    <path
                      d="M12 8v4l2.5 1.5"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                    />
                  </svg>
                </StatIcon>
                <div className={styles.statLabel}>
                  {isWin ? "Time" : "Time survived"}
                </div>
                <div className={styles.statValue}>{timeStr}</div>
              </div>
              <div
                className={`${styles.statCard} ${!isWin ? styles.mistakeStat : ""}`}
              >
                <StatIcon>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                    <circle
                      cx="12"
                      cy="12"
                      r="8"
                      stroke="currentColor"
                      strokeWidth="1.8"
                    />
                    <path
                      d="m9 9 6 6m0-6-6 6"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                    />
                  </svg>
                </StatIcon>
                <div className={styles.statLabel}>Mistakes</div>
                <div className={styles.statValue}>
                  {mistakes}/{MAX_MISTAKES}
                </div>
              </div>
              <div className={styles.statCard}>
                <StatIcon>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                    <path
                      d="M9 18h6m-5 2h4m-2-14a4 4 0 0 0-2.5 7.1c.5.4.8 1 .8 1.7V16h3.4v-1.2c0-.7.3-1.3.8-1.7A4 4 0 0 0 12 6Z"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                    />
                  </svg>
                </StatIcon>
                <div className={styles.statLabel}>Hints</div>
                <div className={styles.statValue}>{hintsUsed}</div>
              </div>
              <div className={styles.statCard}>
                <StatIcon>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                    <path
                      d="M4 7h16M4 12h16M4 17h16M8 4v16m8-16v16"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                    />
                  </svg>
                </StatIcon>
                <div className={styles.statLabel}>Difficulty</div>
                <div className={styles.statValue}>{difficultyLabel}</div>
              </div>
            </div>

            <div className={styles.actions}>
              <button className={styles.primaryBtn} onClick={onNewGame}>
                {isWin ? "Play Again" : "Try Again"}
              </button>
              <button
                className={styles.secondaryBtn}
                onClick={() => setShowDifficultyPicker((v) => !v)}
              >
                Change Difficulty
              </button>
            </div>
            {showDifficultyPicker && difficulties.length > 0 && (
              <div className={styles.difficultyPicker}>
                {difficulties.map((d) => (
                  <button
                    key={d.value}
                    className={`${styles.difficultyBtn} ${d.value === difficulty ? styles.activeDifficulty : ""} ${nextDifficulty?.value === d.value ? styles.nextDifficulty : ""}`}
                    onClick={() => onChangeDifficulty(d.value)}
                  >
                    {d.label}
                    {nextDifficulty?.value === d.value ? " · Next" : ""}
                  </button>
                ))}
              </div>
            )}
            <button className={styles.reviewBtn} onClick={onReviewBoard}>
              Review Board
            </button>
          </Modal.Body>
        </Modal>
      </>
    );
  },
);

export default ResultModal;
