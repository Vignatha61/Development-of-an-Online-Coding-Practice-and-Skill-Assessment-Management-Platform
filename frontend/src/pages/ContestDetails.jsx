import {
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
    getContestById,
    registerForContest,
    getContestErrorMessage,
} from "../services/contestService";


// =========================================================
// STATUS
// =========================================================

const getContestStatus = (contest) => {

    if (!contest) {
        return "UPCOMING";
    }

    const backendStatus = String(
        contest.status || ""
    )
        .trim()
        .toUpperCase();

    if (
        backendStatus === "CANCELLED"
    ) {
        return "CANCELLED";
    }

    if (
        backendStatus === "COMPLETED"
    ) {
        return "COMPLETED";
    }

    if (
        backendStatus === "LIVE"
    ) {
        return "LIVE";
    }

    /*
     * If backend does not send a status,
     * calculate it from start/end time.
     */
    const start = contest.startTime
        ? new Date(contest.startTime).getTime()
        : NaN;

    const end = contest.endTime
        ? new Date(contest.endTime).getTime()
        : NaN;

    const now = Date.now();

    if (
        Number.isFinite(start) &&
        Number.isFinite(end)
    ) {

        if (now >= start && now < end) {
            return "LIVE";
        }

        if (now >= end) {
            return "COMPLETED";
        }
    }

    return "UPCOMING";
};


// =========================================================
// FORMAT DATE
// =========================================================

const formatDate = (value) => {

    if (!value) {
        return "—";
    }

    const date = new Date(value);

    if (
        Number.isNaN(
            date.getTime()
        )
    ) {
        return "—";
    }

    return date.toLocaleDateString(
        undefined,
        {
            day: "2-digit",
            month: "short",
            year: "numeric",
        }
    );
};


// =========================================================
// FORMAT TIME
// =========================================================

const formatTime = (value) => {

    if (!value) {
        return "—";
    }

    const date = new Date(value);

    if (
        Number.isNaN(
            date.getTime()
        )
    ) {
        return "—";
    }

    return date.toLocaleTimeString(
        undefined,
        {
            hour: "2-digit",
            minute: "2-digit",
        }
    );
};


// =========================================================
// FORMAT DATE + TIME
// =========================================================

const formatDateTime = (value) => {

    if (!value) {
        return "—";
    }

    const date = new Date(value);

    if (
        Number.isNaN(
            date.getTime()
        )
    ) {
        return String(value);
    }

    return date.toLocaleString(
        undefined,
        {
            dateStyle: "medium",
            timeStyle: "short",
        }
    );
};


// =========================================================
// DURATION
// =========================================================

const getDuration = (
    startTime,
    endTime
) => {

    if (
        !startTime ||
        !endTime
    ) {
        return "—";
    }

    const start = new Date(
        startTime
    ).getTime();

    const end = new Date(
        endTime
    ).getTime();

    if (
        !Number.isFinite(start) ||
        !Number.isFinite(end) ||
        end <= start
    ) {
        return "—";
    }

    const totalMinutes = Math.floor(
        (end - start) / 60000
    );

    const hours = Math.floor(
        totalMinutes / 60
    );

    const minutes =
        totalMinutes % 60;

    if (hours === 0) {
        return `${minutes} min`;
    }

    if (minutes === 0) {
        return `${hours} hr`;
    }

    return `${hours} hr ${minutes} min`;
};


// =========================================================
// COUNTDOWN
// =========================================================

const formatCountdown = (
    milliseconds
) => {

    const totalSeconds = Math.max(
        0,
        Math.floor(
            milliseconds / 1000
        )
    );

    const days = Math.floor(
        totalSeconds / 86400
    );

    const hours = Math.floor(
        (
            totalSeconds % 86400
        ) / 3600
    );

    const minutes = Math.floor(
        (
            totalSeconds % 3600
        ) / 60
    );

    const seconds =
        totalSeconds % 60;

    if (days > 0) {

        return `${days}d ${String(
            hours
        ).padStart(2, "0")}h`;
    }

    if (hours > 0) {

        return `${String(
            hours
        ).padStart(2, "0")}:${String(
            minutes
        ).padStart(2, "0")}:${String(
            seconds
        ).padStart(2, "0")}`;
    }

    return `${String(
        minutes
    ).padStart(2, "0")}:${String(
        seconds
    ).padStart(2, "0")}`;
};



// =========================================================
// COUNTDOWN DATA
// =========================================================

