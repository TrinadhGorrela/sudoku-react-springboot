import { storageManager } from "./storageManager";
import { GRID_SIZE } from "../constants/gameConstants";

export const formatTime = (seconds) => {
  const minutes = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${minutes.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
};

export const getEmptyNotes = () =>
  Array(GRID_SIZE)
    .fill(null)
    .map(() =>
      Array(GRID_SIZE)
        .fill(null)
        .map(() => []),
    );

export const removeRelatedNotes = (notes, row, col, value) => {
  const newNotes = notes.map((noteRow) => noteRow.map((cell) => [...cell]));

  for (let i = 0; i < GRID_SIZE; i++) {
    newNotes[row][i] = newNotes[row][i].filter((n) => n !== value);
    newNotes[i][col] = newNotes[i][col].filter((n) => n !== value);
  }

  const boxStride = GRID_SIZE / 3;
  const boxRow = Math.floor(row / boxStride) * boxStride;
  const boxCol = Math.floor(col / boxStride) * boxStride;
  for (let r = boxRow; r < boxRow + boxStride; r++) {
    for (let c = boxCol; c < boxCol + boxStride; c++) {
      newNotes[r][c] = newNotes[r][c].filter((n) => n !== value);
    }
  }

  return newNotes;
};

export const saveGameIdentity = (gameId, difficulty) => {
  if (!gameId) return;
  storageManager.save("sudokuGameId", gameId);
  storageManager.save("sudokuDifficulty", difficulty);
};

export const loadGameIdentity = () => ({
  gameId: storageManager.load("sudokuGameId", null),
  difficulty: storageManager.load("sudokuDifficulty", "MEDIUM"),
});

export const clearGameIdentity = () => {
  const keys = [
    "sudokuGameId",
    "sudokuDifficulty",
    "sudokuTime",
    "sudokuTimerRunning",
    "sudokuBoard",
    "sudokuPuzzle",
    "sudokuNotes",
    "sudokuHintsUsed",
    "sudokuHint",
  ];

  keys.forEach((key) => storageManager.remove(key));
};

export const saveUserSession = (user) => {
  if (!user) return;
  storageManager.save("sudokuUser", user);
};

export const loadUserSession = () => storageManager.load("sudokuUser", null);

export const clearUserSession = () => {
  storageManager.remove("sudokuUser");
};
