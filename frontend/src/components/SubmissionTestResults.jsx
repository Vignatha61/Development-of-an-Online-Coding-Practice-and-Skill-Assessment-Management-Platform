import React, { useMemo, useState } from "react";

const normalizeStatus = (status) =>
    String(status || "")
        .trim()
        .toUpperCase();

const getStatusClass = (status) => {
    switch (normalizeStatus(status)) {
        case "ACCEPTED":
            return "accepted";

        case "WRONG_ANSWER":
            return "wrong";

        case "TIME_LIMIT_EXCEEDED":
            return "timeout";

        case "MEMORY_LIMIT_EXCEEDED":
            return "memory";

        case "RUNTIME_ERROR":
            return "runtime";

        case "COMPILATION_ERROR":
            return "compile";

        default:
            return "pending";
    }
};

const getStatusLabel = (status) => {
    switch (normalizeStatus(status)) {
        case "ACCEPTED":
            return "Accepted";

        case "WRONG_ANSWER":
            return "Wrong Answer";

        case "TIME_LIMIT_EXCEEDED":
            return "Time Limit Exceeded";

        case "MEMORY_LIMIT_EXCEEDED":
            return "Memory Limit Exceeded";

        case "RUNTIME_ERROR":
            return "Runtime Error";

        case "COMPILATION_ERROR":
            return "Compilation Error";

        default:
            return status || "Pending";
    }
};

const getStatusIcon = (status) => {
    switch (normalizeStatus(status)) {
        case "ACCEPTED":
            return "✓";

        case "WRONG_ANSWER":
            return "✕";

        case "TIME_LIMIT_EXCEEDED":
            return "⏱";

        case "MEMORY_LIMIT_EXCEEDED":
            return "◈";

        case "RUNTIME_ERROR":
            return "⚠";

        case "COMPILATION_ERROR":
            return "⌘";

        default:
            return "•";
    }
};

const getErrorTitle = (status) => {
    switch (normalizeStatus(status)) {
        case "COMPILATION_ERROR":
            return "Compilation Error";

        case "RUNTIME_ERROR":
            return "Runtime Error";

        case "TIME_LIMIT_EXCEEDED":
            return "Time Limit Exceeded";

        case "MEMORY_LIMIT_EXCEEDED":
            return "Memory Limit Exceeded";

        case "WRONG_ANSWER":
            return "Wrong Answer";

        default:
            return "Evaluation Error";
    }
};

const getFriendlyError = (result) => {
    const status = normalizeStatus(result?.status);

    if (result?.errorMessage) {
        return result.errorMessage;
    }

    if (result?.error) {
        return result.error;
    }

    if (result?.message) {
        return result.message;
    }

    if (status === "COMPILATION_ERROR") {
        return "The submitted code could not be compiled. Check the compiler message and the indicated line/column for syntax errors such as missing semicolons, invalid declarations, or incorrect syntax.";
    }

    if (status === "RUNTIME_ERROR") {
        return "The program compiled successfully but failed while running. Check for invalid input handling, array/index errors, null values, or other runtime exceptions.";
    }

    if (status === "TIME_LIMIT_EXCEEDED") {
        return "The program exceeded the allowed execution time. Check for infinite loops or an inefficient algorithm.";
    }

    if (status === "MEMORY_LIMIT_EXCEEDED") {
        return "The program exceeded the allowed memory limit. Check large arrays, collections, recursion depth, or unnecessary memory allocation.";
    }

    if (status === "WRONG_ANSWER") {
        return "Your program ran successfully, but the output does not match the expected output.";
    }

    return "";
};

const getLineNumber = (result) => {
    if (result?.lineNumber != null) {
        return result.lineNumber;
    }

    if (result?.line != null) {
        return result.line;
    }

    if (result?.errorMessage) {
        const match =
            String(result.errorMessage).match(
                /(?:line\s+|\.java:)(\d+)/i
            );

        if (match) {
            return match[1];
        }
    }

    return null;
};

