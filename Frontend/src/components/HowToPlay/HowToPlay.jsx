import React from "react";
import styles from "./HowToPlay.module.css";

const MINI_SOLUTION = [
  [5, 3, 4, 6, 7, 8, 9, 1, 2],
  [6, 7, 2, 1, 9, 5, 3, 4, 8],
  [1, 9, 8, 3, 4, 2, 5, 6, 7],
  [8, 5, 9, 7, 6, 1, 4, 2, 3],
  [4, 2, 6, 8, 5, 3, 7, 9, 1],
  [7, 1, 3, 9, 2, 4, 8, 5, 6],
  [9, 6, 1, 5, 3, 7, 2, 8, 4],
  [2, 8, 7, 4, 1, 9, 6, 3, 5],
  [3, 4, 5, 2, 8, 6, 1, 7, 9],
];

const SPARSE_CONTEXT = new Set([
  "0-0",
  "0-4",
  "1-7",
  "2-1",
  "3-0",
  "4-8",
  "5-2",
  "6-6",
  "7-4",
  "8-1",
  "8-8",
]);

const ruleVisuals = [
  {
    id: "row",
    title: "Each row",
    caption:
      "Every horizontal row must contain the numbers 1–9 without repeating.",
    isHighlighted: (r) => r === 2,
    isAccentCell: (r, c) => r === 2 && c === 5,
  },
  {
    id: "column",
    title: "Each column",
    caption:
      "Every vertical column must contain the numbers 1–9 without repeating.",
    isHighlighted: (_, c) => c === 3,
    isAccentCell: (r, c) => r === 4 && c === 3,
  },
  {
    id: "box",
    title: "Each 3×3 box",
    caption:
      "Every 3×3 outlined block must contain all digits from 1 to 9 once.",
    isHighlighted: (r, c) => r >= 3 && r <= 5 && c >= 3 && c <= 5,
    isAccentCell: (r, c) => r === 4 && c === 4,
  },
];

