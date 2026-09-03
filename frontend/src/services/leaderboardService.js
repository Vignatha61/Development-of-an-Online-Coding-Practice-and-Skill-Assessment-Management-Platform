import axios from "axios";


// =========================================================
// API
// =========================================================

const API_URL =
    "http://localhost:8080/api/leaderboard";


// =========================================================
// AUTH
// =========================================================

const authConfig = () => {

    const token =
        localStorage.getItem("token") ||
        localStorage.getItem("accessToken") ||
        localStorage.getItem("jwt");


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
// LANGUAGE NORMALIZATION
// =========================================================

export const normalizeLeaderboardLanguage =
    (language) => {

        const value =
            String(
                language || ""
            )
                .trim()
                .toLowerCase();


        switch (
            value
        ) {

            case "java":
                return "java";

            case "python":
            case "python3":
            case "py":
                return "python";

            case "cpp":
            case "c++":
                return "cpp";

            case "javascript":
            case "js":
            case "node":
            case "nodejs":
                return "javascript";

            default:
                return value;

        }

    };


// =========================================================
// GLOBAL LEADERBOARD
// GET /api/leaderboard/global
// =========================================================

export const getGlobalLeaderboard =
    () =>
        axios.get(
            `${API_URL}/global`,
            authConfig()
        );


// =========================================================
// WEEKLY LEADERBOARD
// GET /api/leaderboard/weekly
// =========================================================

export const getWeeklyLeaderboard =
    () =>
        axios.get(
            `${API_URL}/weekly`,
            authConfig()
        );


// =========================================================
// LANGUAGE LEADERBOARD
// GET /api/leaderboard/{language}
// =========================================================

export const getLanguageLeaderboard =
    (
        language
    ) => {

        const normalized =
            normalizeLeaderboardLanguage(
                language
            );


        return axios.get(
            `${API_URL}/${encodeURIComponent(
                normalized
            )}`,
            authConfig()
        );

    };


// =========================================================
// DEFAULT EXPORT
// =========================================================

export default {
    getGlobalLeaderboard,
    getWeeklyLeaderboard,
    getLanguageLeaderboard,
};