export default function SubmissionTestResults({
    results = [],
    submission = null,
}) {
    const [expanded, setExpanded] = useState(null);

    const normalizedResults = useMemo(() => {
        return [...results].sort((a, b) => {
            const aOrder = Number(
                a?.orderIndex ??
                    a?.testCase?.orderIndex ??
                    a?.testCaseId ??
                    0
            );

            const bOrder = Number(
                b?.orderIndex ??
                    b?.testCase?.orderIndex ??
                    b?.testCaseId ??
                    0
            );

            return aOrder - bOrder;
        });
    }, [results]);

    if (!normalizedResults.length) {
        return (
            <div className="submission-test-results">
                <div className="submission-result-empty">
                    <div className="empty-result-icon">!</div>

                    <strong>
                        Test case results are not available yet.
                    </strong>

                    <span>
                        The server has not returned individual test
                        case results.
                    </span>
                </div>
            </div>
        );
    }

    const passedCount = normalizedResults.filter(
        (result) =>
            result?.passed === true ||
            normalizeStatus(result?.status) === "ACCEPTED"
    ).length;

    return (
        <div className="submission-test-results">

            {/* =====================================================
                HEADER
            ====================================================== */}

            <div className="submission-test-results-header">
                <div>
                    <span className="result-summary-label">
                        TEST RESULTS
                    </span>

                    <h3>
                        {passedCount} / {normalizedResults.length} passed
                    </h3>
                </div>

                <span className="result-count">
                    {normalizedResults.length} test cases
                </span>
            </div>

            {/* =====================================================
                TEST CASE LIST
            ====================================================== */}

            <div className="test-results-list">

                {normalizedResults.map((result, index) => {
                    const status = normalizeStatus(
                        result?.status ||
                            (result?.passed
                                ? "ACCEPTED"
                                : "WRONG_ANSWER")
                    );

                    const passed =
                        result?.passed === true ||
                        status === "ACCEPTED";

                    const hidden =
                        result?.hidden === true ||
                        result?.testCase?.hidden === true;

                    const orderIndex =
                        result?.orderIndex ??
                        result?.testCase?.orderIndex ??
                        index + 1;

                    const isExpanded =
                        expanded ===
                        (result?.id ||
                            result?.testCaseId ||
                            index);

                    const errorText =
                        getFriendlyError(result);

                    const lineNumber =
                        getLineNumber(result);

                    return (
                        <div
                            key={
                                result?.id ||
                                result?.testCaseId ||
                                `result-${index}`
                            }
                            className={`test-result-card ${getStatusClass(
                                status
                            )}`}
                        >

                            {/* =================================================
                                TOP ROW
                            ================================================= */}

                            <button
                                type="button"
                                className="test-result-main"
                                onClick={() =>
                                    setExpanded(
                                        isExpanded
                                            ? null
                                            : result?.id ||
                                                  result?.testCaseId ||
                                                  index
                                    )
                                }
                            >

                                <div className="test-case-number">
                                    {orderIndex}
                                </div>

                                <div className="test-case-status">

                                    <span
                                        className={`test-result-icon ${getStatusClass(
                                            status
                                        )}`}
                                    >
                                        {getStatusIcon(status)}
                                    </span>

                                    <div>
                                        <strong>
                                            Test Case {orderIndex}
                                        </strong>

                                        <span
                                            className={`test-case-status-label ${getStatusClass(
                                                status
                                            )}`}
                                        >
                                            {getStatusLabel(status)}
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

                                <div className="test-result-expand">
                                    {isExpanded ? "⌃" : "⌄"}
                                </div>

                            </button>

                            {/* =================================================
                                DETAILS
                            ================================================= */}

                            {isExpanded && (
                                <div className="test-result-details">

                                    {/* =========================================
                                        ERROR INFORMATION
                                    ========================================== */}

                                    {!passed && (
                                        <div className="test-error-section">

                                            <div className="test-error-header">
                                                <div>
                                                    <span>
                                                        ERROR
                                                    </span>

                                                    <strong>
                                                        {getErrorTitle(
                                                            status
                                                        )}
                                                    </strong>
                                                </div>

                                                {lineNumber && (
                                                    <span className="error-line">
                                                        Line{" "}
                                                        {lineNumber}
                                                    </span>
                                                )}
                                            </div>

                                            <pre className="test-error-message">
                                                {errorText ||
                                                    `The submission failed with status: ${getStatusLabel(
                                                        status
                                                    )}`}
                                            </pre>

                                            {/* Compiler diagnostics */}

                                            {result?.compilerOutput && (
                                                <div className="compiler-output">

                                                    <span>
                                                        Compiler Output
                                                    </span>

                                                    <pre>
                                                        {
                                                            result.compilerOutput
                                                        }
                                                    </pre>

                                                </div>
                                            )}

                                            {result?.stderr && (
                                                <div className="compiler-output">

                                                    <span>
                                                        Error Output
                                                    </span>

                                                    <pre>
                                                        {
                                                            result.stderr
                                                        }
                                                    </pre>

                                                </div>
                                            )}

                                        </div>
                                    )}

                                    {/* =========================================
                                        WRONG ANSWER
                                    ========================================== */}

                                    {status === "WRONG_ANSWER" && (
                                        <div className="test-output-comparison">

                                            <div className="output-box">

                                                <span>
                                                    Expected Output
                                                </span>

                                                <pre>
                                                    {hidden
                                                        ? "Hidden test case"
                                                        : result?.expectedOutput ??
                                                          result?.testCase
                                                              ?.expectedOutput ??
                                                          "—"}
                                                </pre>

                                            </div>

                                            <div className="output-box">

                                                <span>
                                                    Your Output
                                                </span>

                                                <pre>
                                                    {hidden
                                                        ? "Hidden test case"
                                                        : result?.actualOutput ??
                                                          "—"}
                                                </pre>

                                            </div>

                                        </div>
                                    )}

                                    {/* =========================================
                                        ACCEPTED OUTPUT
                                    ========================================== */}

                                    {passed &&
                                        !hidden &&
                                        (result?.actualOutput != null ||
                                            result?.expectedOutput !=
                                                null) && (
                                            <div className="test-output-comparison">

                                                <div className="output-box">

                                                    <span>
                                                        Expected Output
                                                    </span>

                                                    <pre>
                                                        {result?.expectedOutput ??
                                                            result
                                                                ?.testCase
                                                                ?.expectedOutput ??
                                                            "—"}
                                                    </pre>

                                                </div>

                                                <div className="output-box">

                                                    <span>
                                                        Your Output
                                                    </span>

                                                    <pre>
                                                        {result?.actualOutput ??
                                                            "—"}
                                                    </pre>

                                                </div>

                                            </div>
                                        )}

                                    {/* =========================================
                                        TEST INPUT
                                    ========================================== */}

                                    {!hidden &&
                                        (result?.input != null ||
                                            result?.testCase?.input !=
                                                null) && (
                                            <div className="test-input-box">

                                                <span>
                                                    Test Input
                                                </span>

                                                <pre>
                                                    {result?.input ??
                                                        result
                                                            ?.testCase
                                                            ?.input ??
                                                        "—"}
                                                </pre>

                                            </div>
                                        )}

                                    {/* =========================================
                                        EXPLANATION
                                    ========================================== */}

                                    {result?.explanation && (
                                        <div className="test-explanation">

                                            <span>
                                                Explanation
                                            </span>

                                            <p>
                                                {
                                                    result.explanation
                                                }
                                            </p>

                                        </div>
                                    )}

                                    {/* =========================================
                                        STATUS DETAILS
                                    ========================================== */}

                                    <div className="test-detail-footer">

                                        <span>
                                            Status
                                        </span>

                                        <strong>
                                            {getStatusLabel(
                                                status
                                            )}
                                        </strong>

                                        {result?.executionTime !=
                                            null && (
                                            <>
                                                <span>
                                                    Execution
                                                </span>

                                                <strong>
                                                    {
                                                        result.executionTime
                                                    }{" "}
                                                    ms
                                                </strong>
                                            </>
                                        )}

                                        {result?.memoryUsed !=
                                            null && (
                                            <>
                                                <span>
                                                    Memory
                                                </span>

                                                <strong>
                                                    {
                                                        result.memoryUsed
                                                    }{" "}
                                                    KB
                                                </strong>
                                            </>
                                        )}

                                    </div>

                                </div>
                            )}

                        </div>
                    );
                })}

            </div>

            {/* =====================================================
                OVERALL SUBMISSION ERROR
            ====================================================== */}

            {submission &&
                normalizeStatus(submission.status) !==
                    "ACCEPTED" && (
                    <div className="submission-overall-error">

                        <strong>
                            {getErrorTitle(
                                submission.status
                            )}
                        </strong>

                        <span>
                            {getFriendlyError(
                                submission
                            ) ||
                                `Submission finished with status: ${getStatusLabel(
                                    submission.status
                                )}`}
                        </span>

                    </div>
                )}

        </div>
    );
}