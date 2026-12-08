
import axios from "axios";

// =========================================================
// API URL
// =========================================================

const API_URL =
  "https://coding-platform-backend-bjle.onrender.com/api";

// =========================================================
// AUTH CONFIG
// =========================================================

const authConfig = () => {
  const token =
    localStorage.getItem("token");

  return token
    ? {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    : {};
};

// =========================================================
// GET CURRENT XP
// GET /api/xp/balance
// =========================================================

export const getMyXP = () =>
  axios.get(
    `${API_URL}/xp/balance`,
    authConfig()
  );

// =========================================================
// GET UNLOCKED CONTENT FOR PROBLEM
// GET /api/xp/problems/{problemId}/unlocks
// =========================================================

export const getProblemUnlocks = (
  problemId
) =>
  axios.get(
    `${API_URL}/xp/problems/${problemId}/unlocks`,
    authConfig()
  );

// =========================================================
// UNLOCK ONE HINT
//
// One request = ONE hint = 2 XP
//
// hintIndex:
// 0 = Hint 1
// 1 = Hint 2
// 2 = Hint 3
// =========================================================

export const unlockHint = (
  problemId,
  hintIndex
) =>
  axios.post(
    `${API_URL}/xp/problems/${problemId}/hints/${hintIndex}/unlock`,
    {},
    authConfig()
  );

// =========================================================
// UNLOCK EDITORIAL
//
// Cost = 10 XP
// =========================================================

export const unlockEditorial = (
  problemId
) =>
  axios.post(
    `${API_URL}/xp/problems/${problemId}/editorial/unlock`,
    {},
    authConfig()
  );

// =========================================================
// GET COMPLETE PROBLEM HELP
// GET /api/problems/{problemId}/help
// =========================================================

export const getProblemHelp = (problemId) =>
  axios.get(
    `${API_URL}/problems/${problemId}/help`,
    authConfig()
  );
