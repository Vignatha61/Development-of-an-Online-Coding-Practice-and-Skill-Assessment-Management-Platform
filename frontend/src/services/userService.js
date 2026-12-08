
import axios from "axios";

const API_URL = "https://coding-platform-backend-bjle.onrender.com/api/users";

// AUTH CONFIG

const authConfig = () => {
  const token = localStorage.getItem("token");

  return token
    ? {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    : {};
};

// GET CURRENT USER

export const getCurrentUser = () =>
  axios.get(`${API_URL}/me`, authConfig());

// GET CURRENT USER XP

export const getMyXP = () =>
  axios.get(`${API_URL}/me/xp`, authConfig());
