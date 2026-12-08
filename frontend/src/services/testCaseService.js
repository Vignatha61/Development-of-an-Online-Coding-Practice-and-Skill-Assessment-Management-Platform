
import axios from "axios";

// =========================================================
// API URL
// =========================================================

const API_URL =
  "https://coding-platform-backend-bjle.onrender.com/api/testcases";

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
          "Content-Type": "application/json",
        },
      }
    : {};
};

// =========================================================
// ADMIN - CREATE SINGLE TEST CASE
// =========================================================

export const createTestCase = (
  problemId,
  data
) =>
  axios.post(
    `${API_URL}/problem/${problemId}`,
    data,
    authConfig()
  );

// =========================================================
// ADMIN - CREATE BULK TEST CASES
// =========================================================

export const createBulkTestCases = (
  problemId,
  data
) =>
  axios.post(
    `${API_URL}/problem/${problemId}/bulk`,
    data,
    authConfig()
  );

// =========================================================
// PUBLIC - GET VISIBLE TEST CASES ONLY
// =========================================================

export const getVisibleTestCasesByProblem = (
  problemId
) =>
  axios.get(
    `${API_URL}/problem/${problemId}`,
    authConfig()
  );

// =========================================================
// ADMIN - GET ALL TEST CASES
// =========================================================

export const getAllTestCasesByProblem = (
  problemId
) =>
  axios.get(
    `${API_URL}/problem/${problemId}/all`,
    authConfig()
  );

// =========================================================
// ADMIN - UPDATE TEST CASE
// =========================================================

export const updateTestCase = (
  id,
  data
) =>
  axios.put(
    `${API_URL}/${id}`,
    data,
    authConfig()
  );

// =========================================================
// ADMIN - DELETE TEST CASE
// =========================================================

export const deleteTestCase = (
  id
) =>
  axios.delete(
    `${API_URL}/${id}`,
    authConfig()
  );
