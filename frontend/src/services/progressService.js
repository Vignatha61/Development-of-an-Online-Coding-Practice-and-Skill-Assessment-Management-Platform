import axios from "axios";


// =========================================================
// API URL
// =========================================================

const API_URL =
    "http://localhost:8080/api/progress";


// =========================================================
// AUTH CONFIG
// =========================================================

const authConfig = () => {

    const token =
        localStorage.getItem(
            "token"
        );


    return token
        ? {
            headers: {
                Authorization:
                    `Bearer ${token}`,
            },
        }
        : {};
};


// =========================================================
// CURRENT USER HEATMAP
// =========================================================

export const getSubmissionHeatmap =
    () => {

        return axios.get(
            `${API_URL}/heatmap`,
            authConfig()
        );

    };