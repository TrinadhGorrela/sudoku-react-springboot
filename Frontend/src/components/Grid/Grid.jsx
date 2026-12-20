import React, { useCallback } from "react";
import styles from "./Grid.module.css";
import classNames from "classnames";
import { GRID_SIZE } from "../../constants/gameConstants";

const DIGITS = Array.from({ length: GRID_SIZE }, (_, i) => i + 1);
const EMPTY_NOTES = [];
const DIGIT_REGEX = new RegExp(`^[1-${GRID_SIZE}]$`);
const boxStride = GRID_SIZE / 3;
const SKELETON_INDICES = Array.from({ length: GRID_SIZE }, (_, i) => i);

const MemoizedGridCell = React.memo(
  ({
    rIdx,
    cIdx,
    cell,
    isPrefilled,
    isSelected,
    isRelated,
    isSameValue,
    hasError,
    cellNotes,
    isHighlightedCell,
    isHintHighlighted,
    onSelectCell,
    onInputCell,
    onNavigateCell,
  }) => {
    return (
      <td
        className={classNames(styles.cell, {
          [styles.hintCell]: isHintHighlighted,
          [styles.highlighted]: isHighlightedCell,
        })}
      >
        <div className={styles.cellContent}>
          {!cell && cellNotes.length > 0 && (
            <div className={styles.notesGrid}>
              {DIGITS.map((num) => (
                <div key={num} className={styles.noteNumber}>
                  {cellNotes.includes(num) ? num : ""}
                </div>
              ))}
            </div>
          )}

          <input
            id={`cell-${rIdx}-${cIdx}`}
            style={isPrefilled ? { "--r": rIdx, "--c": cIdx } : undefined}
            className={classNames(styles.input, {
              [styles.selectedCell]: isSelected,
              [styles.sameValue]: isSameValue,
              [styles.relatedCell]: isRelated,
              [styles.userValue]: !isPrefilled && !hasError && cell !== null,
              [styles.prefilled]: isPrefilled,
              [styles.clueReveal]: isPrefilled,
              [styles.error]: hasError,
              [styles.empty]: cell === null,
              [styles.hasValue]: cell !== null,
              [styles.hintHighlighted]: isHintHighlighted,
            })}
            type="text"
            maxLength={1}
            value={cell === null ? "" : cell}
            readOnly={isPrefilled}
            onFocus={() => onSelectCell(rIdx, cIdx)}
            onClick={() => onSelectCell(rIdx, cIdx)}
            onKeyDown={(e) => {
              if ((e.ctrlKey || e.metaKey) && ["c", "x", "a"].includes(e.key.toLowerCase())) {
                e.preventDefault();
                return;
              }
              if (e.key >= "1" && e.key <= String(GRID_SIZE)) {
                e.preventDefault();
                onInputCell(rIdx, cIdx, parseInt(e.key));
              } else if (e.key === "Backspace" || e.key === "Delete") {
                e.preventDefault();
                onInputCell(rIdx, cIdx, null);
              } else if (e.key === "ArrowUp") {
                e.preventDefault();
                onNavigateCell(Math.max(0, rIdx - 1), cIdx);
              } else if (e.key === "ArrowDown") {
                e.preventDefault();
                onNavigateCell(Math.min(GRID_SIZE - 1, rIdx + 1), cIdx);
              } else if (e.key === "ArrowLeft") {
                e.preventDefault();
                onNavigateCell(rIdx, Math.max(0, cIdx - 1));
              } else if (e.key === "ArrowRight") {
                e.preventDefault();
                onNavigateCell(rIdx, Math.min(GRID_SIZE - 1, cIdx + 1));
              }
            }}
            onChange={(e) => {
              const value = e.target.value;
              if (value === "" || DIGIT_REGEX.test(value)) {
                onInputCell(rIdx, cIdx, value === "" ? null : parseInt(value));
              }
            }}
          />
        </div>
      </td>
    );
  },
);

