import { Navigate, useLocation } from "react-router-dom";
import {
  isLoggedIn,
  hasRole
} from "../utils/authUtils";

export default function ProtectedRoute({
  children,
  roles = []
}) {
  const location = useLocation();

  // User is not authenticated
  if (!isLoggedIn()) {
    return (
      <Navigate
        to="/"
        replace
        state={{ from: location.pathname }}
      />
    );
  }

  // Normal authenticated route
  if (!roles || roles.length === 0) {
    return children;
  }

  // Role-protected route
  const allowed = roles.some((role) => hasRole(role));

  if (!allowed) {
    return (
      <Navigate
        to="/home"
        replace
        state={{
          unauthorized: true
        }}
      />
    );
  }

  return children;
}