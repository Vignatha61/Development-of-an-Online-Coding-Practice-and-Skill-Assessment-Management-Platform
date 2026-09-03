import React, {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  getSubmissionById,
  getSubmissionResults,
} from "../services/submissionService";

import { statusMeta } from "../utils/uiUtils";

import "./SubmissionResultPanel.css";

/*
|--------------------------------------------------------------------------
| TERMINAL SUBMISSION STATUSES
|--------------------------------------------------------------------------
*/

const TERMINAL_STATUSES = [
  "ACCEPTED",
  "WRONG_ANSWER",
  "TIME_LIMIT_EXCEEDED",
  "MEMORY_LIMIT_EXCEEDED",
  "RUNTIME_ERROR",
  "COMPILATION_ERROR",
];

/*
|--------------------------------------------------------------------------
| POLLING
|--------------------------------------------------------------------------
*/

const POLL_INTERVAL = 1500;
const MAX_POLL_ATTEMPTS = 40;

/*
|--------------------------------------------------------------------------
| STATUS HELPERS
|--------------------------------------------------------------------------
*/

const normalizeStatus = (status) =>
  String(status || "")
    .trim()
    .toUpperCase();

const isTerminalStatus = (status) =>
  TERMINAL_STATUSES.includes(normalizeStatus(status));

/*
|--------------------------------------------------------------------------
| MAIN COMPONENT
|--------------------------------------------------------------------------
*/

