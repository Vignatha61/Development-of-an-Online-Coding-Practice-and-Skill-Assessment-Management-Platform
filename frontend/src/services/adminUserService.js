
import axios from "axios";

// API URL
const API_URL =
  "https://coding-platform-backend-bjle.onrender.com/api/admin/users";

// AUTH CONFIG
const authConfig = () => {
  const token = localStorage.getItem("token");

  return {
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
  };
};

// GET ALL ADMIN USERS
export const getAdminUsers = ({
  keyword = "",
  role = "ALL",
  enabled = null,
} = {}) => {
  const params = {};

  if (
    keyword !== null &&
    keyword !== undefined &&
    String(keyword).trim() !== ""
  ) {
    params.keyword = String(keyword).trim();
  }

  if (role && String(role).toUpperCase() !== "ALL") {
    params.role = String(role).toUpperCase();
  }

  if (enabled !== null && enabled !== undefined) {
    params.enabled = Boolean(enabled);
  }

  return axios.get(API_URL, {
    ...authConfig(),
    params,
  });
};

// GET ONE USER
export const getAdminUserById = (id) => {
  if (id === null || id === undefined) {
    return Promise.reject(new Error("User ID is required."));
  }

  return axios.get(`${API_URL}/${id}`, authConfig());
};

// UPDATE USER ROLE
export const updateUserRole = (id, role) => {
  if (id === null || id === undefined) {
    return Promise.reject(new Error("User ID is required."));
  }

  if (!role || String(role).trim() === "") {
    return Promise.reject(new Error("Role is required."));
  }

  return axios.put(
    `${API_URL}/${id}/role`,
    {
      role: String(role).trim().toUpperCase(),
    },
    authConfig()
  );
};

// ACTIVATE USER
export const activateUser = (id) => {
  if (id === null || id === undefined) {
    return Promise.reject(new Error("User ID is required."));
  }

  return axios.put(`${API_URL}/${id}/activate`, {}, authConfig());
};

// DEACTIVATE USER
export const deactivateUser = (id) => {
  if (id === null || id === undefined) {
    return Promise.reject(new Error("User ID is required."));
  }

  return axios.put(`${API_URL}/${id}/deactivate`, {}, authConfig());
};

// DELETE USER
export const deleteUser = (id) => {
  if (id === null || id === undefined) {
    return Promise.reject(new Error("User ID is required."));
  }

  return axios.delete(`${API_URL}/${id}`, authConfig());
};
