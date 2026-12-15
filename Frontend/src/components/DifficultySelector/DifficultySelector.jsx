import React from "react";
import styles from "./DifficultySelector.module.css";

const DifficultySelector = React.memo(
  ({ difficulty, difficulties = [], setDifficulty, disabled = false }) => {
    if (difficulties.length === 0) {
      return <span className={styles.loading}>Loading difficulties...</span>;
    }

    return (
      <div className={styles.container}>
        <span className={styles.label}>Difficulty:</span>
        {difficulties.map((diff) => (
          <button
            key={diff.value}
            onClick={() => setDifficulty(diff.value)}
            className={`${styles.buttons} ${difficulty === diff.value ? styles.active : ""}`}
            disabled={disabled}
          >
            {diff.label}
          </button>
        ))}
      </div>
    );
  },
);

export default DifficultySelector;