const controlItems = [
  {
    id: "numbers",
    title: "Numbers 1–9",
    shortcut: "1–9",
    caption: "Tap a cell and press 1–9 to place a digit.",
    icon: <span className={styles.keycap}>1–9</span>,
  },
  {
    id: "notes",
    title: "Notes mode",
    shortcut: "N",
    caption: "Toggle pencil marks for possible candidates.",
    icon: (
      <svg
        width="20"
        height="20"
        fill="currentColor"
        viewBox="0 0 16 16"
        aria-hidden="true"
      >
        <path d="M12.146.146a.5.5 0 0 1 .708 0l3 3a.5.5 0 0 1 0 .708l-10 10a.5.5 0 0 1-.168.11l-5 2a.5.5 0 0 1-.65-.65l2-5a.5.5 0 0 1 .11-.168zM11.207 2.5 13.5 4.793 14.793 3.5 12.5 1.207zm1.586 3L10.5 3.207 4 9.707V10h.5a.5.5 0 0 1 .5.5v.5h.5a.5.5 0 0 1 .5.5v.5h.293zm-9.761 5.175-.106.106-1.528 3.821 3.821-1.528.106-.106A.5.5 0 0 1 5 12.5V12h-.5a.5.5 0 0 1-.5-.5V11h-.5a.5.5 0 0 1-.468-.325" />
      </svg>
    ),
  },
  {
    id: "undo",
    title: "Undo move",
    shortcut: "Ctrl+Z",
    caption: "Step backward through your recent placements.",
    icon: (
      <svg
        width="20"
        height="20"
        fill="currentColor"
        viewBox="0 0 16 16"
        aria-hidden="true"
      >
        <path
          fillRule="evenodd"
          d="M8 3a5 5 0 1 1-4.546 2.914.5.5 0 0 0-.908-.417A6 6 0 1 0 8 2z"
        />
        <path d="M8 4.466V.534a.25.25 0 0 0-.41-.192L5.23 2.308a.25.25 0 0 0 0 .384l2.36 1.966A.25.25 0 0 0 8 4.466" />
      </svg>
    ),
  },
  {
    id: "hint",
    title: "Smart hint",
    shortcut: "H",
    caption: "Get a step-by-step clue when stuck (up to 3).",
    icon: (
      <svg
        width="22"
        height="22"
        fill="currentColor"
        viewBox="0 0 16 16"
        aria-hidden="true"
      >
        <path d="M2 6a6 6 0 1 1 10.174 4.31c-.203.196-.359.4-.453.619l-.762 1.769A.5.5 0 0 1 10.5 13a.5.5 0 0 1 0 1 .5.5 0 0 1 0 1l-.224.447a1 1 0 0 1-.894.553H6.618a1 1 0 0 1-.894-.553L5.5 15a.5.5 0 0 1 0-1 .5.5 0 0 1 0-1 .5.5 0 0 1-.46-.302l-.761-1.77a2 2 0 0 0-.453-.618A5.98 5.98 0 0 1 2 6m6-5a5 5 0 0 0-3.479 8.592c.263.254.514.564.676.941L5.83 12h4.342l.632-1.467c.162-.377.413-.687.676-.941A5 5 0 0 0 8 1" />
      </svg>
    ),
  },
  {
    id: "clear",
    title: "Clear cell",
    shortcut: "Del",
    caption: "Tap the same number again or press Backspace.",
    icon: (
      <svg
        width="20"
        height="20"
        fill="currentColor"
        viewBox="0 0 16 16"
        aria-hidden="true"
      >
        <path d="M5.83 5.146a.5.5 0 0 0 0 .708L7.975 8l-2.147 2.146a.5.5 0 0 0 .707.708l2.147-2.147 2.146 2.147a.5.5 0 0 0 .707-.708L9.39 8l2.146-2.146a.5.5 0 0 0-.707-.708L8.683 7.293 6.536 5.146a.5.5 0 0 0-.707 0z" />
        <path d="M13.683 1a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-7.08a2 2 0 0 1-1.519-.698L.241 8.65a1 1 0 0 1 0-1.302L5.084 1.7A2 2 0 0 1 6.603 1zm-7.08 1a1 1 0 0 0-.76.35L1 8l4.844 5.65a1 1 0 0 0 .759.35h7.08a1 1 0 0 0 1-1V3a1 1 0 0 0-1-1z" />
      </svg>
    ),
  },
  {
    id: "pause",
    title: "Pause clock",
    shortcut: "Space",
    caption: "Stop the timer and hide the board during breaks.",
    icon: (
      <svg
        width="20"
        height="20"
        fill="currentColor"
        viewBox="0 0 16 16"
        aria-hidden="true"
      >
        <path d="M5.5 3.5A1.5 1.5 0 0 1 7 5v6a1.5 1.5 0 0 1-3 0V5a1.5 1.5 0 0 1 1.5-1.5zm5 0A1.5 1.5 0 0 1 12 5v6a1.5 1.5 0 0 1-3 0V5a1.5 1.5 0 0 1 1.5-1.5z" />
      </svg>
    ),
  },
];

