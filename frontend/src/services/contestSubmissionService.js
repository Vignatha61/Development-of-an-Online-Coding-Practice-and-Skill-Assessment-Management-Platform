import axios from "axios";

/* =========================================================
   CONTEST SUBMISSION API
========================================================= */

const contestSubmissionApi = axios.create({
  baseURL: "http://localhost:8080/api",
  headers: {
    "Content-Type": "application/json",
  },
});

/* =========================================================
   AUTH INTERCEPTOR
========================================================= */

contestSubmissionApi.interceptors.request.use(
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
  (error) => {
    return Promise.reject(error);
  }
);

/* =========================================================
   LANGUAGE NORMALIZATION
========================================================= */

export const normalizeContestLanguage = (
  language
) => {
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
   GET CONTEST
   GET /api/contests/{contestId}
========================================================= */

export const getContestForSubmission = async (
  contestId
) => {
  return contestSubmissionApi.get(
    `/contests/${contestId}`
  );
};

/* =========================================================
   GET FULL PROBLEM
   GET /api/problems/{problemId}

   This is important because the contest problem object
   may contain only summary information.
========================================================= */

export const getContestProblemById = async (
  problemId
) => {
  return contestSubmissionApi.get(
    `/problems/${problemId}`
  );
};

/* =========================================================
   CREATE CONTEST SUBMISSION
   POST /api/submissions
========================================================= */

export const createContestSubmission = async ({
  contestId,
  problemId,
  sourceCode,
  language,
}) => {
  return contestSubmissionApi.post(
    "/submissions",
    {
      contestId: Number(contestId),
      problemId: Number(problemId),
      sourceCode,
      language:
        normalizeContestLanguage(
          language
        ),
    }
  );
};

/* =========================================================
   RUN SAMPLE TESTS
   POST /api/submissions/run-samples
========================================================= */

export const runContestSampleTests = async ({
  contestId,
  problemId,
  sourceCode,
  language,
}) => {
  return contestSubmissionApi.post(
    "/submissions/run-samples",
    {
      contestId:
        contestId !== undefined &&
        contestId !== null
          ? Number(contestId)
          : undefined,

      problemId: Number(problemId),

      sourceCode,

      language:
        normalizeContestLanguage(
          language
        ),
    }
  );
};

/* =========================================================
   GET SUBMISSION
   GET /api/submissions/{id}
========================================================= */

export const getContestSubmissionById =
  async (submissionId) => {
    return contestSubmissionApi.get(
      `/submissions/${submissionId}`
    );
  };

/* =========================================================
   GET CURRENT USER CONTEST SUBMISSIONS
   GET /api/submissions/user/{userId}

   Optional helper.
========================================================= */

export const getContestUserSubmissions =
  async (userId) => {
    return contestSubmissionApi.get(
      `/submissions/user/${userId}`
    );
  };

/* =========================================================
   ERROR MESSAGE
========================================================= */

export const getContestSubmissionErrorMessage =
  (
    error,
    fallback = "Something went wrong."
  ) => {

    if (
      error?.response?.data?.message
    ) {
      return String(
        error.response.data.message
      );
    }

    if (
      error?.response?.data?.error
    ) {
      return String(
        error.response.data.error
      );
    }

    if (
      error?.message
    ) {
      return String(
        error.message
      );
    }

    return fallback;
  };

/* =========================================================
   DEFAULT EXPORT
========================================================= */

export default contestSubmissionApi;