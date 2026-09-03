import { useEffect, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";

import { logout } from "../services/authService";
import { getCurrentUser } from "../services/userService";
import BrandLogo from "./BrandLogo";

const navItems = [
  ["home", "⌂", "Home", "/home"],
  ["problems", "▤", "Problems", "/problems"],
  ["submissions", "◷", "My Submissions", "/submissions"],
  ["leaderboard", "♛", "Leaderboard", "/leaderboard"],
  ["contests", "◈", "Contests", "/contests"],
];

function normalizeRole(role) {
  if (!role) return "";

  return String(role)
    .replace(/^ROLE_/i, "")
    .trim()
    .toUpperCase();
}

function isAdminUser(user) {
  if (!user) return false;

  // role: "ADMIN"
  // role: "ROLE_ADMIN"
  if (normalizeRole(user.role) === "ADMIN") {
    return true;
  }

  // roles: ["ADMIN"]
  // roles: ["ROLE_ADMIN"]
  if (Array.isArray(user.roles)) {
    return user.roles.some(
      (role) => normalizeRole(role) === "ADMIN"
    );
  }

  return false;
}

export default function Sidebar() {
  const navigate = useNavigate();

  const [user, setUser] = useState(null);

  useEffect(() => {
    let active = true;

    getCurrentUser()
      .then((response) => {
        if (active) {
          setUser(response.data);
        }
      })
      .catch(() => {
        if (active) {
          setUser(null);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  const displayName =
    user?.fullName ||
    user?.username ||
    user?.name ||
    "Coder";

  const initials =
    displayName
      .trim()
      .charAt(0)
      .toUpperCase() || "C";

  const admin = isAdminUser(user);

  const handleLogout = () => {
    logout();
    navigate("/", { replace: true });
  };

  return (
    <aside className="sidebar">
      {/* BRAND */}
      <Link to="/home" className="brand-block">
        <BrandLogo />

        <span className="brand-tag">
          Professional coding practice
        </span>
      </Link>

      {/* WORKSPACE */}
      <div className="sidebar-label">
        WORKSPACE
      </div>

      <nav className="sidebar-nav">
        {navItems.map(
          ([key, icon, label, path]) => (
            <NavLink
              key={key}
              to={path}
              className={({ isActive }) =>
                `side-link ${
                  isActive ? "active" : ""
                }`
              }
            >
              <span>{icon}</span>
              {label}
            </NavLink>
          )
        )}

        {/* ADMIN ONLY */}
        {admin && (
          <NavLink
            to="/admin/problems"
            className={({ isActive }) =>
              `side-link ${
                isActive ? "active" : ""
              }`
            }
          >
            <span>⚙</span>
            Admin Problems
          </NavLink>
        )}
      </nav>

      {/* ACCOUNT */}
      <div className="sidebar-label">
        ACCOUNT
      </div>

      <nav className="sidebar-nav">
        <NavLink
          to="/profile"
          className={({ isActive }) =>
            `side-link ${
              isActive ? "active" : ""
            }`
          }
        >
          <span>◉</span>
          My Profile
        </NavLink>

        <NavLink
          to="/certificate"
          className={({ isActive }) =>
            `side-link ${
              isActive ? "active" : ""
            }`
          }
        >
          <span>◇</span>
          Certificate
        </NavLink>
      </nav>

      {/* USER */}
      <div className="sidebar-bottom">
        <div className="sidebar-user">
          <span className="avatar">
            {initials}
          </span>

          <span className="user-copy">
            <strong>{displayName}</strong>

            <small>
              {user?.email || "Signed in"}
            </small>
          </span>
        </div>

        <button
          className="logout-button"
          onClick={handleLogout}
          type="button"
        >
          ↪ Sign out
        </button>
      </div>
    </aside>
  );
}