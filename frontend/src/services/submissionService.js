import axios from "axios";

/* =========================================================
   SUBMISSION API
========================================================= */

const submissionApi = axios.create({
  baseURL: "http://localhost:8080/api",
  headers: {
    "Content-Type": "application/json",
  },
});

/* =========================================================
   AUTH INTERCEPTOR
========================================================= */

submissionApi.interceptors.request.use(
  (config) => {
    const token =
      localStorage.getItem("token") ||
      localStorage.getItem("accessToken") ||
      localStorage.getItem("jwt");

    if (token) {
      config.headers = config.headers || {};

      config.headers.Authorization =
        `Bearer ${token}`;
    }

    return config;
  },
  (error) => Promise.reject(error)
);

/* =========================================================
   LANGUAGE NORMALIZATION
========================================================= */

export const normalizeLanguage = (language) => {
  const value = String(
    language || ""
  ).trim();

  const languages = {
    Java: "java",
    java: "java",

    Python: "python",
    python: "python",

    "C++": "cpp",
    cpp: "cpp",
    "c++": "cpp",

    JavaScript: "javascript",
    Javascript: "javascript",
    javascript: "javascript",

    JS: "javascript",
    js: "javascript",
  };

  return (
    languages[value] ||
    value.toLowerCase()
  );
};

/* =========================================================
   CREATE SUBMISSION
   POST /api/submissions
========================================================= */

export const createSubmission = async ({
  problemId,
  sourceCode,
  language,
}) => {
  return submissionApi.post(
    "/submissions",
    {
      problemId: Number(problemId),
      sourceCode,
      language: normalizeLanguage(language),
    }
  );
};

/* =========================================================
   RUN SAMPLE TEST CASES
   POST /api/submissions/run-samples
========================================================= */

export const runSampleTests = async ({
  problemId,
  sourceCode,
  language,
}) => {
  return submissionApi.post(
    "/submissions/run-samples",
    {
      problemId: Number(problemId),
      sourceCode,
      language: normalizeLanguage(language),
    }
  );
};

/* =========================================================
   ALIAS
   Some components may use runSamples / runSampleTests
========================================================= */

export const runSamples = runSampleTests;

/* =========================================================
   GET SUBMISSION BY ID
   GET /api/submissions/{id}
========================================================= */

export const getSubmissionById = async (
  id
) => {
  return submissionApi.get(
    `/submissions/${id}`
  );
};

/* =========================================================
   GET ALL SUBMISSIONS
   GET /api/submissions
========================================================= */

export const getAllSubmissions = async () => {
  return submissionApi.get(
    "/submissions"
  );
};

/* =========================================================
   GET USER SUBMISSIONS
   GET /api/submissions/user/{userId}
========================================================= */

export const getUserSubmissions = async (
  userId
) => {
  return submissionApi.get(
    `/submissions/user/${userId}`
  );
};

/* =========================================================
   GET CURRENT USER SUBMISSIONS
   Useful if backend provides:
   GET /api/submissions/my
========================================================= */

export const getMySubmissions = async () => {
  return submissionApi.get(
    "/submissions/my"
  );
};

/* =========================================================
   GET PROBLEM SUBMISSIONS
   GET /api/submissions/problem/{problemId}
========================================================= */

export const getProblemSubmissions = async (
  problemId
) => {
  return submissionApi.get(
    `/submissions/problem/${problemId}`
  );
};

/* =========================================================
   GET SUBMISSION RESULTS
   GET /api/submission-results/submission/{id}
========================================================= */

export const getSubmissionResults = async (
  submissionId
) => {
  return submissionApi.get(
    `/submission-results/submission/${submissionId}`
  );
};

/* =========================================================
   GET SUBMISSION RESULT BY ID
   Optional helper
========================================================= */

export const getSubmissionResultById = async (
  resultId
) => {
  return submissionApi.get(
    `/submission-results/${resultId}`
  );
};

/* =========================================================
   GET PROBLEM SUBMISSION RESULTS
   Optional helper
========================================================= */

export const getProblemSubmissionResults =
  async (problemId) => {
    return submissionApi.get(
      `/submission-results/problem/${problemId}`
    );
  };

/* =========================================================
   DEFAULT EXPORT
========================================================= */

export default submissionApi;