const getCountdown = (contest) => {

    // Contest has not loaded yet
    if (!contest) {
        return null;
    }

    const status =
        getContestStatus(contest);

    const now = Date.now();


    // =====================================================
    // UPCOMING
    // =====================================================

    if (status === "UPCOMING") {

        if (!contest.startTime) {
            return null;
        }

        const start =
            new Date(
                contest.startTime
            ).getTime();

        if (!Number.isFinite(start)) {
            return null;
        }

        const difference =
            start - now;

        if (difference <= 0) {

            return {
                label: "STARTING",
                text: "Starting now",
            };
        }

        return {
            label: "STARTS IN",
            text:
                formatCountdown(
                    difference
                ),
        };
    }


    // =====================================================
    // LIVE
    // =====================================================

    if (status === "LIVE") {

        if (!contest.endTime) {
            return null;
        }

        const end =
            new Date(
                contest.endTime
            ).getTime();

        if (!Number.isFinite(end)) {
            return null;
        }

        const difference =
            end - now;

        if (difference <= 0) {

            return {
                label: "ENDING",
                text: "Ending now",
            };
        }

        return {
            label: "ENDS IN",
            text:
                formatCountdown(
                    difference
                ),
        };
    }


    // COMPLETED / CANCELLED
    return null;
};


// =========================================================
// PROBLEM NORMALIZATION
// =========================================================

const getProblemId = (problem) => {

    return (
        problem?.problemId ??
        problem?.problem?.id ??
        problem?.id ??
        null
    );
};


const getProblemTitle = (
    problem,
    index
) => {

    return (
        problem?.title ??
        problem?.problemTitle ??
        problem?.problem?.title ??
        (
            getProblemId(problem)
                ? `Problem #${getProblemId(problem)}`
                : `Problem ${index + 1}`
        )
    );
};


const getProblemDifficulty = (
    problem
) => {

    return (
        problem?.difficulty ??
        problem?.problemDifficulty ??
        problem?.problem?.difficulty ??
        "—"
    );
};


const getProblemPoints = (
    problem
) => {

    return (
        problem?.points ??
        100
    );
};


// =========================================================
// CONTEST DETAILS
// =========================================================

