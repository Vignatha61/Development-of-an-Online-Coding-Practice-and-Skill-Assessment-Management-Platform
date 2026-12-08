
import axios from "axios";

const API_URL = "https://coding-platform-backend-bjle.onrender.com/api/problems";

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

// GET ALL PROBLEMS

export const getAllProblems = () =>
  axios.get(API_URL, authConfig());

// ALIAS

export const getProblems = () =>
  getAllProblems();

// GET SINGLE PROBLEM

export const getProblemById = (id) =>
  axios.get(`${API_URL}/${id}`, authConfig());

// BROWSE PROBLEMS

export const browseProblems = ({
  status = null,
  difficulty = null,
  topic = null,
  keyword = null,
  page = 0,
  size = 10,
  sortBy = "newest",
  sortDirection = "desc",
} = {}) => {
  const params = {
    page,
    size,
    sortBy,
    sortDirection,
  };

  if (status && status !== "ALL") {
    params.status = status;
  }

  if (difficulty && difficulty !== "ALL") {
    params.difficulty = difficulty;
  }

  if (topic && topic !== "ALL") {
    params.topic = topic;
  }

  if (keyword && keyword.trim()) {
    params.keyword = keyword.trim();
  }

  return axios.get(`${API_URL}/browse`, {
    ...authConfig(),
    params,
  });
};

// SEARCH

export const searchProblems = (keyword) =>
  axios.get(`${API_URL}/search`, {
    ...authConfig(),
    params: { keyword },
  });

// FILTER BY DIFFICULTY

export const filterProblemsByDifficulty = (difficulty) =>
  axios.get(
    `${API_URL}/difficulty/${difficulty}`,
    authConfig()
  );

// FILTER BY TOPIC

export const filterProblemsByTopic = (topic) =>
  axios.get(
    `${API_URL}/topic/${encodeURIComponent(topic)}`,
    authConfig()
  );

// ADMIN OPERATIONS

export const createProblem = (problem) =>
  axios.post(API_URL, problem, authConfig());

export const updateProblem = (id, problem) =>
  axios.put(`${API_URL}/${id}`, problem, authConfig());

export const deleteProblem = (id) =>
  axios.delete(`${API_URL}/${id}`, authConfig());
