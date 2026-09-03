import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import Navbar from "../components/Navbar";

import {
  getSubmissionById,
  getSubmissionResults,
} from "../services/submissionService";

import { statusMeta } from "../utils/uiUtils";

import "./SubmissionDetails.css";

export default function SubmissionDetails() {
  const { id } = useParams();

  const [submission, setSubmission] = useState(null);
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    const loadSubmission = async () => {
      try {
        setLoading(true);
        setError("");

        const submissionResponse =
          await getSubmissionById(id);

        const resultsResponse =
          await getSubmissionResults(id);

        if (!active) return;

        setSubmission(
          submissionResponse?.data || null
        );

        setResults(
          Array.isArray(resultsResponse?.data)
            ? resultsResponse.data
            : []
        );
      } catch (err) {
        console.error(
          "Unable to load submission:",
          err
        );

        if (active) {
          setError(
            err?.response?.data?.message ||
              "Unable to load submission."
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    loadSubmission();

    return () => {
      active = false;
    };
  }, [id]);

  if (loading) {
    return (
      <div className="app-shell">
        <Navbar />

        <main className="main-content">
          <div className="content-container">
            <div className="loading-box large">
              Loading submission...
            </div>
          </div>
        </main>
      </div>
    );
  }

  if (error || !submission) {
    return (
      <div className="app-shell">
        <Navbar />

        <main className="main-content">
          <div className="content-container">
            <div className="empty-state">
              <h2>
                {error || "Submission not found"}
              </h2>

              <Link
                to="/submissions"
                className="primary-button"
              >
                ← Back to Submissions
              </Link>
            </div>
          </div>
        </main>
      </div>
    );
  }

  const [statusClass, statusIcon, statusLabel] =
    statusMeta(submission.status);

  return (
    <div className="app-shell">
      <Navbar />

      <main className="main-content">
        <div className="content-container">

          {/* =====================================================
              NAVIGATION
          ===================================================== */}

          <div className="workspace-navigation">
            <Link
              to="/submissions"
              className="secondary-button"
            >
              ← Back to Submissions
            </Link>

            <Link
              to="/problems"
              className="secondary-button"
            >
              ← Problems
            </Link>

            <Link
              to={`/problems/${submission.problemId}/submit`}
              className="ghost-link"
            >
              Open Problem →
            </Link>
          </div>

          {/* =====================================================
              HEADER
          ===================================================== */}

          <div className="page-heading">
            <div>
              <span className="eyebrow">
                SUBMISSION #{submission.id}
              </span>

              <h1>
                {submission.problemTitle ||
                  `Problem #${submission.problemId}`}
              </h1>

              <p>
                {submission.language || "Unknown language"}
                {" · "}
                {submission.submittedAt
                  ? new Date(
                      submission.submittedAt
                    ).toLocaleString()
                  : "—"}
              </p>
            </div>

            <span className={statusClass}>
              {statusIcon} {statusLabel}
            </span>
          </div>

          {/* =====================================================
              SUMMARY
          ===================================================== */}

          <div className="submission-summary">
            <div>
              <span>Status</span>
              <strong>{statusLabel}</strong>
            </div>

            <div>
              <span>Runtime</span>
              <strong>
                {submission.executionTime ?? 0} ms
              </strong>
            </div>

            <div>
              <span>Memory</span>
              <strong>
                {submission.memoryUsed ?? 0} KB
              </strong>
            </div>

            <div>
              <span>Passed</span>
              <strong>
                {submission.passedTestCases ?? 0}
                {" / "}
                {submission.totalTestCases ?? 0}
              </strong>
            </div>
          </div>

          {/* =====================================================
              SUBMITTED CODE
          ===================================================== */}

          <section className="panel-card submission-code-panel">
            <div className="section-heading">
              <div>
                <span className="eyebrow">
                  SOURCE CODE
                </span>

                <h2>Submitted Code</h2>
              </div>

              <span className="count-chip">
                {submission.language || "Code"}
              </span>
            </div>

            <div className="submitted-code-wrapper">
              <pre className="submitted-code">
                <code>
                  {submission.sourceCode ||
                    "Source code is not available."}
                </code>
              </pre>
            </div>
          </section>

          {/* =====================================================
              TEST RESULTS
          ===================================================== */}

          <section className="panel-card">
            <div className="section-heading">
              <div>
                <span className="eyebrow">
                  EVALUATION
                </span>

                <h2>Test Results</h2>
              </div>

              <span className="count-chip">
                {results.length} test
                {results.length === 1 ? "" : "s"}
              </span>
            </div>

            {results.length === 0 ? (
              <div className="empty-box">
                No detailed test results are available
                for this submission.
              </div>
            ) : (
              <div className="submission-test-list">
                {results.map((test, index) => {
                  const passed =
                    test.passed === true ||
                    String(test.status).toUpperCase() ===
                      "ACCEPTED";

                  return (
                    <div
                      key={
                        test.id ||
                        `${submission.id}-${index}`
                      }
                      className={`submission-test-item ${
                        passed
                          ? "test-passed"
                          : "test-failed"
                      }`}
                    >
                      {/* TEST HEADER */}

                      <div className="submission-test-header">
                        <div>
                          <strong>
                            Test Case{" "}
                            {test.orderIndex ??
                              index + 1}
                          </strong>

                          {test.hidden && (
                            <span className="hidden-badge">
                              Hidden
                            </span>
                          )}
                        </div>

                        <span
                          className={
                            passed
                              ? "test-status-passed"
                              : "test-status-failed"
                          }
                        >
                          {passed
                            ? "✓ Passed"
                            : `✕ ${
                                test.status ||
                                "Failed"
                              }`}
                        </span>
                      </div>

                      {/* METRICS */}

                      <div className="submission-test-metrics">
                        <span>
                          Time:{" "}
                          {test.executionTime ?? 0} ms
                        </span>

                        <span>
                          Memory:{" "}
                          {test.memoryUsed ?? 0} KB
                        </span>
                      </div>

                      {/* ERROR */}

                      {!passed &&
                        test.errorMessage && (
                          <div className="diagnostic-block">
                            <strong>
                              Compiler / Runtime Error
                            </strong>

                            <pre>
                              {test.errorMessage}
                            </pre>
                          </div>
                        )}

                      {/* OUTPUT COMPARISON */}

                      {!passed && (
                        <div className="output-comparison">
                          <div className="output-box">
                            <strong>
                              Expected Output
                            </strong>

                            <pre>
                              {test.expectedOutput ||
                                "—"}
                            </pre>
                          </div>

                          <div className="output-box">
                            <strong>
                              Your Output
                            </strong>

                            <pre>
                              {test.actualOutput ||
                                "—"}
                            </pre>
                          </div>
                        </div>
                      )}

                      {/* EXPLANATION */}

                      {test.explanation && (
                        <div className="test-explanation">
                          <strong>
                            Explanation
                          </strong>

                          <p>
                            {test.explanation}
                          </p>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>

        </div>
      </main>
    </div>
  );
}