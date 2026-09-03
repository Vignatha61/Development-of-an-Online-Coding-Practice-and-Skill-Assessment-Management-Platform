import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
} from "react-router-dom";


// =========================================================
// AUTH
// =========================================================

import Login from "./pages/Login";
import Register from "./pages/Register";
import ForgotPassword from "./pages/ForgotPassword";
import VerifyOtp from "./pages/VerifyOtp";


// =========================================================
// USER
// =========================================================

import Home from "./pages/Home";
import Problems from "./pages/Problems";
import ProblemDetails from "./pages/ProblemDetails";
import SubmitSolution from "./pages/SubmitSolution";

import SubmissionDetails from "./pages/SubmissionDetails";
import Submissions from "./pages/Submissions";

import Leaderboard from "./pages/Leaderboard";


// =========================================================
// CONTESTS
// =========================================================

import Contests from "./pages/Contests";
import ContestDetails from "./pages/ContestDetails";
import ContestSubmission from "./pages/ContestSubmission";
import ContestResults from "./pages/ContestResults";


// =========================================================
// SETTINGS
// =========================================================

import Settings from "./pages/Settings";
import ChangePassword from "./pages/ChangePassword";
import Certificate from "./pages/Certificate";


// =========================================================
// ADMIN
// =========================================================

import AdminUsers from "./pages/admin/AdminUsers";
import AdminProblems from "./pages/admin/AdminProblems";
import ProblemForm from "./pages/admin/ProblemForm";
import ContestManagement from "./pages/admin/ContestManagement";


// =========================================================
// PROTECTED ROUTE
// =========================================================

import ProtectedRoute from "./components/ProtectedRoute";


// =========================================================
// APP
// =========================================================

export default function App() {

  return (

    <BrowserRouter>

      <Routes>

        {/* =====================================================
            PUBLIC
        ===================================================== */}

        <Route
          path="/"
          element={
            <Login />
          }
        />


        <Route
          path="/register"
          element={
            <Register />
          }
        />


        <Route
          path="/forgot-password"
          element={
            <ForgotPassword />
          }
        />


        <Route
          path="/verify-otp"
          element={
            <VerifyOtp />
          }
        />


        {/* =====================================================
            USER HOME
        ===================================================== */}

        <Route
          path="/home"
          element={
            <ProtectedRoute>
              <Home />
            </ProtectedRoute>
          }
        />


        {/* =====================================================
            NORMAL PROBLEMS
        ===================================================== */}

        <Route
          path="/problems"
          element={
            <ProtectedRoute>
              <Problems />
            </ProtectedRoute>
          }
        />


        <Route
          path="/problems/:id"
          element={
            <ProtectedRoute>
              <ProblemDetails />
            </ProtectedRoute>
          }
        />


        <Route
          path="/problems/:id/submit"
          element={
            <ProtectedRoute>
              <SubmitSolution />
            </ProtectedRoute>
          }
        />


        {/* =====================================================
            NORMAL SUBMISSIONS
        ===================================================== */}

        <Route
          path="/submissions"
          element={
            <ProtectedRoute>
              <Submissions />
            </ProtectedRoute>
          }
        />


        <Route
          path="/submissions/:id"
          element={
            <ProtectedRoute>
              <SubmissionDetails />
            </ProtectedRoute>
          }
        />


        {/* =====================================================
            LEADERBOARD
        ===================================================== */}

        <Route
          path="/leaderboard"
          element={
            <ProtectedRoute>
              <Leaderboard />
            </ProtectedRoute>
          }
        />


        {/* =====================================================
            CONTEST LIST
        ===================================================== */}

        <Route
          path="/contests"
          element={
            <ProtectedRoute>
              <Contests />
            </ProtectedRoute>
          }
        />


        {/* =====================================================
            CONTEST RESULTS

            IMPORTANT:

            This route MUST point to ContestResults.

            Example:

            /contests/14/results

            The user sees ONLY:

            - Problems solved
            - Problems unsolved
            - Score
            - Maximum score
            - Time taken
            - Contest duration
            - Rank
            - Participation status

            The user DOES NOT see:

            - Contest problems
            - Problem descriptions
            - Monaco editor
            - Submit buttons
            - Run buttons
        ===================================================== */}

        <Route
          path="/contests/:contestId/results"
          element={
            <ProtectedRoute>
              <ContestResults />
            </ProtectedRoute>
          }
        />


        {/* =====================================================
            CONTEST DETAILS

            Example:

            /contests/14

            This is still used for upcoming/live contests.
        ===================================================== */}

        <Route
          path="/contests/:id"
          element={
            <ProtectedRoute>
              <ContestDetails />
            </ProtectedRoute>
          }
        />


        {/* =====================================================
            CONTEST CODING WORKSPACE

            Example:

            /contests/14/submit/45

            14 = contestId
            45 = problemId
        ===================================================== */}

        <Route
          path="/contests/:contestId/submit/:problemId"
          element={
            <ProtectedRoute>
              <ContestSubmission />
            </ProtectedRoute>
          }
        />


        {/* =====================================================
            SETTINGS
        ===================================================== */}

        <Route
          path="/settings"
          element={
            <ProtectedRoute>
              <Settings />
            </ProtectedRoute>
          }
        />


        <Route
          path="/profile"
          element={
            <ProtectedRoute>
              <Settings />
            </ProtectedRoute>
          }
        />


        <Route
          path="/change-password"
          element={
            <ProtectedRoute>
              <ChangePassword />
            </ProtectedRoute>
          }
        />


        <Route
          path="/certificate"
          element={
            <ProtectedRoute>
              <Certificate />
            </ProtectedRoute>
          }
        />


        {/* =====================================================
            ADMIN
        ===================================================== */}

        <Route
          path="/admin/problems"
          element={
            <ProtectedRoute roles={["ADMIN"]}>
              <AdminProblems />
            </ProtectedRoute>
          }
        />


        <Route
          path="/admin/problems/create"
          element={
            <ProtectedRoute roles={["ADMIN"]}>
              <ProblemForm />
            </ProtectedRoute>
          }
        />


        <Route
          path="/admin/problems/:id/edit"
          element={
            <ProtectedRoute roles={["ADMIN"]}>
              <ProblemForm />
            </ProtectedRoute>
          }
        />


        <Route
          path="/admin/users"
          element={
            <ProtectedRoute roles={["ADMIN"]}>
              <AdminUsers />
            </ProtectedRoute>
          }
        />


        <Route
          path="/admin/contest-management"
          element={
            <ProtectedRoute roles={["ADMIN"]}>
              <ContestManagement />
            </ProtectedRoute>
          }
        />


        {/* =====================================================
            FALLBACK
        ===================================================== */}

        <Route
          path="*"
          element={
            <Navigate
              to="/home"
              replace
            />
          }
        />

      </Routes>

    </BrowserRouter>
  );
}