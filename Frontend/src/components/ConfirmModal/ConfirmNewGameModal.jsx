import React from "react";
import { Modal } from "react-bootstrap";
import styles from "./ConfirmNewGameModal.module.css";

const ConfirmNewGameModal = React.memo(
  ({ show, currentLabel, targetLabel, isSameDifficulty, onConfirm, onCancel }) => {
    return (
      <Modal
        show={show}
        onHide={onCancel}
        centered
        size="sm"
        className={styles.confirmModal}
      >
        <Modal.Body className={styles.body}>
          <div className={styles.iconBadge} aria-hidden="true">
            <svg
              width="22"
              height="22"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.1"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
              <path d="M3 3v5h5" />
            </svg>
          </div>
          <h3 className={styles.title}>Start a new game?</h3>
          <p className={styles.message}>
            {isSameDifficulty
              ? `Your current ${currentLabel} progress will be lost. Start a fresh ${targetLabel} puzzle?`
              : `Your current ${currentLabel} progress will be lost. Switch to ${targetLabel} and start a new game?`}
          </p>
          <div className={styles.actions}>
            <button type="button" className={styles.cancelBtn} onClick={onCancel}>
              Keep Playing
            </button>
            <button type="button" className={styles.confirmBtn} onClick={onConfirm}>
              Start New Game
            </button>
          </div>
        </Modal.Body>
      </Modal>
    );
  },
);

export default ConfirmNewGameModal;