const Grid = React.memo(
  ({
    gameId = null,
    board,
    puzzle,
    notes,
    selected,
    setSelected,
    handleInput,
    isError,
    isTimerRunning,
    isCompleted = false,
    isLoading = false,
    onTimerToggle,
    highlightedCell,
    hintInfo,
  }) => {
    const onSelectCell = useCallback(
      (row, col) => {
        setSelected([row, col]);
      },
      [setSelected],
    );

    const onInputCell = useCallback(
      (row, col, value) => {
        handleInput(row, col, value);
      },
      [handleInput],
    );

    const onNavigateCell = useCallback(
      (row, col) => {
        setSelected([row, col]);
        document.getElementById(`cell-${row}-${col}`)?.focus();
      },
      [setSelected],
    );

    const isHighlighted = (row, col) => {
      return highlightedCell === `${row}-${col}`;
    };

    const isHintCell = (row, col) => {
      return hintInfo && hintInfo.row === row && hintInfo.col === col;
    };

    const isSkeleton = !board || board.length === 0;
    const isSwitching = !isSkeleton && isLoading;
    const showPauseOverlay = !isSkeleton && !isTimerRunning && !isCompleted;

    return (
      <div
        className={classNames(styles.container, {
          [styles.paused]: showPauseOverlay,
        })}
      >
        <div
          className={styles.boardFrame}
          onCopy={(e) => e.preventDefault()}
          onCut={(e) => e.preventDefault()}
          onContextMenu={(e) => e.preventDefault()}
          onDragStart={(e) => e.preventDefault()}
        >
          {isSwitching && (
            <div
              className={styles.topProgress}
              role="progressbar"
              aria-label="Loading new puzzle"
            >
              <div className={styles.topProgressBar} />
            </div>
          )}

          {isSkeleton ? (
            <table
              className={styles.table}
              aria-label="Loading Sudoku board"
              aria-busy="true"
            >
              <tbody>
                {SKELETON_INDICES.map((rIdx) => (
                  <tr key={rIdx}>
                    {SKELETON_INDICES.map((cIdx) => (
                      <td key={cIdx} className={styles.cell}>
                        <div
                          className={styles.skeletonCell}
                          style={{ "--r": rIdx, "--c": cIdx }}
                        />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <table
              key={gameId || "active-board"}
              className={classNames(styles.table, {
                [styles.tableSwitching]: isSwitching,
              })}
            >
              <tbody>
                {board.map((row, rIdx) => (
                  <tr key={rIdx}>
                    {row.map((cell, cIdx) => {
                      const isPrefilled = puzzle[rIdx][cIdx] != null;
                      const isSelected = Boolean(
                        !showPauseOverlay &&
                        selected &&
                        rIdx === selected[0] &&
                        cIdx === selected[1],
                      );
                      const selectedValue = selected
                        ? board[selected[0]]?.[selected[1]]
                        : null;
                      const isSameRow = selected && rIdx === selected[0];
                      const isSameCol = selected && cIdx === selected[1];
                      const isSameBox =
                        selected &&
                        Math.floor(rIdx / boxStride) ===
                          Math.floor(selected[0] / boxStride) &&
                        Math.floor(cIdx / boxStride) ===
                          Math.floor(selected[1] / boxStride);

                      const isRelated = Boolean(
                        !showPauseOverlay &&
                        (isSameRow || isSameCol || isSameBox) &&
                        !isSelected,
                      );
                      const isSameValue = Boolean(
                        !showPauseOverlay &&
                        !isSelected &&
                        selectedValue !== null &&
                        selectedValue !== undefined &&
                        cell === selectedValue,
                      );

                      const hasError = !showPauseOverlay && isError(rIdx, cIdx);
                      const currentCellNotes =
                        notes?.[rIdx]?.[cIdx] || EMPTY_NOTES;

                      const isHighlightedCell = Boolean(
                        !showPauseOverlay &&
                        (isHintCell(rIdx, cIdx) || isHighlighted(rIdx, cIdx)),
                      );
                      const isHintHighlighted = Boolean(
                        !showPauseOverlay && isHintCell(rIdx, cIdx),
                      );

                      return (
                        <MemoizedGridCell
                          key={cIdx}
                          rIdx={rIdx}
                          cIdx={cIdx}
                          cell={cell}
                          isPrefilled={isPrefilled}
                          isSelected={isSelected}
                          isRelated={isRelated}
                          isSameValue={isSameValue}
                          hasError={hasError}
                          cellNotes={currentCellNotes}
                          isHighlightedCell={isHighlightedCell}
                          isHintHighlighted={isHintHighlighted}
                          onSelectCell={onSelectCell}
                          onInputCell={onInputCell}
                          onNavigateCell={onNavigateCell}
                        />
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {showPauseOverlay && (
            <div className={styles.overlay}>
              <button onClick={onTimerToggle} className={styles.playButton}>
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="64"
                  height="64"
                  fill="#2a5298"
                  className="bi bi-play-circle-fill"
                  viewBox="0 0 16 16"
                >
                  <path d="M16 8A8 8 0 1 1 0 8a8 8 0 0 1 16 0zM6.79 5.093A.5.5 0 0 0 6 5.5v5a.5.5 0 0 0 .79.407l3.5-2.5a.5.5 0 0 0 0-.814l-3.5-2.5z" />
                </svg>
              </button>
            </div>
          )}
        </div>
      </div>
    );
  },
);

export default Grid;
