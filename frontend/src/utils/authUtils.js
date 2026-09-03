import { jwtDecode } from "jwt-decode";

export function getToken() {
  return localStorage.getItem("token");
}

export function isLoggedIn() {
  const token = getToken();

  if (!token) {
    return false;
  }

  try {
    const payload = jwtDecode(token);

    if (
      payload.exp &&
      payload.exp * 1000 < Date.now()
    ) {
      localStorage.removeItem("token");
      return false;
    }

    return true;
  } catch {
    return false;
  }
}

export function getLoggedInUser() {
  const token = getToken();

  if (!token) {
    return null;
  }

  try {
    const payload = jwtDecode(token);

    return {
      id:
        payload.id ??
        payload.userId ??
        null,

      email:
        payload.email ??
        payload.sub ??
        null,

      username:
        payload.username ??
        payload.email ??
        payload.sub ??
        null,

      role:
        payload.role ??
        null,

      roles:
        payload.roles ??
        null,
    };
  } catch {
    return null;
  }
}

/**
 * Returns the user's roles in normalized format.
 *
 * Supported JWT formats:
 *
 * role: "ADMIN"
 * role: "ROLE_ADMIN"
 *
 * roles: ["ADMIN"]
 * roles: ["ROLE_ADMIN", "USER"]
 */
export function getUserRoles() {
  const token = getToken();

  if (!token) {
    return [];
  }

  try {
    const payload = jwtDecode(token);

    let roles = [];

    if (Array.isArray(payload.roles)) {
      roles = payload.roles;
    } else if (payload.role) {
      roles = Array.isArray(payload.role)
        ? payload.role
        : [payload.role];
    }

    return roles
      .filter(Boolean)
      .map((role) =>
        String(role)
          .replace(/^ROLE_/i, "")
          .trim()
          .toUpperCase()
      );
  } catch {
    return [];
  }
}

export function hasRole(requiredRole) {
  if (!requiredRole) {
    return false;
  }

  const roles = getUserRoles();

  const normalizedRole = String(
    requiredRole
  )
    .replace(/^ROLE_/i, "")
    .trim()
    .toUpperCase();

  return roles.includes(normalizedRole);
}

export function isAdmin() {
  return hasRole("ADMIN");
}