export default function ContestDetails() {

    const {
        id,
    } = useParams();

    const navigate =
        useNavigate();


    // =========================================================
    // STATE
    // =========================================================

    const [
        contest,
        setContest,
    ] = useState(null);

    const [
        loading,
        setLoading,
    ] = useState(true);

    const [
        registering,
        setRegistering,
    ] = useState(false);

    const [
        error,
        setError,
    ] = useState("");

    const [
        message,
        setMessage,
    ] = useState("");

    const [
        clock,
        setClock,
    ] = useState(
        Date.now()
    );


    // =========================================================
    // LIVE CLOCK
    // =========================================================

    useEffect(() => {

        const interval =
            window.setInterval(
                () => {

                    setClock(
                        Date.now()
                    );
                },
                1000
            );

        return () => {

            window.clearInterval(
                interval
            );
        };

    }, []);


    // =========================================================
    // LOAD CONTEST
    // =========================================================

    useEffect(() => {

        let mounted = true;

        const loadContest =
            async () => {

                try {

                    setLoading(true);
                    setError("");
                    setMessage("");

                    if (!id) {

                        throw new Error(
                            "Contest ID is missing."
                        );
                    }

                    const response =
                        await getContestById(
                            id
                        );

                    if (!mounted) {
                        return;
                    }

                    const data =
                        response?.data;

                    if (!data) {

                        setContest(null);

                        setError(
                            "Contest was not found."
                        );

                        return;
                    }

                    setContest(data);

                } catch (err) {

                    console.error(
                        "Unable to load contest:",
                        err
                    );

                    if (!mounted) {
                        return;
                    }

                    setContest(null);

                    setError(
                        getContestErrorMessage(
                            err,
                            "Unable to load contest."
                        )
                    );

                } finally {

                    if (mounted) {
                        setLoading(false);
                    }
                }
            };

        loadContest();

        return () => {

            mounted = false;
        };

    }, [id]);


    // =========================================================
    // REGISTER
    // =========================================================

    const handleRegister =
        async () => {

            if (
                !contest ||
                registering ||
                contest.registered
            ) {
                return;
            }

            try {

                setRegistering(true);
                setError("");
                setMessage("");

                const response =
                    await registerForContest(
                        contest.id
                    );

                const responseContest =
                    response?.data;

                setContest(
                    previous => {

                        if (!previous) {
                            return previous;
                        }

                        return {
                            ...previous,

                            ...(responseContest || {}),

                            registered: true,

                            participantCount:
                                responseContest?.participantCount ??
                                (
                                    Number(
                                        previous.participantCount
                                    ) || 0
                                ) + 1,
                        };
                    }
                );

                setMessage(
                    "You have successfully registered for this contest."
                );

            } catch (err) {

                console.error(
                    "Contest registration failed:",
                    err
                );

                setError(
                    getContestErrorMessage(
                        err,
                        "Unable to register for the contest."
                    )
                );

            } finally {

                setRegistering(false);
            }
        };


    // =========================================================
    // STATUS
    // =========================================================

    /*
     * clock is intentionally referenced here.
     * This makes the component recalculate the status/countdown
     * every second even when the backend does not provide a
     * continuously changing status.
     */
    const status = useMemo(
        () => {

            void clock;

            return getContestStatus(
                contest
            );
        },
        [
            contest,
            clock,
        ]
    );


    const statusClass =
        status === "LIVE"
            ? "live"
            : status === "COMPLETED"
                ? "completed"
                : status === "CANCELLED"
                    ? "cancelled"
                    : "upcoming";


    // =========================================================
    // COUNTDOWN
    // =========================================================

    const countdown =
        useMemo(
            () => {

                void clock;

                return getCountdown(
                    contest
                );
            },
            [
                contest,
                clock,
            ]
        );


    // =========================================================
    // PROBLEMS
    // =========================================================

    const problems =
        useMemo(
            () => {

                if (
                    !Array.isArray(
                        contest?.problems
                    )
                ) {
                    return [];
                }

                return [
                    ...contest.problems,
                ].sort(
                    (
                        first,
                        second
                    ) => {

                        const firstOrder =
                            first?.orderIndex ??
                            first?.order ??
                            0;

                        const secondOrder =
                            second?.orderIndex ??
                            second?.order ??
                            0;

                        return (
                            firstOrder -
                            secondOrder
                        );
                    }
                );

            },
            [
                contest,
            ]
        );


    // =========================================================
    // PARTICIPANT COUNT
    // =========================================================

    const participantCount =
        Number(
            contest?.participantCount
        ) || 0;


    // =========================================================
    // PROBLEM COUNT
    // =========================================================

    const problemCount =
        contest?.problemCount ??
        problems.length ??
        0;


    // =========================================================
    // LOADING
    // =========================================================

    if (loading) {

        return (

            <div className="app-shell">

                <Navbar />

                <main className="main-content">

                    <div className="content-container">

                        <div className="contest-details-loading">

                            <div className="contest-details-spinner" />

                            <strong>
                                Loading contest...
                            </strong>

                            <span>
                                Fetching contest details.
                            </span>

                        </div>

                    </div>

                </main>

            </div>
        );
    }


    // =========================================================
    // ERROR / NOT FOUND
    // =========================================================

    if (!contest) {

        return (

            <div className="app-shell">

                <Navbar />

                <main className="main-content">

                    <div className="content-container">

                        <div className="contest-details-empty">

                            <div className="contest-details-empty-icon">
                                !
                            </div>

                            <h2>
                                Unable to load contest
                            </h2>

                            <p>
                                {error ||
                                    "The requested contest could not be found."}
                            </p>

                            <button
                                type="button"
                                className="contest-details-secondary-button"
                                onClick={() =>
                                    navigate(
                                        "/contests"
                                    )
                                }
                            >
                                ← Back to contests
                            </button>

                        </div>

                    </div>

                </main>

            </div>
        );
    }


    // =========================================================
    // RENDER
    // =========================================================

    return (

        <div className="app-shell">

            <Navbar />


            <main className="main-content">

                <div className="content-container contest-details-page">


                    {/* =================================================
                        BREADCRUMBS
                    ================================================= */}

                    <div className="breadcrumbs">

                        <Link to="/contests">
                            Contests
                        </Link>

                        <span>
                            /
                        </span>

                        <span>
                            {contest.title}
                        </span>

                    </div>


                    {/* =================================================
                        HERO
                    ================================================= */}

                    <section className="contest-details-hero">

                        <div className="contest-details-header">

                            <div className="contest-details-heading">

                                <span className="eyebrow">
                                    CODEVIGNEXA CONTEST
                                </span>

                                <h1>
                                    {contest.title}
                                </h1>

                                <p>
                                    {contest.description ||
                                        "Participate in this coding contest and solve the selected problems."}
                                </p>

                            </div>


                            <span
                                className={`contest-details-status ${statusClass}`}
                            >

                                {status === "LIVE" && (
                                    <span className="live-dot" />
                                )}

                                {status}

                            </span>

                        </div>


                        {/* =================================================
                            COUNTDOWN
                        ================================================= */}

                        {countdown && (

                            <div
                                className={`contest-details-countdown ${
                                    status === "LIVE"
                                        ? "ending"
                                        : ""
                                }`}
                            >

                                <div>

                                    <span>
                                        {countdown.label}
                                    </span>

                                    <strong>
                                        {countdown.text}
                                    </strong>

                                </div>

                                <div className="countdown-clock-icon">
                                    ⏱
                                </div>

                            </div>
                        )}


                        {/* =================================================
                            STATS
                        ================================================= */}

                        <div className="contest-details-stats">

                            <div className="contest-details-stat">

                                <span>
                                    Problems
                                </span>

                                <strong>
                                    {problemCount}
                                </strong>

                                <small>
                                    Contest challenges
                                </small>

                            </div>


                            <div className="contest-details-stat">

                                <span>
                                    Participants
                                </span>

                                <strong>
                                    {participantCount}
                                </strong>

                                <small>
                                    Registered users
                                </small>

                            </div>


                            <div className="contest-details-stat">

                                <span>
                                    Duration
                                </span>

                                <strong>
                                    {getDuration(
                                        contest.startTime,
                                        contest.endTime
                                    )}
                                </strong>

                                <small>
                                    Total contest duration
                                </small>

                            </div>


                            <div className="contest-details-stat">

                                <span>
                                    Contest ID
                                </span>

                                <strong>
                                    #{contest.id}
                                </strong>

                                <small>
                                    CodeVignexa contest
                                </small>

                            </div>

                        </div>


                        {/* =================================================
                            SCHEDULE
                        ================================================= */}

                        <div className="contest-details-schedule">

                            <div>

                                <span>
                                    STARTS
                                </span>

                                <strong>
                                    {formatDate(
                                        contest.startTime
                                    )}
                                </strong>

                                <small>
                                    {formatTime(
                                        contest.startTime
                                    )}
                                </small>

                            </div>


                            <div className="schedule-line" />


                            <div>

                                <span>
                                    ENDS
                                </span>

                                <strong>
                                    {formatDate(
                                        contest.endTime
                                    )}
                                </strong>

                                <small>
                                    {formatTime(
                                        contest.endTime
                                    )}
                                </small>

                            </div>

                        </div>


                        {/* =================================================
                            SUCCESS
                        ================================================= */}

                        {message && (

                            <div className="contest-details-success">

                                <span>
                                    ✓
                                </span>

                                {message}

                            </div>
                        )}


                        {/* =================================================
                            ERROR
                        ================================================= */}

                        {error && (

                            <div className="alert error">
                                {error}
                            </div>
                        )}


                        {/* =================================================
                            ACTIONS
                        ================================================= */}

                        <div className="contest-details-actions">

                            <Link
                                to="/contests"
                                className="contest-details-secondary-button"
                            >
                                ← Back to contests
                            </Link>


                            {contest.registered ? (

                                <span className="contest-details-primary-button registered">

                                    ✓ Registered

                                </span>

                            ) : status === "COMPLETED" ? (

                                <button
                                    type="button"
                                    className="contest-details-secondary-button"
                                    disabled
                                >
                                    Registration closed
                                </button>

                            ) : status === "CANCELLED" ? (

                                <button
                                    type="button"
                                    className="contest-details-secondary-button"
                                    disabled
                                >
                                    Contest cancelled
                                </button>

                            ) : (

                                <button
                                    type="button"
                                    className="contest-details-primary-button"
                                    disabled={
                                        registering
                                    }
                                    onClick={
                                        handleRegister
                                    }
                                >

                                    {registering
                                        ? "Registering..."
                                        : status === "LIVE"
                                            ? "Join contest"
                                            : "Register for contest"}

                                </button>
                            )}

                        </div>

                    </section>


                    {/* =================================================
                        PROBLEMS
                    ================================================= */}

                    <section className="contest-details-panel">

                        <div className="contest-details-section-heading">

                            <div>

                                <span className="eyebrow">
                                    CONTEST PROBLEMS
                                </span>

                                <h2>
                                    Problems
                                </h2>

                            </div>


                            <span className="contest-details-count-chip">

                                {problems.length}

                                {" "}

                                {problems.length === 1
                                    ? "problem"
                                    : "problems"}

                            </span>

                        </div>


                        {problems.length === 0 ? (

                            <div className="contest-details-empty-box">

                                <div className="empty-box-icon">
                                    ◇
                                </div>

                                <strong>
                                    No problems yet
                                </strong>

                                <span>
                                    No problems have been added
                                    to this contest yet.
                                </span>

                            </div>

                        ) : (

                            <div className="contest-details-problem-list">

                                {problems.map(
                                    (
                                        problem,
                                        index
                                    ) => {

                                        const problemId =
                                            getProblemId(
                                                problem
                                            );

                                        const title =
                                            getProblemTitle(
                                                problem,
                                                index
                                            );

                                        const difficulty =
                                            getProblemDifficulty(
                                                problem
                                            );

                                        const points =
                                            getProblemPoints(
                                                problem
                                            );

                                        const orderIndex =
                                            problem?.orderIndex ??
                                            problem?.order ??
                                            index + 1;

                                        return (

                                            <div
    key={
        problem?.id ??
        problem?.problemId ??
        index
    }
    className="contest-details-problem-row"
    role="button"
    tabIndex={0}
    onClick={() => {

        const actualProblemId =
            problem?.problemId;

        if (!actualProblemId) {

            console.error(
                "Contest problem does not contain problemId:",
                problem
            );

            setError(
                "Unable to open this contest problem."
            );

            return;
        }

        navigate(
            `/contests/${contest.id}/submit/${actualProblemId}`
        );
    }}
    onKeyDown={(event) => {

        if (
            event.key === "Enter" ||
            event.key === " "
        ) {

            event.preventDefault();

            const actualProblemId =
                problem?.problemId;

            if (!actualProblemId) {
                return;
            }

            navigate(
                `/contests/${contest.id}/submit/${actualProblemId}`
            );
        }
    }}
>

                                                <div className="contest-problem-number">

                                                    {orderIndex}

                                                </div>


                                                <div className="contest-problem-content">

                                                    <strong>
                                                        {title}
                                                    </strong>


                                                    <div className="contest-problem-meta">

                                                        <span
                                                            className={`difficulty-${String(
                                                                difficulty
                                                            ).toLowerCase()}`}
                                                        >
                                                            {difficulty}
                                                        </span>

                                                        <span>
                                                            {points} points
                                                        </span>

                                                    </div>

                                                </div>


                                                <div className="contest-problem-arrow">
                                                    →
                                                </div>

                                            </div>
                                        );
                                    }
                                )}

                            </div>
                        )}

                    </section>


                    {/* =================================================
                        CONTEST INFORMATION
                    ================================================= */}

                    <section className="contest-details-panel">

                        <div className="contest-details-section-heading">

                            <div>

                                <span className="eyebrow">
                                    CONTEST INFORMATION
                                </span>

                                <h2>
                                    Schedule & Host
                                </h2>

                            </div>

                        </div>


                        <div className="contest-information-grid">

                            <div>

                                <span>
                                    Start time
                                </span>

                                <strong>
                                    {formatDateTime(
                                        contest.startTime
                                    )}
                                </strong>

                            </div>


                            <div>

                                <span>
                                    End time
                                </span>

                                <strong>
                                    {formatDateTime(
                                        contest.endTime
                                    )}
                                </strong>

                            </div>


                            <div>

                                <span>
                                    Duration
                                </span>

                                <strong>
                                    {getDuration(
                                        contest.startTime,
                                        contest.endTime
                                    )}
                                </strong>

                            </div>


                            <div>

                                <span>
                                    Hosted by
                                </span>

                                <strong>
                                    {contest.createdByUsername ||
                                        contest.createdBy?.username ||
                                        "CodeVignexa"}
                                </strong>

                            </div>

                        </div>

                    </section>

                </div>

            </main>


            {/* =====================================================
                PAGE STYLES
            ===================================================== */}

            <style>
                {`

                .contest-details-page {
                    padding-bottom: 50px;
                }


                /* ================================================
                   LOADING
                ================================================ */

                .contest-details-loading {
                    min-height: 420px;
                    display: flex;
                    flex-direction: column;
                    align-items: center;
                    justify-content: center;
                    gap: 8px;
                    border: 1px solid #e2e8f0;
                    border-radius: 20px;
                    background: #ffffff;
                    color: #64748b;
                }

                .contest-details-loading strong {
                    color: #0f172a;
                    font-size: 15px;
                }

                .contest-details-loading span {
                    font-size: 12px;
                }

                .contest-details-spinner {
                    width: 38px;
                    height: 38px;
                    margin-bottom: 8px;
                    border: 3px solid #dbeafe;
                    border-top-color: #2563eb;
                    border-radius: 50%;
                    animation: contestDetailsSpin 0.8s linear infinite;
                }

                @keyframes contestDetailsSpin {
                    to {
                        transform: rotate(360deg);
                    }
                }


                /* ================================================
                   EMPTY
                ================================================ */

                .contest-details-empty {
                    min-height: 400px;
                    display: flex;
                    flex-direction: column;
                    align-items: center;
                    justify-content: center;
                    text-align: center;
                    padding: 35px;
                    border: 1px solid #e2e8f0;
                    border-radius: 20px;
                    background: #ffffff;
                }

                .contest-details-empty-icon {
                    width: 62px;
                    height: 62px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    margin-bottom: 15px;
                    border-radius: 18px;
                    background: #eff6ff;
                    color: #2563eb;
                    font-size: 25px;
                    font-weight: 900;
                }

                .contest-details-empty h2 {
                    margin: 0 0 8px;
                    color: #0f172a;
                    font-size: 22px;
                }

                .contest-details-empty p {
                    max-width: 520px;
                    margin: 0 0 20px;
                    color: #64748b;
                    font-size: 13px;
                    line-height: 1.7;
                }


                /* ================================================
                   HERO
                ================================================ */

                .contest-details-hero {
                    padding: 30px;
                    border: 1px solid #e2e8f0;
                    border-radius: 20px;
                    background:
                        linear-gradient(
                            135deg,
                            #ffffff 0%,
                            #f8fbff 100%
                        );
                    box-shadow:
                        0 12px 35px
                        rgba(15,23,42,0.05);
                }

                .contest-details-header {
                    display: flex;
                    align-items: flex-start;
                    justify-content: space-between;
                    gap: 25px;
                }

                .contest-details-heading {
                    min-width: 0;
                }

                .contest-details-heading .eyebrow {
                    color: #2563eb;
                }

                .contest-details-heading h1 {
                    margin: 9px 0 10px;
                    color: #0f172a;
                    font-size: clamp(30px, 4vw, 48px);
                    line-height: 1.05;
                    letter-spacing: -0.04em;
                    font-weight: 900;
                }

                .contest-details-heading p {
                    max-width: 760px;
                    margin: 0;
                    color: #64748b;
                    font-size: 13px;
                    line-height: 1.75;
                }


                /* ================================================
                   STATUS
                ================================================ */

                .contest-details-status {
                    flex-shrink: 0;
                    display: inline-flex;
                    align-items: center;
                    gap: 8px;
                    padding: 8px 12px;
                    border-radius: 999px;
                    font-size: 10px;
                    font-weight: 850;
                    letter-spacing: 0.08em;
                }

                .contest-details-status.upcoming {
                    background: #eff6ff;
                    color: #2563eb;
                }

                .contest-details-status.live {
                    background: #fef2f2;
                    color: #dc2626;
                }

                .contest-details-status.completed {
                    background: #f1f5f9;
                    color: #64748b;
                }

                .contest-details-status.cancelled {
                    background: #fef2f2;
                    color: #b91c1c;
                }


                /* ================================================
                   LIVE DOT
                ================================================ */

                .live-dot {
                    width: 7px;
                    height: 7px;
                    display: inline-block;
                    border-radius: 50%;
                    background: #ef4444;
                    box-shadow:
                        0 0 0 4px
                        rgba(239,68,68,0.10);
                    animation:
                        contestLivePulse
                        1.5s
                        ease
                        infinite;
                }

                @keyframes contestLivePulse {

                    0%,
                    100% {
                        opacity: 1;
                    }

                    50% {
                        opacity: 0.45;
                    }
                }


                /* ================================================
                   COUNTDOWN
                ================================================ */

                .contest-details-countdown {
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    gap: 15px;
                    margin-top: 22px;
                    padding: 14px 16px;
                    border: 1px solid #dbeafe;
                    border-radius: 13px;
                    background: #eff6ff;
                }

                .contest-details-countdown.ending {
                    border-color: #fecaca;
                    background: #fef2f2;
                }

                .contest-details-countdown span {
                    display: block;
                    color: #64748b;
                    font-size: 9px;
                    font-weight: 850;
                    letter-spacing: 0.09em;
                }

                .contest-details-countdown strong {
                    display: block;
                    margin-top: 4px;
                    color: #1d4ed8;
                    font-size: 18px;
                    font-weight: 900;
                    font-variant-numeric: tabular-nums;
                }

                .contest-details-countdown.ending strong {
                    color: #dc2626;
                }

                .countdown-clock-icon {
                    font-size: 24px;
                }


                /* ================================================
                   STATS
                ================================================ */

                .contest-details-stats {
                    display: grid;
                    grid-template-columns:
                        repeat(4, minmax(0, 1fr));
                    gap: 10px;
                    margin-top: 20px;
                }

                .contest-details-stat {
                    min-width: 0;
                    padding: 15px;
                    border: 1px solid #e8edf4;
                    border-radius: 13px;
                    background: #ffffff;
                }

                .contest-details-stat span,
                .contest-details-stat small {
                    display: block;
                    color: #94a3b8;
                    font-size: 9px;
                    font-weight: 700;
                }

                .contest-details-stat strong {
                    display: block;
                    margin: 6px 0 3px;
                    color: #0f172a;
                    font-size: 21px;
                    font-weight: 850;
                }


                /* ================================================
                   SCHEDULE
                ================================================ */

                .contest-details-schedule {
                    display: grid;
                    grid-template-columns:
                        1fr
                        auto
                        1fr;
                    align-items: center;
                    gap: 18px;
                    margin-top: 12px;
                    padding: 15px;
                    border: 1px solid #eef2f7;
                    border-radius: 13px;
                    background: #fafcff;
                }

                .contest-details-schedule > div:not(.schedule-line) {
                    min-width: 0;
                }

                .contest-details-schedule span,
                .contest-details-schedule small {
                    display: block;
                    color: #94a3b8;
                    font-size: 9px;
                    font-weight: 700;
                }

                .contest-details-schedule strong {
                    display: block;
                    margin: 5px 0 2px;
                    color: #0f172a;
                    font-size: 13px;
                    font-weight: 850;
                }

                .schedule-line {
                    width: 1px;
                    height: 42px;
                    background: #e2e8f0;
                }


                /* ================================================
                   SUCCESS
                ================================================ */

                .contest-details-success {
                    display: flex;
                    align-items: center;
                    gap: 9px;
                    margin-top: 18px;
                    padding: 11px 14px;
                    border: 1px solid
                        rgba(34,197,94,0.2);
                    border-radius: 11px;
                    background:
                        rgba(34,197,94,0.08);
                    color: #166534;
                    font-size: 12px;
                    font-weight: 750;
                }

                .contest-details-success span {
                    display: flex;
                    width: 24px;
                    height: 24px;
                    align-items: center;
                    justify-content: center;
                    border-radius: 50%;
                    background:
                        rgba(34,197,94,0.14);
                }


                /* ================================================
                   ACTIONS
                ================================================ */

                .contest-details-actions {
                    display: flex;
                    align-items: center;
                    justify-content: flex-end;
                    gap: 9px;
                    margin-top: 22px;
                }

                .contest-details-secondary-button,
                .contest-details-primary-button {
                    display: inline-flex;
                    align-items: center;
                    justify-content: center;
                    min-height: 38px;
                    padding: 0 14px;
                    border-radius: 9px;
                    font-size: 11px;
                    font-weight: 800;
                    text-decoration: none;
                    transition: 0.18s ease;
                    cursor: pointer;
                    box-sizing: border-box;
                }

                .contest-details-secondary-button {
                    border: 1px solid #dbe4ef;
                    background: #ffffff;
                    color: #475569;
                }

                .contest-details-secondary-button:hover:not(:disabled) {
                    border-color: #bfdbfe;
                    background: #f8fbff;
                    color: #2563eb;
                }

                .contest-details-primary-button {
                    border: 1px solid #2563eb;
                    background: #2563eb;
                    color: #ffffff;
                }

                .contest-details-primary-button:hover:not(:disabled) {
                    border-color: #1d4ed8;
                    background: #1d4ed8;
                    transform: translateY(-1px);
                }

                .contest-details-primary-button.registered {
                    border-color: #16a34a;
                    background: #16a34a;
                }

                .contest-details-primary-button:disabled,
                .contest-details-secondary-button:disabled {
                    opacity: 0.55;
                    cursor: not-allowed;
                }


                /* ================================================
                   PANELS
                ================================================ */

                .contest-details-panel {
                    margin-top: 20px;
                    padding: 25px;
                    border: 1px solid #e2e8f0;
                    border-radius: 18px;
                    background: #ffffff;
                    box-shadow:
                        0 8px 25px
                        rgba(15,23,42,0.035);
                }

                .contest-details-section-heading {
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    gap: 15px;
                    margin-bottom: 18px;
                }

                .contest-details-section-heading .eyebrow {
                    color: #2563eb;
                }

                .contest-details-section-heading h2 {
                    margin: 5px 0 0;
                    color: #0f172a;
                    font-size: 22px;
                    letter-spacing: -0.025em;
                }

                .contest-details-count-chip {
                    padding: 7px 10px;
                    border-radius: 999px;
                    background: #f1f5f9;
                    color: #64748b;
                    font-size: 10px;
                    font-weight: 800;
                }


                /* ================================================
                   PROBLEMS
                ================================================ */

                .contest-details-problem-list {
                    display: flex;
                    flex-direction: column;
                    gap: 8px;
                }

                .contest-details-problem-row {
                    display: flex;
                    align-items: center;
                    gap: 13px;
                    padding: 14px;
                    border: 1px solid #eef2f7;
                    border-radius: 13px;
                    background: #fafcff;
                    transition: 0.18s ease;
                }

                .contest-details-problem-row:hover {
                    border-color: #bfdbfe;
                    background: #f8fbff;
                    transform: translateX(2px);
                }

                .contest-problem-number {
                    flex-shrink: 0;
                    width: 36px;
                    height: 36px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    border-radius: 10px;
                    background: #eff6ff;
                    color: #2563eb;
                    font-size: 12px;
                    font-weight: 850;
                }

                .contest-problem-content {
                    min-width: 0;
                    flex: 1;
                }

                .contest-problem-content strong {
                    display: block;
                    color: #0f172a;
                    font-size: 13px;
                    font-weight: 800;
                }

                .contest-problem-meta {
                    display: flex;
                    align-items: center;
                    flex-wrap: wrap;
                    gap: 8px;
                    margin-top: 4px;
                }

                .contest-problem-meta span {
                    color: #94a3b8;
                    font-size: 10px;
                    font-weight: 700;
                }

                .contest-problem-meta span + span::before {
                    content: "·";
                    margin-right: 8px;
                    color: #cbd5e1;
                }

                .contest-problem-arrow {
                    color: #94a3b8;
                    font-size: 18px;
                    font-weight: 700;
                }


                /* ================================================
                   EMPTY PROBLEM BOX
                ================================================ */

                .contest-details-empty-box {
                    min-height: 130px;
                    display: flex;
                    flex-direction: column;
                    align-items: center;
                    justify-content: center;
                    gap: 5px;
                    padding: 25px;
                    border: 1px dashed #dbe4ef;
                    border-radius: 13px;
                    background: #fafcff;
                    color: #64748b;
                    text-align: center;
                    font-size: 12px;
                }

                .empty-box-icon {
                    margin-bottom: 3px;
                    color: #94a3b8;
                    font-size: 22px;
                }

                .contest-details-empty-box strong {
                    color: #334155;
                    font-size: 12px;
                }

                .contest-details-empty-box span {
                    font-size: 11px;
                }


                /* ================================================
                   INFORMATION
                ================================================ */

                .contest-information-grid {
                    display: grid;
                    grid-template-columns:
                        repeat(4, minmax(0, 1fr));
                    gap: 10px;
                }

                .contest-information-grid > div {
                    min-width: 0;
                    padding: 14px;
                    border: 1px solid #eef2f7;
                    border-radius: 12px;
                    background: #fafcff;
                }

                .contest-information-grid span {
                    display: block;
                    color: #94a3b8;
                    font-size: 9px;
                    font-weight: 700;
                }

                .contest-information-grid strong {
                    display: block;
                    margin-top: 6px;
                    color: #334155;
                    font-size: 11px;
                    line-height: 1.5;
                    font-weight: 800;
                    word-break: break-word;
                }


                /* ================================================
                   RESPONSIVE
                ================================================ */

                @media (max-width: 900px) {

                    .contest-details-stats {
                        grid-template-columns:
                            repeat(2, 1fr);
                    }

                    .contest-information-grid {
                        grid-template-columns:
                            repeat(2, 1fr);
                    }
                }


                @media (max-width: 700px) {

                    .contest-details-hero,
                    .contest-details-panel {
                        padding: 20px;
                    }

                    .contest-details-header {
                        flex-direction: column;
                    }

                    .contest-details-heading h1 {
                        font-size: 34px;
                    }

                    .contest-details-actions {
                        justify-content: stretch;
                        flex-direction: column-reverse;
                    }

                    .contest-details-secondary-button,
                    .contest-details-primary-button {
                        width: 100%;
                    }

                    .contest-details-schedule {
                        grid-template-columns: 1fr;
                    }

                    .schedule-line {
                        width: 100%;
                        height: 1px;
                    }
                }


                @media (max-width: 500px) {

                    .contest-details-stats {
                        grid-template-columns: 1fr;
                    }

                    .contest-information-grid {
                        grid-template-columns: 1fr;
                    }

                    .contest-details-section-heading {
                        align-items: flex-start;
                        flex-direction: column;
                    }

                    .contest-details-problem-row {
                        padding: 11px;
                    }

                    .contest-problem-arrow {
                        display: none;
                    }

                    .contest-details-countdown strong {
                        font-size: 15px;
                    }
                }


                @media (prefers-reduced-motion: reduce) {

                    .contest-details-spinner,
                    .contest-details-status .live-dot {
                        animation: none !important;
                    }
                }

                .contest-details-problem-row {
    display: flex;
    align-items: center;
    gap: 13px;
    padding: 14px;

    border: 1px solid #eef2f7;
    border-radius: 13px;

    background: #fafcff;

    transition:
        border-color 0.18s ease,
        background 0.18s ease,
        transform 0.18s ease,
        box-shadow 0.18s ease;

    cursor: pointer;
}

.contest-details-problem-row:hover {
    border-color: #2563eb;

    background: #f8fbff;

    transform: translateX(3px);

    box-shadow:
        0 8px 22px
        rgba(37, 99, 235, 0.08);
}

.contest-details-problem-row:focus-visible {
    outline: 3px solid
        rgba(37, 99, 235, 0.18);

    outline-offset: 2px;
}

                `}
            </style>

        </div>
    );
}