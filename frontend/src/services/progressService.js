
import axios from "axios";

// =========================================================
// API URL
// =========================================================

const API_URL =
    "https://coding-platform-backend-bjle.onrender.com/api/progress";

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
// CURRENT USER HEATMAP
// =========================================================

export const getSubmissionHeatmap = () => {
    return axios.get(
        `${API_URL}/heatmap`,
        authConfig()
    );
};
