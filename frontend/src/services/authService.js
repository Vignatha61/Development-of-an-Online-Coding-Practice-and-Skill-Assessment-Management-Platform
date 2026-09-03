
import axios from "axios";

const API_URL = "http://localhost:8080/api/auth";

const authConfig = () => ({
  headers: {
    Authorization: `Bearer ${localStorage.getItem("token")}`,
  },
});

// =========================================================
// AUTHENTICATION
// =========================================================

export const login = (data) =>
  axios.post(`${API_URL}/login`, data);

export const register = (data) =>
  axios.post(`${API_URL}/register`, data);

export const verifyOtp = (data) =>
  axios.post(`${API_URL}/verify-otp`, data);

// =========================================================
// PASSWORD RECOVERY
// =========================================================

export const forgotPassword = (data) =>
  axios.post(`${API_URL}/forgot-password`, data);

export const verifyResetOtp = (data) =>
  axios.post(`${API_URL}/verify-reset-otp`, data);

export const resetPassword = (data) =>
  axios.post(`${API_URL}/reset-password`, data);

// =========================================================
// AUTHENTICATED PASSWORD CHANGE
// =========================================================

export const changePassword = (data) =>
  axios.post(
    `${API_URL}/change-password`,
    data,
    authConfig()
  );

// =========================================================
// TOKEN
// =========================================================

export const getToken = () =>
  localStorage.getItem("token");

// =========================================================
// LOGOUT
// =========================================================

export const logout = () => {
  localStorage.removeItem("token");
};

