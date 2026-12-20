import React, { useEffect, useState } from "react";
import styles from "./ServerStatusCard.module.css";

const MINI_CELLS = ["4", "", "", "", "6", "", "", "", "2"];

const SUDOKU_TIPS = [
  "Tip: Press N anytime to toggle Notes mode",
  "Tip: Press H for a step-by-step Smart Hint",
  "Tip: Click a digit to highlight matching numbers",
  "Tip: Press Space to pause and hide the board",
];

function WakeCardBody({ tipIndex }) {
  return (
    <>
      <div className={styles.miniGrid} aria-hidden="true">
        {MINI_CELLS.map((digit, index) => (
          <div
            key={index}
            className={`${styles.miniCell} ${digit ? styles.miniCellDigit : ""}`}
            style={{ animationDelay: `${(index % 4) * 0.18}s` }}
          >
            {digit}
          </div>
        ))}
      </div>

      <div className={styles.wakeTextGroup}>
        <h2 className={styles.title}>Generating your puzzle...</h2>
        <p className={styles.subtitle}>
          Setting up a fresh 9×9 board — ready in just a moment.
        </p>
      </div>

      <div className={styles.tipPill}>{SUDOKU_TIPS[tipIndex]}</div>
    </>
  );
}

export function ServerWakeOverlay({ loadingMessage }) {
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setTick((prev) => prev + 1);
    }, 2000);
    return () => clearInterval(interval);
  }, []);

  const tipIndex = Math.floor(tick / 3) % SUDOKU_TIPS.length;

  return (
    <div className={styles.overlay} role="status" aria-live="polite">
      {tick === 0 ? (
        <div className={styles.compactLoader}>
          <div className={styles.spinner} aria-hidden="true" />
          <span className={styles.compactLabel}>
            {loadingMessage || "Loading game..."}
          </span>
        </div>
      ) : (
        <div className={styles.wakeCard}>
          <WakeCardBody tipIndex={tipIndex} />
        </div>
      )}
    </div>
  );
}

export function ServerConnectionCard() {
  const [tipIndex, setTipIndex] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setTipIndex((prev) => (prev + 1) % SUDOKU_TIPS.length);
    }, 6000);
    return () => clearInterval(interval);
  }, []);

  return (
    <section className={styles.statusCard} role="status" aria-live="polite">
      <WakeCardBody tipIndex={tipIndex} />
    </section>
  );
}