const tipCards = [
  {
    id: "scan",
    title: "Scan full groups first",
    caption:
      "Start with rows, columns, or 3×3 boxes that already have most digits filled.",
    visual: (
      <div className={styles.tipBoxGrid} aria-hidden="true">
        {[1, 2, 3, 4, "?", 6, 7, 8, 9].map((val, idx) => (
          <div
            key={idx}
            className={`${styles.tipBoxCell} ${val === "?" ? styles.tipBoxTarget : ""}`}
          >
            {val}
          </div>
        ))}
      </div>
    ),
  },
  {
    id: "single",
    title: "Spot single candidates",
    caption:
      "Fill cells where only one number can legally fit before trying harder spots.",
    visual: (
      <div className={styles.tipSingleCell} aria-hidden="true">
        3
      </div>
    ),
  },
  {
    id: "notes",
    title: "Use Notes for tough spots",
    caption:
      "Track candidates with pencil marks — placing a digit auto-clears matching notes.",
    visual: (
      <div className={styles.tipNotesCell} aria-hidden="true">
        {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
          <span key={n}>{n === 2 || n === 5 || n === 8 ? n : ""}</span>
        ))}
      </div>
    ),
  },
  {
    id: "mistakes",
    title: "Watch the 3-mistake limit",
    caption:
      "Check your logic before placing — reaching 3 mistakes ends the game.",
    visual: (
      <div className={styles.tipMistakeBadge} aria-hidden="true">
        <span className={styles.tipMistakeLabel}>Mistakes</span>
        <span className={styles.tipMistakeCount}>2/3</span>
      </div>
    ),
  },
];

const MiniBoard = ({ isHighlighted, isAccentCell }) => (
  <div className={styles.miniBoard} aria-hidden="true">
    {MINI_SOLUTION.map((row, r) =>
      row.map((val, c) => {
        const highlighted = isHighlighted(r, c);
        const accent = isAccentCell(r, c);
        const showDigit = highlighted || SPARSE_CONTEXT.has(`${r}-${c}`);
        return (
          <div
            key={`${r}-${c}`}
            className={[
              styles.miniCell,
              highlighted ? styles.miniHighlighted : "",
              accent ? styles.miniAccent : "",
              c === 2 || c === 5 ? styles.boxRight : "",
              r === 2 || r === 5 ? styles.boxBottom : "",
            ]
              .filter(Boolean)
              .join(" ")}
          >
            {showDigit ? val : ""}
          </div>
        );
      }),
    )}
  </div>
);

const HowToPlay = React.memo(() => {
  return (
    <section className={styles.section} aria-labelledby="how-to-play-title">
      <div className={styles.inner}>
        <div className={styles.header}>
          <h2 id="how-to-play-title" className={styles.title}>
            How to play Sudoku
          </h2>
          <p className={styles.subtitle}>
            The goal is to fill every cell on the 9×9 grid with numbers 1 to 9
            so no digit repeats in any row, column, or 3×3 box.
          </p>
        </div>

        <div className={styles.rulesGrid}>
          {ruleVisuals.map((rule) => (
            <article key={rule.id} className={styles.ruleCard}>
              <MiniBoard
                isHighlighted={rule.isHighlighted}
                isAccentCell={rule.isAccentCell}
              />
              <h3 className={styles.ruleTitle}>{rule.title}</h3>
              <p className={styles.ruleCaption}>{rule.caption}</p>
            </article>
          ))}
        </div>

        <div className={styles.subSection}>
          <h3 className={styles.subTitle}>Controls</h3>
          <div className={styles.controlsGrid}>
            {controlItems.map((item) => (
              <article key={item.id} className={styles.controlCard}>
                <div className={styles.controlIcon}>{item.icon}</div>
                <div className={styles.controlText}>
                  <div className={styles.controlHeaderRow}>
                    <h4 className={styles.controlTitle}>{item.title}</h4>
                    {item.shortcut && (
                      <kbd className={styles.shortcutTag}>{item.shortcut}</kbd>
                    )}
                  </div>
                  <p className={styles.controlCaption}>{item.caption}</p>
                </div>
              </article>
            ))}
          </div>
        </div>

        <div className={styles.subSection}>
          <h3 className={styles.subTitle}>Quick tips</h3>
          <div className={styles.tipsGrid}>
            {tipCards.map((tip) => (
              <article key={tip.id} className={styles.tipCard}>
                <div className={styles.tipVisual}>{tip.visual}</div>
                <div className={styles.tipText}>
                  <h4 className={styles.tipTitle}>{tip.title}</h4>
                  <p className={styles.tipCaption}>{tip.caption}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
});

export default HowToPlay;
