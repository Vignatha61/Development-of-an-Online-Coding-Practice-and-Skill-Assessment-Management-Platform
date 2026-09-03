import axios from "axios";

// =========================================================
// API URL
// =========================================================

const API_URL =
  "http://localhost:8080/api/testcases";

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
//
// GET /api/testcases/problem/{problemId}
//
// This endpoint intentionally returns ONLY visible
// test cases.
//
// Use this for student-facing problem pages.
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
//
// GET /api/testcases/problem/{problemId}/all
//
// This endpoint returns BOTH:
//   - visible test cases
//   - hidden test cases
//
// Use this ONLY for admin pages.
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