export default function SubmissionResultPanel({
  submissionId,
  onComplete,
}) {
  const [results, setResults] = useState([]);
  const [submission, setSubmission] = useState(null);

  const [loading, setLoading] = useState(true);
  const [polling, setPolling] = useState(false);
  const [error, setError] = useState("");
  const [pollCount, setPollCount] = useState(0);

  /*
  |--------------------------------------------------------------------------
  | LOAD SUBMISSION + TEST RESULTS
  |--------------------------------------------------------------------------
  */

  const loadData = useCallback(async () => {
    if (!submissionId) {
      return {
        submission: null,
        results: [],
      };
    }

    try {
      const [submissionResponse, resultsResponse] =
        await Promise.all([
          getSubmissionById(submissionId),
          getSubmissionResults(submissionId),
        ]);

      const submissionData =
        submissionResponse?.data || null;

      const resultsData =
        Array.isArray(resultsResponse?.data)
          ? resultsResponse.data
          : [];

      setSubmission(submissionData);
      setResults(resultsData);
      setError("");

      return {
        submission: submissionData,
        results: resultsData,
      };
    } catch (err) {
      console.error(
        "Unable to load submission evaluation:",
        err
      );

      const message =
        err?.response?.data?.message ||
        "Unable to load submission evaluation.";

      setError(message);

      return {
        submission: null,
        results: [],
      };
    }
  }, [submissionId]);

  /*
  |--------------------------------------------------------------------------
  | INITIAL LOAD
  |--------------------------------------------------------------------------
  */

  useEffect(() => {
    let mounted = true;

    const initialLoad = async () => {
      if (!submissionId) {
        if (mounted) {
          setResults([]);
          setSubmission(null);
          setLoading(false);
        }

        return;
      }

      setLoading(true);
      setError("");
      setPollCount(0);
      setPolling(false);

      await loadData();

      if (mounted) {
        setLoading(false);
      }
    };

    initialLoad();

    return () => {
      mounted = false;
    };
  }, [submissionId, loadData]);

  /*
  |--------------------------------------------------------------------------
  | SORT RESULTS
  |--------------------------------------------------------------------------
  */

  const normalizedResults = useMemo(() => {
    return [...results].sort((a, b) => {
      const aOrder =
        Number(
          a?.orderIndex ??
            a?.testCase?.orderIndex ??
            0
        );

      const bOrder =
        Number(
          b?.orderIndex ??
            b?.testCase?.orderIndex ??
            0
        );

      return aOrder - bOrder;
    });
  }, [results]);

  /*
  |--------------------------------------------------------------------------
  | OVERALL SUBMISSION STATUS
  |--------------------------------------------------------------------------
  */

  const submissionStatus = normalizeStatus(
    submission?.status
  );

  /*
  |--------------------------------------------------------------------------
  | EVALUATION COMPLETE
  |--------------------------------------------------------------------------
  |
  | IMPORTANT:
  | We use the submission's actual lifecycle status.
  |
  | This prevents polling from stopping after only the first
  | test-case result has been created.
  |
  */

  const evaluationComplete =
    isTerminalStatus(submissionStatus);

  /*
  |--------------------------------------------------------------------------
  | FINAL STATUS
  |--------------------------------------------------------------------------
  */

  const finalStatus = useMemo(() => {
    if (submissionStatus) {
      if (isTerminalStatus(submissionStatus)) {
        return submissionStatus;
      }

      return null;
    }

    if (!normalizedResults.length) {
      return null;
    }

    const statuses = normalizedResults.map(
      (item) => normalizeStatus(item?.status)
    );

    const priority = [
      "COMPILATION_ERROR",
      "MEMORY_LIMIT_EXCEEDED",
      "TIME_LIMIT_EXCEEDED",
      "RUNTIME_ERROR",
      "WRONG_ANSWER",
      "ACCEPTED",
    ];

    for (const status of priority) {
      if (statuses.includes(status)) {
        return status;
      }
    }

    return null;
  }, [
    submissionStatus,
    normalizedResults,
  ]);

  /*
  |--------------------------------------------------------------------------
  | POLLING
  |--------------------------------------------------------------------------
  */

  useEffect(() => {
    if (!submissionId) {
      return undefined;
    }

    if (evaluationComplete) {
      setPolling(false);
      return undefined;
    }

    if (pollCount >= MAX_POLL_ATTEMPTS) {
      setPolling(false);
      return undefined;
    }

    setPolling(true);

    const timer = window.setTimeout(
      async () => {
        await loadData();

        setPollCount(
          (count) => count + 1
        );
      },
      POLL_INTERVAL
    );

    return () => {
      window.clearTimeout(timer);
    };
  }, [
    submissionId,
    evaluationComplete,
    pollCount,
    loadData,
  ]);

  /*
  |--------------------------------------------------------------------------
  | COUNTS
  |--------------------------------------------------------------------------
  */

  const passedCount = normalizedResults.filter(
    (item) =>
      item?.passed === true ||
      normalizeStatus(item?.status) ===
        "ACCEPTED"
  ).length;

  const totalCount =
    normalizedResults.length;

  /*
  |--------------------------------------------------------------------------
  | CALLBACK WHEN COMPLETE
  |--------------------------------------------------------------------------
  */

  useEffect(() => {
    if (
      !evaluationComplete ||
      !finalStatus ||
      typeof onComplete !== "function"
    ) {
      return;
    }

    const executionTimes =
      normalizedResults
        .map((item) =>
          Number(item?.executionTime ?? 0)
        )
        .filter((value) =>
          Number.isFinite(value)
        );

    const memoryValues =
      normalizedResults
        .map((item) =>
          Number(item?.memoryUsed ?? 0)
        )
        .filter((value) =>
          Number.isFinite(value)
        );

    const executionTime =
      executionTimes.length
        ? Math.max(...executionTimes)
        : Number(
            submission?.executionTime ?? 0
          );

    const memoryUsed =
      memoryValues.length
        ? Math.max(...memoryValues)
        : Number(
            submission?.memoryUsed ?? 0
          );

    const completedSubmission = {
      ...(submission || {}),

      id:
        submission?.id ||
        submissionId,

      submissionId,

      status: finalStatus,

      executionTime,

      memoryUsed,

      passedTestCases: passedCount,

      totalTestCases: totalCount,

      results: normalizedResults,

      testCaseResults:
        normalizedResults,
    };

    onComplete(completedSubmission);
  }, [
    evaluationComplete,
    finalStatus,
    normalizedResults,
    submission,
    submissionId,
    passedCount,
    totalCount,
    onComplete,
  ]);

  /*
  |--------------------------------------------------------------------------
  | LOADING
  |--------------------------------------------------------------------------
  */

  if (loading) {
    return (
      <div className="submission-result-empty">
        <div className="result-spinner">
          ⟳
        </div>

        <strong>
          Loading test results...
        </strong>

        <span>
          The server is preparing the
          evaluation results.
        </span>
      </div>
    );
  }

  /*
  |--------------------------------------------------------------------------
  | ERROR
  |--------------------------------------------------------------------------
  */

  if (
    error &&
    normalizedResults.length === 0
  ) {
    return (
      <div className="submission-result-empty">
        <div className="empty-result-icon">
          !
        </div>

        <strong>
          Unable to load test results
        </strong>

        <span>{error}</span>

        <button
          type="button"
          onClick={async () => {
            setLoading(true);
            setError("");
            setPollCount(0);

            await loadData();

            setLoading(false);
          }}
        >
          Retry
        </button>
      </div>
    );
  }

  /*
  |--------------------------------------------------------------------------
  | WAITING
  |--------------------------------------------------------------------------
  */

  if (
    normalizedResults.length === 0 &&
    !evaluationComplete
  ) {
    return (
      <div className="submission-result-empty">
        <div className="result-spinner">
          ⟳
        </div>

        <strong>
          Evaluation in progress...
        </strong>

        <span>
          Your code has been submitted.
          Waiting for test case results.
        </span>

        <small>
          Checking the server every{" "}
          {POLL_INTERVAL / 1000} seconds.
        </small>
      </div>
    );
  }

  /*
  |--------------------------------------------------------------------------
  | RENDER
  |--------------------------------------------------------------------------
  */

  return (
    <div className="submission-result-panel">

      {/* SUMMARY */}

      <div className="submission-result-summary">

        <div className="result-summary-left">
          <span className="result-summary-label">
            TEST RESULTS
          </span>

          <strong>
            {passedCount} / {totalCount} passed
          </strong>
        </div>

        <div className="result-summary-right">

          {polling &&
            !evaluationComplete && (
              <span className="evaluation-live">
                <span className="live-dot" />
                Evaluating...
              </span>
            )}

          {evaluationComplete &&
            finalStatus && (
              <OverallStatus
                status={finalStatus}
              />
            )}

        </div>
      </div>

      {/* PROGRESS */}

      {!evaluationComplete && (
        <div className="evaluation-progress">
          <div className="evaluation-progress-track">
            <div
              className="evaluation-progress-fill"
              style={{
                width: `${
                  totalCount > 0
                    ? Math.round(
                        (passedCount /
                          totalCount) *
                          100
                      )
                    : 0
                }%`,
              }}
            />
          </div>
        </div>
      )}

      {/* TEST CASES */}

      <div className="test-results-list">

        {normalizedResults.map(
          (testResult, index) => (
            <TestResultRow
              key={
                testResult?.id ||
                testResult?.testCaseId ||
                `result-${index}`
              }
              result={testResult}
              index={index}
            />
          )
        )}

      </div>

      {/* RUNNING */}

      {!evaluationComplete && (
        <div className="evaluation-footer">
          <span className="result-spinner small">
            ⟳
          </span>

          <span>
            Evaluation is still running...
          </span>
        </div>
      )}

      {/* POLLING TIMEOUT */}

      {pollCount >= MAX_POLL_ATTEMPTS &&
        !evaluationComplete && (
          <div className="evaluation-timeout-message">
            Evaluation is taking longer
            than expected. You can refresh
            the results shortly.
          </div>
        )}

    </div>
  );
}

