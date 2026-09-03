import {
    useCallback,
    useEffect,
    useMemo,
    useState,
} from "react";

import {
    Link,
    useNavigate,
    useParams,
} from "react-router-dom";

import Navbar from "../components/Navbar";

import {
    getContestResults,
    getContestErrorMessage,
} from "../services/contestService";


// =========================================================
// FORMAT SECONDS
// =========================================================

const formatSeconds = (seconds) => {

    const totalSeconds =
        Number(seconds);

    if (
        !Number.isFinite(totalSeconds) ||
        totalSeconds < 0
    ) {
        return "—";
    }

    const hours =
        Math.floor(
            totalSeconds / 3600
        );

    const minutes =
        Math.floor(
            (totalSeconds % 3600) / 60
        );

    const remainingSeconds =
        Math.floor(
            totalSeconds % 60
        );

    if (hours > 0) {

        return `${hours}h ${String(
            minutes
        ).padStart(
            2,
            "0"
        )}m`;
    }

    if (minutes > 0) {

        return `${minutes}m ${String(
            remainingSeconds
        ).padStart(
            2,
            "0"
        )}s`;
    }

    return `${remainingSeconds}s`;
};


// =========================================================
// SAFE NUMBER
// =========================================================

const safeNumber = (
    value,
    fallback = 0
) => {

    const number =
        Number(value);

    return Number.isFinite(number)
        ? number
        : fallback;
};


// =========================================================
// PERCENTAGE
// =========================================================

const getPercentage = (
    value,
    maximum
) => {

    const current =
        safeNumber(value);

    const max =
        safeNumber(maximum);

    if (
        max <= 0
    ) {
        return 0;
    }

    return Math.min(
        100,
        Math.max(
            0,
            (current / max) * 100
        )
    );
};


// =========================================================
// RESULTS PAGE
// =========================================================

