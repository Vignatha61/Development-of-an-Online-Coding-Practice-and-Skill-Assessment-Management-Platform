
import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import Navbar from "../../components/Navbar";

import {
  getAllProblems,
  deleteProblem,
} from "../../services/problemService";


import {
  difficultyClass,
  getTopics,
  getApproaches,
} from "../../utils/uiUtils";


function getProblemStatus(problem) {
  if (
    problem?.active === false ||
    problem?.enabled === false
  ) {
    return "INACTIVE";
  }

  return "ACTIVE";
}


export default function AdminProblems() {
  const navigate = useNavigate();

  const [problems, setProblems] = useState([]);
  const [search, setSearch] = useState("");
  const [difficulty, setDifficulty] = useState("ALL");
  const [status, setStatus] = useState("ALL");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [deletingId, setDeletingId] = useState(null);


  /* =========================================================
     LOAD PROBLEMS
     ========================================================= */

  const loadProblems = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await getAllProblems();

      const data = Array.isArray(response?.data)
        ? response.data
        : [];

      setProblems(data);
    } catch (err) {
      console.error(
        "Unable to load admin problems:",
        err
      );

      if (err?.response?.status === 401) {
        setError(
          "Your session has expired. Please sign in again."
        );
      } else if (err?.response?.status === 403) {
        setError(
          "You do not have permission to manage problems."
        );
      } else {
        setError(
          "Unable to load problems. Please try again."
        );
      }
    } finally {
      setLoading(false);
    }
  };


  /* =========================================================
     INITIAL LOAD
     ========================================================= */

  useEffect(() => {
    loadProblems();
  }, []);


  /* =========================================================
     FILTER PROBLEMS
     ========================================================= */

  const filteredProblems = useMemo(() => {
    const query = search.trim().toLowerCase();

    return problems.filter((problem) => {
      const title = String(
        problem?.title || ""
      ).toLowerCase();

      const description = String(
        problem?.description || ""
      ).toLowerCase();

      const problemDifficulty = String(
        problem?.difficulty || ""
      ).toUpperCase();

      const problemStatus =
        getProblemStatus(problem);

      const matchesSearch =
        !query ||
        title.includes(query) ||
        description.includes(query);

      const matchesDifficulty =
        difficulty === "ALL" ||
        problemDifficulty === difficulty;

      const matchesStatus =
        status === "ALL" ||
        problemStatus === status;

      return (
        matchesSearch &&
        matchesDifficulty &&
        matchesStatus
      );
    });
  }, [
    problems,
    search,
    difficulty,
    status,
  ]);


  /* =========================================================
     DELETE PROBLEM
     ========================================================= */

  const handleDelete = async (problem) => {
    const id = problem?.id;

    if (!id) {
      return;
    }

    const confirmed = window.confirm(
      `Delete "${problem.title}"?\n\nThis action cannot be undone.`
    );

    if (!confirmed) {
      return;
    }

    try {
      setDeletingId(id);
      setError("");

      await deleteProblem(id);

      setProblems((current) =>
        current.filter(
          (item) => item.id !== id
        )
      );
    } catch (err) {
      console.error(
        "Unable to delete problem:",
        err
      );

      if (err?.response?.status === 401) {
        setError(
          "Your session has expired. Please sign in again."
        );
      } else if (err?.response?.status === 403) {
        setError(
          "You do not have permission to delete problems."
        );
      } else if (err?.response?.status === 404) {
        setError(
          "Problem was not found."
        );
      } else {
        setError(
          "Unable to delete the problem. Please try again."
        );
      }
    } finally {
      setDeletingId(null);
    }
  };


  /* =========================================================
     CLEAR FILTERS
     ========================================================= */

  const clearFilters = () => {
    setSearch("");
    setDifficulty("ALL");
    setStatus("ALL");
  };


  /* =========================================================
     STATISTICS
     ========================================================= */

  const activeCount = problems.filter(
    (problem) =>
      getProblemStatus(problem) === "ACTIVE"
  ).length;

  const inactiveCount = problems.filter(
    (problem) =>
      getProblemStatus(problem) === "INACTIVE"
  ).length;


  /* =========================================================
     RENDER
     ========================================================= */

  return (
    <div className="app-shell">

      <Navbar />

      <main className="main-content">
        <div className="content-container">

          {/* =================================================
              PAGE HEADER
              ================================================= */}

          <div className="page-heading">
            <div>
              <span className="eyebrow">
                ADMINISTRATION
              </span>

              <h1>
                Problem management
              </h1>

              <p>
                Create, edit and manage coding
                problems, starter code and test cases.
              </p>
            </div>

            <button
              type="button"
              className="primary-button"
              onClick={() =>
                navigate(
                  "/admin/problems/create"
                )
              }
            >
              + Create Problem
            </button>
          </div>


          {/* =================================================
              ERROR
              ================================================= */}

          {error && (
            <div className="alert error">
              <strong>
                Something went wrong
              </strong>

              <span>
                {error}
              </span>

              <button
                type="button"
                className="text-button"
                onClick={loadProblems}
              >
                Retry
              </button>
            </div>
          )}


          {/* =================================================
              STATISTICS
              ================================================= */}

          {!loading && (
            <div className="stats-grid">

              <div className="stat-card">
                <span>
                  Total Problems
                </span>

                <strong>
                  {problems.length}
                </strong>
              </div>

              <div className="stat-card">
                <span>
                  Active
                </span>

                <strong>
                  {activeCount}
                </strong>
              </div>

              <div className="stat-card">
                <span>
                  Inactive
                </span>

                <strong>
                  {inactiveCount}
                </strong>
              </div>

            </div>
          )}


          {/* =================================================
              FILTERS
              ================================================= */}

          <div className="filter-panel">

            <div className="search-field">

              <span>
                ⌕
              </span>

              <input
                type="text"
                value={search}
                onChange={(event) =>
                  setSearch(
                    event.target.value
                  )
                }
                placeholder="Search problems..."
              />

            </div>


            <select
              value={difficulty}
              onChange={(event) =>
                setDifficulty(
                  event.target.value
                )
              }
            >
              <option value="ALL">
                All difficulty
              </option>

              <option value="EASY">
                Easy
              </option>

              <option value="MEDIUM">
                Medium
              </option>

              <option value="HARD">
                Hard
              </option>
            </select>


            <select
              value={status}
              onChange={(event) =>
                setStatus(
                  event.target.value
                )
              }
            >
              <option value="ALL">
                All status
              </option>

              <option value="ACTIVE">
                Active
              </option>

              <option value="INACTIVE">
                Inactive
              </option>
            </select>


            {(search ||
              difficulty !== "ALL" ||
              status !== "ALL") && (
              <button
                type="button"
                className="secondary-button"
                onClick={clearFilters}
              >
                Clear
              </button>
            )}

          </div>


          {/* =================================================
              CONTENT
              ================================================= */}

          {loading ? (

            <div className="loading-box large">
              Loading problems...
            </div>

          ) : filteredProblems.length === 0 ? (

            <div className="empty-state">

              <div>
                ⌕
              </div>

              <h2>
                {problems.length === 0
                  ? "No problems yet"
                  : "No matching problems"}
              </h2>

              <p>
                {problems.length === 0
                  ? "Create your first coding problem to get started."
                  : "Try changing your search or filters."}
              </p>

              {problems.length === 0 && (
                <button
                  type="button"
                  className="primary-button"
                  onClick={() =>
                    navigate(
                      "/admin/problems/create"
                    )
                  }
                >
                  + Create Problem
                </button>
              )}

            </div>

          ) : (

            <div className="problems-table admin-problems-table">

              {/* TABLE HEADER */}

              <div className="problem-grid-header admin-problem-header">

                <span>
                  ID
                </span>

                <span>
                  Problem
                </span>

                <span>
                  Difficulty
                </span>

                <span>
                  Topics
                </span>

                <span>
                  Status
                </span>

                <span>
                  Actions
                </span>

              </div>


              {/* TABLE ROWS */}

              {filteredProblems.map(
                (problem) => {

                  const problemStatus =
                    getProblemStatus(
                      problem
                    );

                  const topics =
                    getTopics(problem);

                  const approaches =
                    getApproaches(problem);

                  return (
                    <div
                      className="problem-grid-row admin-problem-row"
                      key={problem.id}
                    >

                      {/* ID */}

                      <span className="problem-id">
                        #{problem.id}
                      </span>


                      {/* PROBLEM */}

                      <span>

                        <strong>
                          {problem.title ||
                            "Untitled problem"}
                        </strong>

        

                      </span>


                      {/* DIFFICULTY */}

                      <span
                        className={difficultyClass(
                          problem.difficulty
                        )}
                      >
                        {problem.difficulty ||
                          "—"}
                      </span>


                      {/* TOPICS */}

                      <span className="tag-text">

                        {topics.length > 0
                          ? topics
                              .slice(0, 2)
                              .join(" · ")
                          : approaches.length > 0
                          ? approaches
                              .slice(0, 2)
                              .join(" · ")
                          : "Not tagged"}

                      </span>


                      {/* STATUS */}

                      <span>

                        <span
                          className={
                            problemStatus ===
                            "ACTIVE"
                              ? "status accepted"
                              : "status pending"
                          }
                        >
                          {problemStatus}
                        </span>

                      </span>


                      {/* ACTIONS */}

                      <span className="admin-actions">

                        <Link
                          to={`/admin/problems/${problem.id}/edit`}
                          className="secondary-button"
                        >
                          Edit
                        </Link>

                        <Link
                          to={`/problems/${problem.id}`}
                          className="text-button"
                        >
                          View
                        </Link>

                        <button
                          type="button"
                          className="danger-button"
                          disabled={
                            deletingId ===
                            problem.id
                          }
                          onClick={() =>
                            handleDelete(
                              problem
                            )
                          }
                        >
                          {deletingId ===
                          problem.id
                            ? "Deleting..."
                            : "Delete"}
                        </button>

                      </span>

                    </div>
                  );
                }
              )}

            </div>

          )}


          {/* =================================================
              RESULT COUNT
              ================================================= */}

          {!loading &&
            problems.length > 0 && (
              <div className="library-counter admin-result-count">

                <strong>
                  {filteredProblems.length}
                </strong>

                <span>
                  {" "}
                  of {problems.length} problems
                </span>

              </div>
            )}

        </div>
      </main>

    </div>
  );
}

