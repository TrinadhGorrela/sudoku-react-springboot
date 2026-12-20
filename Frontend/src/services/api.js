import { GRID_SIZE } from "../constants/gameConstants";

const API_BASE = (import.meta.env.VITE_API_BASE_URL || "").replace(/\/+$/, "");
const API_BASE_URL = `${API_BASE}/api/game`;
const USER_API_URL = `${API_BASE}/api/user`;

async function apiCall(url, options = {}) {
  try {
    const response = await fetch(url, options);

    if (!response.ok) {
      let errorData = {};
      try {
        errorData = await response.clone().json();
      } catch {
        try {
          const text = await response.clone().text();
          if (text) errorData = { message: text };
        } catch {
          void 0;
        }
      }

      const errorMsg = errorData.message || errorData.error;

      if (response.status === 404 && url.includes("/hint")) {
        throw new Error(errorMsg || "No hint available");
      }
      if (response.status === 404) {
        throw new Error(errorMsg || "Game not found");
      }
      if (response.status === 409 && url.includes("/undo")) {
        throw new Error(errorMsg || "Cannot undo - game is completed");
      }
      if (response.status === 409 && url.includes("/user/")) {
        throw new Error(errorMsg || "Account already exists");
      }
      if (response.status === 409) {
        throw new Error(errorMsg || "Game already completed");
      }
      if (response.status === 400 && url.includes("/undo")) {
        throw new Error(errorMsg || "No moves to undo");
      }

      throw new Error(errorMsg || `HTTP error! status: ${response.status}`);
    }

    if (response.status === 204) {
      return response;
    }

    return await response.json();
  } catch (error) {
    if (
      error.message.includes("Failed to fetch") ||
      error.message.includes("NetworkError")
    ) {
      throw new Error(
        "Unable to reach the server. Please check your connection or try again in a moment.",
      );
    }
    throw error;
  }
}

export const userAPI = {
  register: async (username, email, password) => {
    return await apiCall(`${USER_API_URL}/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, email, password }),
    });
  },

  login: async (usernameOrEmail, password) => {
    return await apiCall(`${USER_API_URL}/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ usernameOrEmail, password }),
    });
  },

  getUserStats: async (userId) => {
    return await apiCall(`${USER_API_URL}/${userId}/stats`);
  },
};

const convertToFrontendFormat = (backendBoard) => {
  if (!backendBoard || !Array.isArray(backendBoard)) {
    console.warn("Invalid board data, returning empty board");
    return Array(GRID_SIZE)
      .fill()
      .map(() => Array(GRID_SIZE).fill(null));
  }
  for (let r = 0; r < GRID_SIZE; r++) {
    const row = backendBoard[r];
    if (!Array.isArray(row)) {
      console.warn("Invalid row data, returning empty row");
      backendBoard[r] = Array(GRID_SIZE).fill(null);
    } else {
      for (let c = 0; c < GRID_SIZE; c++) {
        if (row[c] === 0) row[c] = null;
      }
    }
  }
  return backendBoard;
};

const formatGameData = (data) => {
  if (!data) return data;
  data.puzzle = convertToFrontendFormat(data.puzzle);
  data.currentBoard = convertToFrontendFormat(data.currentBoard);
  data.wrongCells = Array.isArray(data.wrongCells)
    ? data.wrongCells.map(([row, col]) => `${row}-${col}`)
    : [];
  return data;
};

export const gameAPI = {
  getDifficulties: async () => {
    return await apiCall(`${API_BASE_URL}/difficulties`);
  },

  startGame: async (difficulty, userId) => {
    const difficultyParam = (difficulty || "MEDIUM").toUpperCase();
    const url = userId
      ? `${API_BASE_URL}/start?difficulty=${difficultyParam}&userId=${userId}`
      : `${API_BASE_URL}/start?difficulty=${difficultyParam}`;
    const data = await apiCall(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
    });
    return formatGameData(data);
  },

  getGame: async (gameId) => {
    const data = await apiCall(`${API_BASE_URL}/${gameId}`);
    return formatGameData(data);
  },

  makeMove: async (gameId, row, col, value) => {
    const data = await apiCall(`${API_BASE_URL}/${gameId}/move`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ row, col, value: value || 0 }),
    });
    return formatGameData(data);
  },

  undoMove: async (gameId) => {
    const data = await apiCall(`${API_BASE_URL}/${gameId}/undo`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
    });
    return formatGameData(data);
  },

  updateNotes: async (gameId, notes) => {
    const data = await apiCall(`${API_BASE_URL}/${gameId}/notes`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ notes }),
    });
    return formatGameData(data);
  },

  pauseTimer: async (gameId, fetchOptions = {}) => {
    const data = await apiCall(`${API_BASE_URL}/${gameId}/timer/pause`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      ...fetchOptions,
    });
    return formatGameData(data);
  },

  resumeTimer: async (gameId) => {
    const data = await apiCall(`${API_BASE_URL}/${gameId}/timer/resume`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
    });
    return formatGameData(data);
  },

  getHint: async (gameId) => {
    return await apiCall(`${API_BASE_URL}/${gameId}/hint`);
  },

  clearHint: async (gameId) => {
    const data = await apiCall(`${API_BASE_URL}/${gameId}/hint`, {
      method: "DELETE",
    });
    return formatGameData(data);
  },

  validateSolution: async (gameId) => {
    return await apiCall(`${API_BASE_URL}/${gameId}/validate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
    });
  },

  deleteGame: async (gameId) => {
    return await apiCall(`${API_BASE_URL}/${gameId}`, {
      method: "DELETE",
    });
  },
};