/*
|--------------------------------------------------------------------------
| TEST RESULT ROW
|--------------------------------------------------------------------------
*/

function TestResultRow({
  result,
  index,
}) {
  const status =
    normalizeStatus(result?.status);

  const [
    statusClass,
    icon,
    label,
  ] = statusMeta(status);

  const passed =
    result?.passed === true ||
    status === "ACCEPTED";

  const orderIndex =
    result?.orderIndex ??
    result?.testCase?.orderIndex ??
    index + 1;

  const hidden =
    result?.hidden === true ||
    result?.testCase?.hidden === true;

  return (
    <div
      className={`test-result-row ${
        passed
          ? "test-result-passed"
          : "test-result-failed"
      }`}
    >

      {/* MAIN */}

      <div className="test-result-main">

        <div className="test-result-number">
          {orderIndex}
        </div>

        <div className="test-result-status">

          <span
            className={`test-result-icon ${statusClass}`}
          >
            {icon}
          </span>

          <div>
            <strong>
              Test Case {orderIndex}
            </strong>

            <span
              className={`test-result-label ${statusClass}`}
            >
              {label ||
                status ||
                "Pending"}
            </span>
          </div>

        </div>

        <div className="test-result-visibility">

          {hidden ? (
            <span className="hidden-test">
              Hidden
            </span>
          ) : (
            <span className="visible-test">
              Visible
            </span>
          )}

        </div>

      </div>

      {/* METRICS */}

      <div className="test-result-metrics">

        <div>
          <span>Time</span>

          <strong>
            {result?.executionTime ??
              0}{" "}
            ms
          </strong>
        </div>

        <div>
          <span>Memory</span>

          <strong>
            {result?.memoryUsed ??
              0}{" "}
            KB
          </strong>
        </div>

      </div>

      {/* ERROR */}

      {result?.errorMessage && (
        <div className="test-result-error">

          <span>Error</span>

          <pre>
            {result.errorMessage}
          </pre>

        </div>
      )}

      {/* OUTPUT */}
      {/*
        NEVER expose hidden test input/output.
      */}

      {!hidden &&
        (result?.expectedOutput != null ||
          result?.actualOutput != null) && (
          <div className="test-result-output-grid">

            <div>
              <span>
                Expected Output
              </span>

              <pre>
                {result?.expectedOutput ??
                  "—"}
              </pre>
            </div>

            <div>
              <span>
                Actual Output
              </span>

              <pre>
                {result?.actualOutput ??
                  "—"}
              </pre>
            </div>

          </div>
        )}

    </div>
  );
}

/*
|--------------------------------------------------------------------------
| OVERALL STATUS
|--------------------------------------------------------------------------
*/

function OverallStatus({
  status,
}) {
  const [
    cls,
    icon,
    label,
  ] = statusMeta(status);

  return (
    <div
      className={`overall-result-status ${cls}`}
    >
      <span>{icon}</span>

      <strong>
        {label}
      </strong>
    </div>
  );
}