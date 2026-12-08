
import axios from "axios";

// API
const API_URL =
  "https://coding-platform-backend-bjle.onrender.com/api/contests";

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

// ERROR MESSAGE
export const getContestErrorMessage = (
  error,
  fallback = "Something went wrong."
) => {
  if (error?.response?.data?.message) {
    return error.response.data.message;
  }

  if (typeof error?.response?.data === "string") {
    return error.response.data;
  }

  if (error?.message) {
    return error.message;
  }

  return fallback;
};

// GET ALL CONTESTS
export const getAllContests = () =>
  axios.get(API_URL, authConfig());

// GET UPCOMING CONTESTS
export const getUpcomingContests = () =>
  axios.get(`${API_URL}/upcoming`, authConfig());

// GET LIVE CONTESTS
export const getLiveContests = () =>
  axios.get(`${API_URL}/live`, authConfig());

// GET COMPLETED CONTESTS
export const getCompletedContests = () =>
  axios.get(`${API_URL}/completed`, authConfig());

// GET ONE CONTEST
export const getContestById = (contestId) =>
  axios.get(`${API_URL}/${contestId}`, authConfig());

// GET CONTEST RESULTS
export const getContestResults = (contestId) =>
  axios.get(`${API_URL}/${contestId}/results`, authConfig());

// REGISTER FOR CONTEST
export const registerForContest = (contestId) =>
  axios.post(
    `${API_URL}/${contestId}/register`,
    {},
    authConfig()
  );

// CONTEST SUBMISSION
export const submitContestSolution = (contestId, data) =>
  axios.post(
    `${API_URL}/${contestId}/submit`,
    data,
    authConfig()
  );

// RUN CONTEST SAMPLE TESTS
export const runContestSamples = (contestId, data) =>
  axios.post(
    `${API_URL}/${contestId}/run`,
    data,
    authConfig()
  );
