import axios from "axios";


// =========================================================
// API URL
// =========================================================

const API_URL =
    "http://localhost:8080/api/admin/users";


// =========================================================
// AUTH CONFIG
// =========================================================

const authConfig = () => {

    const token =
        localStorage.getItem("token");

    return {
        headers: {
            Authorization:
                `Bearer ${token}`,
            "Content-Type":
                "application/json",
        },
    };
};


// =========================================================
// GET ALL ADMIN USERS
// =========================================================
//
// Backend:
// GET /api/admin/users
//
// Optional parameters:
// keyword
// role
// enabled
//
// Example:
// /api/admin/users?keyword=vignatha&role=USER&enabled=true
// =========================================================

export const getAdminUsers = ({
    keyword = "",
    role = "ALL",
    enabled = null,
} = {}) => {

    const params = {};

    // -------------------------------------------------------
    // SEARCH
    // -------------------------------------------------------

    if (
        keyword !== null &&
        keyword !== undefined &&
        String(keyword).trim() !== ""
    ) {

        params.keyword =
            String(keyword).trim();

    }


    // -------------------------------------------------------
    // ROLE
    // -------------------------------------------------------

    if (
        role &&
        String(role).toUpperCase() !== "ALL"
    ) {

        params.role =
            String(role).toUpperCase();

    }


    // -------------------------------------------------------
    // ENABLED
    // -------------------------------------------------------

    if (
        enabled !== null &&
        enabled !== undefined
    ) {

        params.enabled =
            Boolean(enabled);

    }


    return axios.get(
        API_URL,
        {
            ...authConfig(),
            params,
        }
    );
};


// =========================================================
// GET ONE USER
// =========================================================
//
// GET /api/admin/users/{id}
// =========================================================

export const getAdminUserById = (
    id
) => {

    if (
        id === null ||
        id === undefined
    ) {

        return Promise.reject(
            new Error(
                "User ID is required."
            )
        );

    }


    return axios.get(
        `${API_URL}/${id}`,
        authConfig()
    );
};


// =========================================================
// UPDATE USER ROLE
// =========================================================
//
// PUT /api/admin/users/{id}/role
//
// Body:
// {
//     role: "USER"
// }
//
// or
//
// {
//     role: "ADMIN"
// }
// =========================================================

export const updateUserRole = (
    id,
    role
) => {

    if (
        id === null ||
        id === undefined
    ) {

        return Promise.reject(
            new Error(
                "User ID is required."
            )
        );

    }


    if (
        !role ||
        String(role).trim() === ""
    ) {

        return Promise.reject(
            new Error(
                "Role is required."
            )
        );

    }


    return axios.put(
        `${API_URL}/${id}/role`,
        {
            role:
                String(role)
                    .trim()
                    .toUpperCase(),
        },
        authConfig()
    );
};


// =========================================================
// ACTIVATE USER
// =========================================================
//
// PUT /api/admin/users/{id}/activate
// =========================================================

export const activateUser = (
    id
) => {

    if (
        id === null ||
        id === undefined
    ) {

        return Promise.reject(
            new Error(
                "User ID is required."
            )
        );

    }


    return axios.put(
        `${API_URL}/${id}/activate`,
        {},
        authConfig()
    );
};


// =========================================================
// DEACTIVATE USER
// =========================================================
//
// PUT /api/admin/users/{id}/deactivate
// =========================================================

export const deactivateUser = (
    id
) => {

    if (
        id === null ||
        id === undefined
    ) {

        return Promise.reject(
            new Error(
                "User ID is required."
            )
        );

    }


    return axios.put(
        `${API_URL}/${id}/deactivate`,
        {},
        authConfig()
    );
};


// =========================================================
// DELETE USER
// =========================================================
//
// DELETE /api/admin/users/{id}
// =========================================================

export const deleteUser = (
    id
) => {

    if (
        id === null ||
        id === undefined
    ) {

        return Promise.reject(
            new Error(
                "User ID is required."
            )
        );

    }


    return axios.delete(
        `${API_URL}/${id}`,
        authConfig()
    );
};