export default function ContestResults() {

    const {
        contestId,
    } = useParams();

    const navigate =
        useNavigate();


    // =====================================================
    // STATE
    // =====================================================

    const [
        results,
        setResults,
    ] = useState(null);


    const [
        loading,
        setLoading,
    ] = useState(true);


    const [
        error,
        setError,
    ] = useState("");


    // =====================================================
    // LOAD RESULTS
    // =====================================================

    const loadResults =
        useCallback(
            async () => {

                if (!contestId) {

                    setError(
                        "Contest ID is missing."
                    );

                    setLoading(false);

                    return;
                }


                try {

                    setLoading(true);
                    setError("");


                    const response =
                        await getContestResults(
                            contestId
                        );


                    setResults(
                        response?.data || null
                    );

                } catch (err) {

                    console.error(
                        "Unable to load contest results:",
                        err
                    );


                    setResults(null);


                    setError(
                        getContestErrorMessage(
                            err,
                            "Unable to load contest results."
                        )
                    );

                } finally {

                    setLoading(false);
                }

            },
            [
                contestId,
            ]
        );


    // =====================================================
    // LOAD
    // =====================================================

    useEffect(() => {

        loadResults();

    }, [
        loadResults,
    ]);


    // =====================================================
    // CALCULATED DATA
    // =====================================================

    const solvedProblems =
        safeNumber(
            results?.solvedProblems
        );


    const unsolvedProblems =
        safeNumber(
            results?.unsolvedProblems
        );


    const totalProblems =
        safeNumber(
            results?.totalProblems
        );


    const score =
        safeNumber(
            results?.score
        );


    const maxScore =
        safeNumber(
            results?.maxScore
        );


    const scorePercentage =
        useMemo(
            () =>
                getPercentage(
                    score,
                    maxScore
                ),
            [
                score,
                maxScore,
            ]
        );


    const solvedPercentage =
        useMemo(
            () =>
                getPercentage(
                    solvedProblems,
                    totalProblems
                ),
            [
                solvedProblems,
                totalProblems,
            ]
        );


    const timeTakenSeconds =
        safeNumber(
            results?.timeTakenSeconds
        );


    const contestDurationSeconds =
        safeNumber(
            results?.contestDurationSeconds
        );


    const timeUsagePercentage =
        useMemo(
            () => {

                if (
                    contestDurationSeconds <= 0
                ) {
                    return 0;
                }

                return Math.min(
                    100,
                    (
                        timeTakenSeconds /
                        contestDurationSeconds
                    ) *
                    100
                );

            },
            [
                timeTakenSeconds,
                contestDurationSeconds,
            ]
        );


    // =====================================================
    // DISPLAY TIME
    // =====================================================

    const displayTimeTaken =
        results?.timeTaken ||
        formatSeconds(
            timeTakenSeconds
        );


    const displayContestDuration =
        results?.contestDuration ||
        formatSeconds(
            contestDurationSeconds
        );


    // =====================================================
    // RESULT MESSAGE
    // =====================================================

    const resultMessage =
        solvedProblems === totalProblems &&
        totalProblems > 0
            ? "Excellent! You solved every problem."
            : solvedProblems > 0
                ? "Good attempt! Review the unsolved problems and keep improving."
                : "Contest completed. Keep practicing and try again in the next contest.";


    // =====================================================
    // RENDER
    // =====================================================

    return (

        <div className="app-shell">

            <Navbar />


            <main className="main-content">

                <div className="content-container contest-results-page">

                    {/* =================================================
                        LOADING
                    ================================================= */}

                    {loading ? (

                        <section className="results-loading">

                            <div className="results-spinner" />

                            <strong>
                                Loading contest results...
                            </strong>

                            <span>
                                Preparing your final contest performance.
                            </span>

                        </section>

                    ) : error ? (

                        /* =================================================
                           ERROR
                        ================================================= */

                        <section className="results-error">

                            <div className="results-error-icon">
                                !
                            </div>


                            <h1>
                                Unable to load results
                            </h1>


                            <p>
                                {error}
                            </p>


                            <div className="results-error-actions">

                                <button
                                    type="button"
                                    className="results-primary-button"
                                    onClick={
                                        loadResults
                                    }
                                >
                                    Try again
                                </button>


                                <button
                                    type="button"
                                    className="results-secondary-button"
                                    onClick={() =>
                                        navigate(
                                            "/contests"
                                        )
                                    }
                                >
                                    Back to contests
                                </button>

                            </div>

                        </section>

                    ) : !results ? (

                        /* =================================================
                           NO RESULTS
                        ================================================= */

                        <section className="results-error">

                            <div className="results-error-icon">
                                ?
                            </div>


                            <h1>
                                Results not available
                            </h1>


                            <p>
                                We could not find results for this contest.
                            </p>


                            <button
                                type="button"
                                className="results-primary-button"
                                onClick={() =>
                                    navigate(
                                        "/contests"
                                    )
                                }
                            >
                                Back to contests
                            </button>

                        </section>

                    ) : (

                        <>
                            {/* =================================================
                                RESULT HERO
                            ================================================= */}

                            <section className="results-hero">

                                <div className="results-hero-background-circle circle-one" />
                                <div className="results-hero-background-circle circle-two" />


                                <div className="results-hero-content">

                                    <div className="results-completed-badge">

                                        <span className="results-check">
                                            ✓
                                        </span>

                                        CONTEST COMPLETED

                                    </div>


                                    <h1>
                                        {results.contestTitle ||
                                            "Contest Results"}
                                    </h1>


                                    <p>
                                        Your final performance is ready.
                                        Here is your complete contest summary.
                                    </p>

                                </div>


                                <div className="results-score-card">

                                    <span className="results-score-label">
                                        FINAL SCORE
                                    </span>


                                    <strong className="results-score-value">
                                        {score}
                                    </strong>


                                    <span className="results-score-max">
                                        / {maxScore} points
                                    </span>


                                    <div className="results-score-progress">

                                        <div
                                            className="results-score-progress-fill"
                                            style={{
                                                width:
                                                    `${scorePercentage}%`,
                                            }}
                                        />

                                    </div>


                                    <span className="results-score-percentage">
                                        {Math.round(
                                            scorePercentage
                                        )}% score
                                    </span>

                                </div>

                            </section>


                            {/* =================================================
                                PERFORMANCE MESSAGE
                            ================================================= */}

                            <section className="results-message-card">

                                <div className="results-message-icon">
                                    ★
                                </div>


                                <div>

                                    <strong>
                                        Contest completed
                                    </strong>

                                    <p>
                                        {resultMessage}
                                    </p>

                                </div>

                            </section>


                            {/* =================================================
                                MAIN STATISTICS
                            ================================================= */}

                            <section className="results-stat-grid">

                                {/* SOLVED */}

                                <article className="results-stat-card solved">

                                    <div className="results-stat-icon">
                                        ✓
                                    </div>


                                    <div className="results-stat-content">

                                        <span>
                                            Problems Solved
                                        </span>


                                        <strong>
                                            {solvedProblems}
                                        </strong>


                                        <small>
                                            of {totalProblems} problems
                                        </small>

                                    </div>

                                </article>


                                {/* UNSOLVED */}

                                <article className="results-stat-card unsolved">

                                    <div className="results-stat-icon">
                                        ×
                                    </div>


                                    <div className="results-stat-content">

                                        <span>
                                            Problems Unsolved
                                        </span>


                                        <strong>
                                            {unsolvedProblems}
                                        </strong>


                                        <small>
                                            remaining
                                        </small>

                                    </div>

                                </article>


                                {/* TIME */}

                                <article className="results-stat-card time">

                                    <div className="results-stat-icon">
                                        ◷
                                    </div>


                                    <div className="results-stat-content">

                                        <span>
                                            Time Taken
                                        </span>


                                        <strong>
                                            {displayTimeTaken}
                                        </strong>


                                        <small>
                                            contest duration:{" "}
                                            {displayContestDuration}
                                        </small>

                                    </div>

                                </article>


                                {/* SCORE */}

                                <article className="results-stat-card score">

                                    <div className="results-stat-icon">
                                        ★
                                    </div>


                                    <div className="results-stat-content">

                                        <span>
                                            Score
                                        </span>


                                        <strong>
                                            {score}
                                        </strong>


                                        <small>
                                            out of {maxScore}
                                        </small>

                                    </div>

                                </article>

                            </section>


                            {/* =================================================
                                PERFORMANCE DETAILS
                            ================================================= */}

                            <section className="results-details-grid">

                                {/* =================================================
                                    PROBLEM PERFORMANCE
                                ================================================= */}

                                <article className="results-panel">

                                    <div className="results-panel-heading">

                                        <div>

                                            <span className="results-panel-eyebrow">
                                                PROBLEM PERFORMANCE
                                            </span>

                                            <h2>
                                                Problem summary
                                            </h2>

                                        </div>


                                        <span className="results-panel-total">
                                            {totalProblems} problems
                                        </span>

                                    </div>


                                    <div className="results-progress-block">

                                        <div className="results-progress-heading">

                                            <span>
                                                Solved
                                            </span>


                                            <strong>
                                                {solvedProblems} / {totalProblems}
                                            </strong>

                                        </div>


                                        <div className="results-progress-track">

                                            <div
                                                className="results-progress-fill solved-fill"
                                                style={{
                                                    width:
                                                        `${solvedPercentage}%`,
                                                }}
                                            />

                                        </div>

                                    </div>


                                    <div className="results-progress-block">

                                        <div className="results-progress-heading">

                                            <span>
                                                Unsolved
                                            </span>


                                            <strong>
                                                {unsolvedProblems} / {totalProblems}
                                            </strong>

                                        </div>


                                        <div className="results-progress-track">

                                            <div
                                                className="results-progress-fill unsolved-fill"
                                                style={{
                                                    width:
                                                        totalProblems > 0
                                                            ? `${(
                                                                unsolvedProblems /
                                                                totalProblems
                                                            ) * 100}%`
                                                            : "0%",
                                                }}
                                            />

                                        </div>

                                    </div>


                                    <div className="results-summary-row">

                                        <div>

                                            <span>
                                                Completion
                                            </span>

                                            <strong>
                                                {Math.round(
                                                    solvedPercentage
                                                )}%
                                            </strong>

                                        </div>


                                        <div>

                                            <span>
                                                Unsolved
                                            </span>

                                            <strong>
                                                {unsolvedProblems}
                                            </strong>

                                        </div>

                                    </div>

                                </article>


                                {/* =================================================
                                    TIME PERFORMANCE
                                ================================================= */}

                                <article className="results-panel">

                                    <div className="results-panel-heading">

                                        <div>

                                            <span className="results-panel-eyebrow">
                                                TIME PERFORMANCE
                                            </span>

                                            <h2>
                                                Contest timing
                                            </h2>

                                        </div>


                                        <span className="results-time-icon">
                                            ◷
                                        </span>

                                    </div>


                                    <div className="results-time-main">

                                        <span>
                                            TIME TAKEN
                                        </span>


                                        <strong>
                                            {displayTimeTaken}
                                        </strong>

                                    </div>


                                    <div className="results-time-bar">

                                        <div
                                            className="results-time-bar-fill"
                                            style={{
                                                width:
                                                    `${timeUsagePercentage}%`,
                                            }}
                                        />

                                    </div>


                                    <div className="results-time-labels">

                                        <span>
                                            0 min
                                        </span>


                                        <span>
                                            {displayContestDuration}
                                        </span>

                                    </div>


                                    <div className="results-time-info">

                                        <div>

                                            <span>
                                                Time used
                                            </span>

                                            <strong>
                                                {Math.round(
                                                    timeUsagePercentage
                                                )}%
                                            </strong>

                                        </div>


                                        <div>

                                            <span>
                                                Contest duration
                                            </span>

                                            <strong>
                                                {displayContestDuration}
                                            </strong>

                                        </div>

                                    </div>

                                </article>

                            </section>


                            {/* =================================================
                                RANK
                            ================================================= */}

                            <section className="results-rank-card">

                                <div className="results-rank-icon">
                                    ♛
                                </div>


                                <div className="results-rank-content">

                                    <span>
                                        YOUR CONTEST RANK
                                    </span>


                                    <strong>
                                        {results.rank !== null &&
                                        results.rank !== undefined
                                            ? `#${results.rank}`
                                            : "Not available"}
                                    </strong>


                                    <p>
                                        {results.rank !== null &&
                                        results.rank !== undefined
                                            ? "Your final position in this contest."
                                            : "Rank information is not available yet."}
                                    </p>

                                </div>


                                <div className="results-participation">

                                    <span>
                                        PARTICIPATION
                                    </span>


                                    <strong>
                                        {results.participated
                                            ? "Participated"
                                            : "Not participated"}
                                    </strong>

                                </div>

                            </section>


                            {/* =================================================
                                FOOTER ACTIONS
                            ================================================= */}

                            <section className="results-footer">

                                <div>

                                    <span>
                                        CONTEST FINISHED
                                    </span>

                                    <strong>
                                        Your contest attempt is complete.
                                    </strong>

                                    <p>
                                        You can return to the contest list
                                        to explore upcoming challenges.
                                    </p>

                                </div>


                                <div className="results-footer-actions">

                                    <Link
                                        to="/contests"
                                        className="results-secondary-button"
                                    >
                                        ← Back to contests
                                    </Link>

                                </div>

                            </section>

                        </>
                    )}

                </div>

            </main>


            {/* =====================================================
                STYLES
            ===================================================== */}

            <style>
    {`

    /* =====================================================
       CONTEST RESULTS PAGE
       PROFESSIONAL LIGHT + DARK MODE
       ===================================================== */

    .contest-results-page {

        --results-page-bg: var(--background, #f8fafc);
        --results-surface: var(--surface, #ffffff);
        --results-surface-soft: #f8fafc;
        --results-surface-muted: #f1f5f9;

        --results-text: var(--text, #0f172a);
        --results-text-secondary: #64748b;
        --results-text-muted: #94a3b8;

        --results-border: var(--border, #e2e8f0);
        --results-border-soft: #eef2f7;

        --results-blue: var(--blue, #2563eb);
        --results-blue-dark: #1d4ed8;

        --results-shadow:
            0 10px 35px
            rgba(
                15,
                23,
                42,
                0.05
            );

        padding-bottom: 60px;

        color: var(--results-text);

        transition:
            background-color 0.25s ease,
            color 0.25s ease;

    }


    /* =====================================================
       DARK MODE VARIABLES
       ===================================================== */

    body.dark .contest-results-page,
    body.dark-mode .contest-results-page,
    .dark .contest-results-page,
    [data-theme="dark"] .contest-results-page,
    [data-theme="dark-mode"] .contest-results-page {

        --results-page-bg: #0b1120;

        --results-surface: #111827;

        --results-surface-soft: #172033;

        --results-surface-muted: #1e293b;

        --results-text: #f8fafc;

        --results-text-secondary: #cbd5e1;

        --results-text-muted: #94a3b8;

        --results-border: #263449;

        --results-border-soft: #223047;

        --results-blue: #60a5fa;

        --results-blue-dark: #3b82f6;

        --results-shadow:
            0 14px 40px
            rgba(
                0,
                0,
                0,
                0.28
            );

    }


    /* =====================================================
       LOADING
    ===================================================== */

    .results-loading {

        min-height: 520px;

        display: flex;

        flex-direction: column;

        align-items: center;

        justify-content: center;

        gap: 8px;

        border:
            1px solid
            var(--results-border);

        border-radius: 22px;

        background:
            var(--results-surface);

        box-shadow:
            var(--results-shadow);

        color:
            var(--results-text-secondary);

        transition:
            background-color 0.25s ease,
            border-color 0.25s ease;

    }


    .results-loading strong {

        color:
            var(--results-text);

        font-size: 16px;

        font-weight: 850;

    }


    .results-loading span {

        color:
            var(--results-text-secondary);

        font-size: 12px;

    }


    .results-spinner {

        width: 40px;

        height: 40px;

        margin-bottom: 8px;

        border:
            3px solid
            rgba(
                37,
                99,
                235,
                0.16
            );

        border-top-color:
            var(--results-blue);

        border-radius: 50%;

        animation:
            resultsSpin
            0.8s
            linear
            infinite;

    }


    @keyframes resultsSpin {

        to {

            transform:
                rotate(360deg);

        }

    }


    /* =====================================================
       ERROR
    ===================================================== */

    .results-error {

        min-height: 520px;

        display: flex;

        flex-direction: column;

        align-items: center;

        justify-content: center;

        text-align: center;

        padding: 35px;

        border:
            1px solid
            var(--results-border);

        border-radius: 22px;

        background:
            var(--results-surface);

        color:
            var(--results-text);

        box-shadow:
            var(--results-shadow);

    }


    .results-error-icon {

        width: 62px;

        height: 62px;

        display: flex;

        align-items: center;

        justify-content: center;

        margin-bottom: 18px;

        border-radius: 18px;

        background:
            rgba(
                239,
                68,
                68,
                0.12
            );

        color: #ef4444;

        font-size: 25px;

        font-weight: 900;

    }


    .results-error h1 {

        margin:
            0 0 8px;

        color:
            var(--results-text);

        font-size: 23px;

        font-weight: 900;

    }


    .results-error p {

        max-width: 480px;

        margin:
            0 0 22px;

        color:
            var(--results-text-secondary);

        font-size: 12px;

        line-height: 1.7;

    }


    .results-error-actions {

        display: flex;

        align-items: center;

        gap: 9px;

    }


    /* =====================================================
       HERO
    ===================================================== */

    .results-hero {

        position: relative;

        display: grid;

        grid-template-columns:
            minmax(0, 1fr)
            310px;

        gap: 35px;

        min-height: 320px;

        margin-bottom: 18px;

        padding: 42px;

        overflow: hidden;

        border-radius: 24px;

        background:
            linear-gradient(
                135deg,
                #0f172a 0%,
                #172554 52%,
                #1d4ed8 100%
            );

        color: #ffffff;

        box-shadow:
            0 24px 60px
            rgba(
                0,
                0,
                0,
                0.22
            );

    }


    .results-hero::before {

        content: "";

        position: absolute;

        left: -180px;

        bottom: -230px;

        width: 480px;

        height: 480px;

        border:
            1px solid
            rgba(
                255,
                255,
                255,
                0.07
            );

        border-radius: 50%;

        pointer-events: none;

    }


    .results-hero-background-circle {

        position: absolute;

        border:
            1px solid
            rgba(
                255,
                255,
                255,
                0.09
            );

        border-radius: 50%;

        pointer-events: none;

    }


    .circle-one {

        width: 400px;

        height: 400px;

        right: -180px;

        top: -250px;

    }


    .circle-two {

        width: 280px;

        height: 280px;

        right: -100px;

        bottom: -210px;

    }


    .results-hero-content {

        position: relative;

        z-index: 2;

        align-self: center;

    }


    .results-completed-badge {

        display: inline-flex;

        align-items: center;

        gap: 8px;

        padding:
            7px
            11px;

        border:
            1px solid
            rgba(
                255,
                255,
                255,
                0.14
            );

        border-radius: 999px;

        background:
            rgba(
                255,
                255,
                255,
                0.08
            );

        color:
            rgba(
                255,
                255,
                255,
                0.8
            );

        font-size: 9px;

        font-weight: 850;

        letter-spacing:
            0.08em;

    }


    .results-check {

        display: inline-flex;

        width: 19px;

        height: 19px;

        align-items: center;

        justify-content: center;

        border-radius: 50%;

        background: #22c55e;

        color: #ffffff;

        font-size: 10px;

        font-weight: 900;

    }


    .results-hero-content h1 {

        max-width: 720px;

        margin:
            18px 0 10px;

        color: #ffffff;

        font-size:
            clamp(
                34px,
                4vw,
                54px
            );

        line-height: 1.02;

        letter-spacing:
            -0.045em;

        font-weight: 900;

    }


    .results-hero-content p {

        max-width: 620px;

        margin: 0;

        color:
            rgba(
                255,
                255,
                255,
                0.68
            );

        font-size: 13px;

        line-height: 1.75;

    }


    /* =====================================================
       SCORE CARD
    ===================================================== */

    .results-score-card {

        position: relative;

        z-index: 3;

        align-self: center;

        padding: 25px;

        border:
            1px solid
            rgba(
                255,
                255,
                255,
                0.13
            );

        border-radius: 20px;

        background:
            rgba(
                255,
                255,
                255,
                0.08
            );

        box-shadow:
            inset
            0 1px 0
            rgba(
                255,
                255,
                255,
                0.08
            );

        backdrop-filter:
            blur(12px);

    }


    .results-score-label {

        display: block;

        color:
            rgba(
                255,
                255,
                255,
                0.54
            );

        font-size: 9px;

        font-weight: 850;

        letter-spacing:
            0.1em;

    }


    .results-score-value {

        display: inline-block;

        margin-top: 8px;

        color: #ffffff;

        font-size: 54px;

        line-height: 1;

        font-weight: 900;

        letter-spacing:
            -0.05em;

    }


    .results-score-max {

        margin-left: 7px;

        color:
            rgba(
                255,
                255,
                255,
                0.55
            );

        font-size: 13px;

        font-weight: 700;

    }


    .results-score-progress {

        width: 100%;

        height: 7px;

        margin-top: 22px;

        overflow: hidden;

        border-radius: 999px;

        background:
            rgba(
                255,
                255,
                255,
                0.12
            );

    }


    .results-score-progress-fill {

        height: 100%;

        border-radius: inherit;

        background: #60a5fa;

        transition:
            width 0.7s ease;

    }


    .results-score-percentage {

        display: block;

        margin-top: 8px;

        color:
            rgba(
                255,
                255,
                255,
                0.62
            );

        font-size: 10px;

        font-weight: 750;

    }


    /* =====================================================
       MESSAGE
    ===================================================== */

    .results-message-card {

        display: flex;

        align-items: center;

        gap: 14px;

        margin-bottom: 18px;

        padding:
            16px
            18px;

        border:
            1px solid
            rgba(
                37,
                99,
                235,
                0.20
            );

        border-radius: 15px;

        background:
            rgba(
                37,
                99,
                235,
                0.08
            );

        transition:
            background-color 0.25s ease,
            border-color 0.25s ease;

    }


    .results-message-icon {

        flex-shrink: 0;

        width: 40px;

        height: 40px;

        display: flex;

        align-items: center;

        justify-content: center;

        border-radius: 12px;

        background:
            rgba(
                37,
                99,
                235,
                0.14
            );

        color:
            var(--results-blue);

        font-size: 17px;

    }


    .results-message-card strong {

        display: block;

        color:
            var(--results-text);

        font-size: 13px;

        font-weight: 850;

    }


    .results-message-card p {

        margin:
            3px 0 0;

        color:
            var(--results-text-secondary);

        font-size: 11px;

        line-height: 1.6;

    }


    /* =====================================================
       STAT GRID
    ===================================================== */

    .results-stat-grid {

        display: grid;

        grid-template-columns:
            repeat(
                4,
                minmax(
                    0,
                    1fr
                )
            );

        gap: 14px;

        margin-bottom: 18px;

    }


    .results-stat-card {

        display: flex;

        align-items: center;

        gap: 13px;

        min-width: 0;

        padding: 18px;

        border:
            1px solid
            var(--results-border);

        border-radius: 16px;

        background:
            var(--results-surface);

        box-shadow:
            var(--results-shadow);

        transition:
            transform 0.2s ease,
            background-color 0.25s ease,
            border-color 0.25s ease;

    }


    .results-stat-card:hover {

        transform:
            translateY(-2px);

    }


    .results-stat-icon {

        flex-shrink: 0;

        width: 42px;

        height: 42px;

        display: flex;

        align-items: center;

        justify-content: center;

        border-radius: 12px;

        font-size: 17px;

        font-weight: 900;

    }


    .results-stat-card.solved
    .results-stat-icon {

        background:
            rgba(
                34,
                197,
                94,
                0.14
            );

        color: #22c55e;

    }


    .results-stat-card.unsolved
    .results-stat-icon {

        background:
            rgba(
                239,
                68,
                68,
                0.14
            );

        color: #ef4444;

    }


    .results-stat-card.time
    .results-stat-icon {

        background:
            rgba(
                245,
                158,
                11,
                0.14
            );

        color: #f59e0b;

    }


    .results-stat-card.score
    .results-stat-icon {

        background:
            rgba(
                37,
                99,
                235,
                0.14
            );

        color:
            var(--results-blue);

    }


    .results-stat-content {

        min-width: 0;

    }


    .results-stat-content span {

        display: block;

        color:
            var(--results-text-secondary);

        font-size: 9px;

        font-weight: 750;

    }


    .results-stat-content strong {

        display: block;

        margin-top: 4px;

        color:
            var(--results-text);

        font-size: 22px;

        line-height: 1.1;

        font-weight: 900;

        letter-spacing:
            -0.025em;

    }


    .results-stat-content small {

        display: block;

        margin-top: 4px;

        overflow: hidden;

        color:
            var(--results-text-muted);

        font-size: 9px;

        font-weight: 650;

        text-overflow: ellipsis;

        white-space: nowrap;

    }


    /* =====================================================
       DETAILS GRID
    ===================================================== */

    .results-details-grid {

        display: grid;

        grid-template-columns:
            repeat(
                2,
                minmax(
                    0,
                    1fr
                )
            );

        gap: 18px;

        margin-bottom: 18px;

    }


    .results-panel {

        padding: 24px;

        border:
            1px solid
            var(--results-border);

        border-radius: 18px;

        background:
            var(--results-surface);

        box-shadow:
            var(--results-shadow);

        transition:
            background-color 0.25s ease,
            border-color 0.25s ease;

    }


    .results-panel-heading {

        display: flex;

        align-items: flex-start;

        justify-content: space-between;

        gap: 15px;

        margin-bottom: 25px;

    }


    .results-panel-eyebrow {

        display: block;

        color:
            var(--results-text-muted);

        font-size: 8px;

        font-weight: 850;

        letter-spacing:
            0.1em;

    }


    .results-panel h2 {

        margin:
            5px 0 0;

        color:
            var(--results-text);

        font-size: 18px;

        font-weight: 850;

        letter-spacing:
            -0.02em;

    }


    .results-panel-total {

        padding:
            6px
            9px;

        border-radius: 999px;

        background:
            var(--results-surface-muted);

        color:
            var(--results-text-secondary);

        font-size: 9px;

        font-weight: 800;

        white-space: nowrap;

    }


    /* =====================================================
       PROGRESS
    ===================================================== */

    .results-progress-block {

        margin-bottom: 20px;

    }


    .results-progress-heading {

        display: flex;

        align-items: center;

        justify-content: space-between;

        gap: 12px;

        margin-bottom: 8px;

    }


    .results-progress-heading span {

        color:
            var(--results-text-secondary);

        font-size: 10px;

        font-weight: 750;

    }


    .results-progress-heading strong {

        color:
            var(--results-text);

        font-size: 10px;

        font-weight: 850;

    }


    .results-progress-track {

        height: 9px;

        overflow: hidden;

        border-radius: 999px;

        background:
            var(--results-surface-muted);

    }


    .results-progress-fill {

        height: 100%;

        border-radius: inherit;

        transition:
            width 0.7s ease;

    }


    .solved-fill {

        background: #22c55e;

    }


    .unsolved-fill {

        background: #f87171;

    }


    .results-summary-row {

        display: grid;

        grid-template-columns:
            1fr
            1fr;

        gap: 10px;

        margin-top: 23px;

        padding-top: 18px;

        border-top:
            1px solid
            var(--results-border-soft);

    }


    .results-summary-row div {

        padding: 11px;

        border-radius: 11px;

        background:
            var(--results-surface-soft);

    }


    .results-summary-row span {

        display: block;

        color:
            var(--results-text-muted);

        font-size: 9px;

        font-weight: 700;

    }


    .results-summary-row strong {

        display: block;

        margin-top: 4px;

        color:
            var(--results-text);

        font-size: 16px;

        font-weight: 900;

    }


    /* =====================================================
       TIME PANEL
    ===================================================== */

    .results-time-icon {

        display: flex;

        width: 36px;

        height: 36px;

        align-items: center;

        justify-content: center;

        border-radius: 11px;

        background:
            rgba(
                245,
                158,
                11,
                0.14
            );

        color: #f59e0b;

        font-size: 16px;

    }


    .results-time-main span {

        display: block;

        color:
            var(--results-text-muted);

        font-size: 8px;

        font-weight: 850;

        letter-spacing:
            0.1em;

    }


    .results-time-main strong {

        display: block;

        margin-top: 5px;

        color:
            var(--results-text);

        font-size: 30px;

        font-weight: 900;

        letter-spacing:
            -0.04em;

    }


    .results-time-bar {

        height: 9px;

        margin-top: 21px;

        overflow: hidden;

        border-radius: 999px;

        background:
            var(--results-surface-muted);

    }


    .results-time-bar-fill {

        height: 100%;

        border-radius: inherit;

        background: #f59e0b;

        transition:
            width 0.7s ease;

    }


    .results-time-labels {

        display: flex;

        align-items: center;

        justify-content: space-between;

        margin-top: 7px;

        color:
            var(--results-text-muted);

        font-size: 8px;

        font-weight: 700;

    }


    .results-time-info {

        display: grid;

        grid-template-columns:
            1fr
            1fr;

        gap: 10px;

        margin-top: 22px;

    }


    .results-time-info div {

        padding: 11px;

        border:
            1px solid
            var(--results-border-soft);

        border-radius: 11px;

        background:
            var(--results-surface-soft);

    }


    .results-time-info span {

        display: block;

        color:
            var(--results-text-muted);

        font-size: 8px;

        font-weight: 700;

    }


    .results-time-info strong {

        display: block;

        margin-top: 4px;

        color:
            var(--results-text-secondary);

        font-size: 11px;

        font-weight: 850;

    }


    /* =====================================================
       RANK
    ===================================================== */

    .results-rank-card {

        display: flex;

        align-items: center;

        gap: 17px;

        margin-bottom: 18px;

        padding:
            20px
            23px;

        border:
            1px solid
            var(--results-border);

        border-radius: 17px;

        background:
            var(--results-surface);

        box-shadow:
            var(--results-shadow);

        transition:
            background-color 0.25s ease,
            border-color 0.25s ease;

    }


    .results-rank-icon {

        flex-shrink: 0;

        width: 48px;

        height: 48px;

        display: flex;

        align-items: center;

        justify-content: center;

        border-radius: 14px;

        background:
            rgba(
                245,
                158,
                11,
                0.14
            );

        color: #f59e0b;

        font-size: 21px;

    }


    .results-rank-content {

        min-width: 0;

        flex: 1;

    }


    .results-rank-content span,
    .results-participation span {

        display: block;

        color:
            var(--results-text-muted);

        font-size: 8px;

        font-weight: 850;

        letter-spacing:
            0.09em;

    }


    .results-rank-content strong {

        display: block;

        margin-top: 4px;

        color:
            var(--results-text);

        font-size: 21px;

        font-weight: 900;

    }


    .results-rank-content p {

        margin:
            3px 0 0;

        color:
            var(--results-text-secondary);

        font-size: 9px;

    }


    .results-participation {

        padding-left: 22px;

        border-left:
            1px solid
            var(--results-border);

    }


    .results-participation strong {

        display: block;

        margin-top: 4px;

        color: #22c55e;

        font-size: 11px;

        font-weight: 850;

    }


    /* =====================================================
       BUTTONS
    ===================================================== */

    .results-primary-button,
    .results-secondary-button {

        display: inline-flex;

        align-items: center;

        justify-content: center;

        min-height: 38px;

        padding:
            0
            14px;

        border-radius: 9px;

        font-size: 10px;

        font-weight: 850;

        text-decoration: none;

        cursor: pointer;

        transition:
            0.18s ease;

    }


    .results-primary-button {

        border:
            1px solid
            var(--results-blue);

        background:
            var(--results-blue);

        color: #ffffff;

    }


    .results-primary-button:hover {

        border-color:
            var(--results-blue-dark);

        background:
            var(--results-blue-dark);

        transform:
            translateY(-1px);

    }


    .results-secondary-button {

        border:
            1px solid
            var(--results-border);

        background:
            var(--results-surface);

        color:
            var(--results-text-secondary);

    }


    .results-secondary-button:hover {

        border-color:
            rgba(
                37,
                99,
                235,
                0.45
            );

        background:
            var(--results-surface-soft);

        color:
            var(--results-blue);

    }


    /* =====================================================
       FOOTER
    ===================================================== */

    .results-footer {

        display: flex;

        align-items: center;

        justify-content: space-between;

        gap: 20px;

        padding:
            22px
            24px;

        border:
            1px solid
            var(--results-border);

        border-radius: 17px;

        background:
            var(--results-surface-soft);

        transition:
            background-color 0.25s ease,
            border-color 0.25s ease;

    }


    .results-footer span {

        display: block;

        color:
            var(--results-text-muted);

        font-size: 8px;

        font-weight: 850;

        letter-spacing:
            0.1em;

    }


    .results-footer strong {

        display: block;

        margin-top: 4px;

        color:
            var(--results-text);

        font-size: 13px;

        font-weight: 850;

    }


    .results-footer p {

        margin:
            3px 0 0;

        color:
            var(--results-text-secondary);

        font-size: 10px;

    }


    .results-footer-actions {

        flex-shrink: 0;

    }


    /* =====================================================
       DARK MODE — EXTRA OVERRIDES
       These make sure hard-coded legacy colors don't
       remain visible if another global rule interferes.
    ===================================================== */

    body.dark .results-message-card,
    body.dark-mode .results-message-card,
    .dark .results-message-card,
    [data-theme="dark"] .results-message-card,
    [data-theme="dark-mode"] .results-message-card {

        background:
            rgba(
                37,
                99,
                235,
                0.12
            );

        border-color:
            rgba(
                96,
                165,
                250,
                0.25
            );

    }


    body.dark .results-summary-row div,
    body.dark-mode .results-summary-row div,
    .dark .results-summary-row div,
    [data-theme="dark"] .results-summary-row div,
    [data-theme="dark-mode"] .results-summary-row div {

        background:
            #172033;

    }


    body.dark .results-time-info div,
    body.dark-mode .results-time-info div,
    .dark .results-time-info div,
    [data-theme="dark"] .results-time-info div,
    [data-theme="dark-mode"] .results-time-info div {

        background:
            #172033;

        border-color:
            #263449;

    }


    body.dark .results-progress-track,
    body.dark-mode .results-progress-track,
    .dark .results-progress-track,
    [data-theme="dark"] .results-progress-track,
    [data-theme="dark-mode"] .results-progress-track {

        background:
            #263449;

    }


    body.dark .results-time-bar,
    body.dark-mode .results-time-bar,
    .dark .results-time-bar,
    [data-theme="dark"] .results-time-bar {

        background:
            #263449;

    }


    body.dark .results-panel-total,
    body.dark-mode .results-panel-total,
    .dark .results-panel-total,
    [data-theme="dark"] .results-panel-total,
    [data-theme="dark-mode"] .results-panel-total {

        background:
            #1e293b;

        color:
            #cbd5e1;

    }


    /* =====================================================
       RESPONSIVE
    ===================================================== */

    @media (max-width: 1000px) {

        .results-hero {

            grid-template-columns:
                1fr;

        }


        .results-score-card {

            max-width: 360px;

        }


        .results-stat-grid {

            grid-template-columns:
                repeat(
                    2,
                    minmax(
                        0,
                        1fr
                    )
                );

        }


        .results-details-grid {

            grid-template-columns:
                1fr;

        }

    }


    @media (max-width: 700px) {

        .results-hero {

            padding: 28px;

            border-radius: 19px;

        }


        .results-hero-content h1 {

            font-size: 38px;

        }


        .results-score-card {

            max-width: none;

        }


        .results-stat-grid {

            grid-template-columns:
                1fr;

        }


        .results-rank-card {

            align-items:
                flex-start;

            flex-wrap:
                wrap;

        }


        .results-participation {

            width: 100%;

            padding:
                15px 0 0;

            border-top:
                1px solid
                var(--results-border);

            border-left: 0;

        }


        .results-footer {

            align-items:
                flex-start;

            flex-direction:
                column;

        }


        .results-footer-actions {

            width: 100%;

        }


        .results-footer-actions
        .results-primary-button,
        .results-footer-actions
        .results-secondary-button {

            width: 100%;

        }

    }


    @media (max-width: 460px) {

        .results-hero {

            padding: 23px;

        }


        .results-hero-content h1 {

            font-size: 32px;

        }


        .results-panel {

            padding: 18px;

        }


        .results-time-info {

            grid-template-columns:
                1fr;

        }


        .results-summary-row {

            grid-template-columns:
                1fr;

        }


        .results-message-card {

            align-items:
                flex-start;

        }

    }


    @media (prefers-reduced-motion: reduce) {

        .results-spinner,
        .results-score-progress-fill,
        .results-progress-fill,
        .results-time-bar-fill,
        .results-stat-card {

            animation: none !important;

            transition: none !important;

        }

    }

    `}
</style>
        </div>
    );
}