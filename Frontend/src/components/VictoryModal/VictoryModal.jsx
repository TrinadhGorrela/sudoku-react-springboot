import React, { useEffect, useState } from "react";
import { Modal } from "react-bootstrap";
import Confetti from "react-confetti";
import { formatTime } from "../../utils/sudokuHelpers";
import styles from "./VictoryModal.module.css";
import { MAX_MISTAKES } from "../../constants/gameConstants";

const VictoryModal = ({
  show,
  timeElapsed,
  difficulty,
  mistakes,
  hintsUsed = 0,
  onNewGame,
}) => {
  const [windowDimension, setWindowDimension] = useState({
    width: window.innerWidth,
    height: window.innerHeight,
  });

  const timeStr = formatTime(timeElapsed);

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

  return (
    <>
      {show && mistakes < MAX_MISTAKES && (
        <Confetti
          width={windowDimension.width}
          height={windowDimension.height}
          recycle={true}
          numberOfPieces={300}
        />
      )}
      <Modal
        show={show}
        onHide={onNewGame}
        centered
        backdrop="static"
        keyboard={false}
        size="lg"
        className={styles.victoryModal}
      >
        <Modal.Header
          className={
            mistakes >= MAX_MISTAKES
              ? "bg-danger text-white border-0"
              : `${styles.bgGradientSuccess} text-white border-0`
          }
        >
          <Modal.Title className="w-100 text-center">
            <div className={styles.victoryHeader}>
              <h2 className="display-4 fw-bold mb-2">
                {mistakes >= MAX_MISTAKES ? "Game Over!" : "Victory!"}
              </h2>
            </div>
          </Modal.Title>
        </Modal.Header>

        <Modal.Body className="p-3">
          <div className="text-center mb-4 mt-2">
            <h4 className="text-muted">
              {mistakes >= MAX_MISTAKES
                ? `You reached ${MAX_MISTAKES} mistakes. Better luck next time!`
                : "Great job! You've solved the puzzle."}
            </h4>
          </div>

          <div className={`${styles.statsGrid} mb-4`}>
            <div className={styles.statCard}>
              <div className={styles.statIcon}>
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="24"
                  height="24"
                  fill="currentColor"
                  viewBox="0 0 16 16"
                >
                  <path d="M8 3.5a.5.5 0 0 0-1 0V9a.5.5 0 0 0 .252.434l3.5 2a.5.5 0 0 0 .496-.868L8 8.71V3.5z" />
                  <path d="M8 16A8 8 0 1 0 8 0a8 8 0 0 0 0 16zm7-8A7 7 0 1 1 1 8a7 7 0 0 1 14 0z" />
                </svg>
              </div>
              <div className={styles.statLabel}>Time</div>
              <div className={styles.statValue}>{timeStr}</div>
            </div>
            <div className={styles.statCard}>
              <div className={styles.statIcon}>
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="24"
                  height="24"
                  fill="currentColor"
                  viewBox="0 0 16 16"
                >
                  <path d="M16 8A8 8 0 1 1 0 8a8 8 0 0 1 16 0zM5.354 4.646a.5.5 0 1 0-.708.708L7.293 8l-2.647 2.646a.5.5 0 0 0 .708.708L8 8.707l2.646 2.647a.5.5 0 0 0 .708-.708L8.707 8l2.647-2.646a.5.5 0 0 0-.708-.708L8 7.293 5.354 4.646z" />
                </svg>
              </div>
              <div className={styles.statLabel}>Mistakes</div>
              <div className={styles.statValue}>{mistakes}</div>
            </div>
            <div className={styles.statCard}>
              <div className={styles.statIcon}>
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="24"
                  height="24"
                  fill="currentColor"
                  viewBox="0 0 16 16"
                >
                  <path d="M2 6a6 6 0 1 1 10.174 4.31c-.203.196-.359.4-.453.619l-.762 1.769A.5.5 0 0 1 10.5 13a.5.5 0 0 1 0 1 .5.5 0 0 1 0 1l-.224.447a1 1 0 0 1-.894.553H6.618a1 1 0 0 1-.894-.553L5.5 15a.5.5 0 0 1 0-1 .5.5 0 0 1 0-1 .5.5 0 0 1-.46-.302l-.761-1.77a1.964 1.964 0 0 0-.453-.618A5.984 5.984 0 0 1 2 6zm6-5a5 5 0 0 0-3.479 8.592c.263.254.514.564.676.941L5.83 12h4.342l.632-1.467c.162-.377.413-.687.676-.941A5 5 0 0 0 8 1z" />
                </svg>
              </div>
              <div className={styles.statLabel}>Hints</div>
              <div className={styles.statValue}>{hintsUsed}</div>
            </div>
            <div className={styles.statCard}>
              <div className={styles.statIcon}>
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="24"
                  height="24"
                  fill="currentColor"
                  viewBox="0 0 16 16"
                >
                  <path d="M8.277.084a.5.5 0 0 0-.554 0l-7.5 5A.5.5 0 0 0 .5 6h1.875v7H1.5a.5.5 0 0 0 0 1h13a.5.5 0 1 0 0-1h-.875V6H15.5a.5.5 0 0 0 .277-.916l-7.5-5zM12.375 6v7h-1.25V6h1.25zm-2.5 0v7h-1.25V6h1.25zm-2.5 0v7h-1.25V6h1.25zm-2.5 0v7h-1.25V6h1.25zM8 4a1 1 0 1 1 0-2 1 1 0 0 1 0 2zM.5 15a.5.5 0 0 0 0 1h15a.5.5 0 1 0 0-1H.5z" />
                </svg>
              </div>
              <div className={styles.statLabel}>Difficulty</div>
              <div className={styles.statValue}>{difficulty}</div>
            </div>
          </div>

          <button
            className={`${styles.playAgainBtn} w-100 rounded-pill fw-bold py-2 shadow mt-2`}
            onClick={onNewGame}
          >
            Play Again
          </button>
        </Modal.Body>
      </Modal>
    </>
  );
};

export default VictoryModal;
