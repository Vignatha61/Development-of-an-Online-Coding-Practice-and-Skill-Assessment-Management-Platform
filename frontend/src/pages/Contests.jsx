import {
    useCallback,
    useEffect,
    useMemo,
    useState,
} from "react";

import {
    Link,
} from "react-router-dom";

import Navbar from "../components/Navbar";

import {
    getUpcomingContests,
    getLiveContests,
    getCompletedContests,
    registerForContest,
    getContestErrorMessage,
} from "../services/contestService";


// =========================================================
// CONSTANTS
// =========================================================

const TABS = {
    UPCOMING: "upcoming",
    LIVE: "live",
    COMPLETED: "completed",
};


// =========================================================
// FORMAT DATE
// =========================================================

const formatDate = (value) => {

    if (!value) {
        return "—";
    }

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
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

    if (Number.isNaN(date.getTime())) {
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

    const start =
        new Date(startTime).getTime();

    const end =
        new Date(endTime).getTime();

    if (
        !Number.isFinite(start) ||
        !Number.isFinite(end) ||
        end <= start
    ) {
        return "—";
    }

    const totalMinutes =
        Math.floor(
            (end - start) / 60000
        );

    const hours =
        Math.floor(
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
// STATUS
// =========================================================

const normalizeStatus = (contest) => {

    const backendStatus =
        String(
            contest?.status || ""
        )
            .trim()
            .toUpperCase();

    if (
        backendStatus === "LIVE"
    ) {
        return "LIVE";
    }

    if (
        backendStatus === "COMPLETED"
    ) {
        return "COMPLETED";
    }

    if (
        backendStatus === "CANCELLED"
    ) {
        return "CANCELLED";
    }

    return "UPCOMING";
};


// =========================================================
// COUNTDOWN FORMAT
// =========================================================

const formatCountdown = (
    milliseconds
) => {

    const totalSeconds =
        Math.max(
            0,
            Math.floor(
                milliseconds / 1000
            )
        );

    const days =
        Math.floor(
            totalSeconds / 86400
        );

    const hours =
        Math.floor(
            (
                totalSeconds % 86400
            ) / 3600
        );

    const minutes =
        Math.floor(
            (
                totalSeconds % 3600
            ) / 60
        );

    const seconds =
        totalSeconds % 60;

    if (days > 0) {

        return `${days}d ${String(
            hours
        ).padStart(
            2,
            "0"
        )}h`;
    }

    if (hours > 0) {

        return `${String(
            hours
        ).padStart(
            2,
            "0"
        )}:${String(
            minutes
        ).padStart(
            2,
            "0"
        )}:${String(
            seconds
        ).padStart(
            2,
            "0"
        )}`;
    }

    return `${String(
        minutes
    ).padStart(
        2,
        "0"
    )}:${String(
        seconds
    ).padStart(
        2,
        "0"
    )}`;
};


// =========================================================
// COUNTDOWN
// =========================================================

const getCountdown = (
    contest
) => {

    const status =
        normalizeStatus(
            contest
        );

    const now =
        Date.now();

    if (
        status === "UPCOMING"
    ) {

        const start =
            new Date(
                contest.startTime
            ).getTime();

        if (
            !Number.isFinite(start)
        ) {
            return null;
        }

        const difference =
            start - now;

        if (
            difference <= 0
        ) {

            return {
                type: "STARTING",
                text: "Starting now",
            };
        }

        return {
            type: "STARTS",
            text:
                formatCountdown(
                    difference
                ),
        };
    }

    if (
        status === "LIVE"
    ) {

        const end =
            new Date(
                contest.endTime
            ).getTime();

        if (
            !Number.isFinite(end)
        ) {
            return null;
        }

        const difference =
            end - now;

        if (
            difference <= 0
        ) {

            return {
                type: "ENDING",
                text: "Ending now",
            };
        }

        return {
            type: "ENDS",
            text:
                formatCountdown(
                    difference
                ),
        };
    }

    return null;
};


// =========================================================
// TAB LABEL
// =========================================================

const getTabLabel = (
    tab
) => {

    if (
        tab === TABS.LIVE
    ) {
        return "Live";
    }

    if (
        tab === TABS.COMPLETED
    ) {
        return "Completed";
    }

    return "Upcoming";
};


// =========================================================
// EXTRACT RESPONSE
// =========================================================

const extractContestList = (
    response
) => {

    const data =
        response?.data;

    if (
        Array.isArray(data)
    ) {
        return data;
    }

    if (
        Array.isArray(
            data?.content
        )
    ) {
        return data.content;
    }

    return [];
};


// =========================================================
// CONTESTS PAGE
// =========================================================

export default function Contests() {

    const [
        activeTab,
        setActiveTab,
    ] = useState(
        TABS.UPCOMING
    );


    const [
        contests,
        setContests,
    ] = useState([]);


    const [
        loading,
        setLoading,
    ] = useState(true);


    const [
        registeringId,
        setRegisteringId,
    ] = useState(null);


    const [
        error,
        setError,
    ] = useState("");


    const [
        successMessage,
        setSuccessMessage,
    ] = useState("");


    const [
        clock,
        setClock,
    ] = useState(
        Date.now()
    );


    // =======================================================
    // CLOCK
    // =======================================================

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

        return () =>
            window.clearInterval(
                interval
            );

    }, []);


    // =======================================================
    // LOAD CONTESTS
    // =======================================================

    const loadContests =
        useCallback(
            async (
                tab
            ) => {

                try {

                    setLoading(true);

                    setError("");

                    let response;

                    switch (tab) {

                        case TABS.LIVE:

                            response =
                                await getLiveContests();

                            break;


                        case TABS.COMPLETED:

                            response =
                                await getCompletedContests();

                            break;


                        case TABS.UPCOMING:

                        default:

                            response =
                                await getUpcomingContests();

                            break;
                    }

                    setContests(
                        extractContestList(
                            response
                        )
                    );

                } catch (err) {

                    console.error(
                        "Unable to load contests:",
                        err
                    );

                    setContests([]);

                    setError(
                        getContestErrorMessage(
                            err,
                            "Unable to load contests."
                        )
                    );

                } finally {

                    setLoading(false);
                }

            },
            []
        );


    // =======================================================
    // LOAD WHEN TAB CHANGES
    // =======================================================

    useEffect(() => {

        loadContests(
            activeTab
        );

    }, [
        activeTab,
        loadContests,
    ]);


    // =======================================================
    // SORT
    // =======================================================

    const sortedContests =
        useMemo(
            () => {

                const copy = [
                    ...contests,
                ];

                if (
                    activeTab ===
                    TABS.COMPLETED
                ) {

                    return copy.sort(
                        (
                            first,
                            second
                        ) =>
                            new Date(
                                second.endTime
                            ).getTime() -
                            new Date(
                                first.endTime
                            ).getTime()
                    );
                }

                return copy.sort(
                    (
                        first,
                        second
                    ) =>
                        new Date(
                            first.startTime
                        ).getTime() -
                        new Date(
                            second.startTime
                        ).getTime()
                );

            },
            [
                contests,
                activeTab,
            ]
        );


    // =======================================================
    // REGISTER
    // =======================================================

    const handleRegister =
        async (
            contest
        ) => {

            if (
                !contest?.id ||
                registeringId !== null ||
                contest.registered
            ) {
                return;
            }

            try {

                setRegisteringId(
                    contest.id
                );

                setError("");

                setSuccessMessage("");

                const response =
                    await registerForContest(
                        contest.id
                    );

                const updatedContest =
                    response?.data;

                setContests(
                    previous =>
                        previous.map(
                            item =>
                                item.id ===
                                contest.id
                                    ? {
                                        ...item,
                                        ...(updatedContest || {}),
                                        registered:
                                            true,
                                    }
                                    : item
                        )
                );

                setSuccessMessage(
                    "You are registered for the contest."
                );

                window.setTimeout(
                    () => {
                        setSuccessMessage("");
                    },
                    3500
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

                setRegisteringId(
                    null
                );
            }
        };


    // =======================================================
    // HERO DATA
    // =======================================================

    const liveCount =
        activeTab === TABS.LIVE
            ? contests.length
            : "—";


    const tabDescription =
        activeTab === TABS.UPCOMING
            ? "Prepare ahead and reserve your place in the next challenge."
            : activeTab === TABS.LIVE
                ? "Jump into an active challenge and start solving."
                : "Review your contest performance. Completed contests show results only.";


    // =======================================================
    // RENDER
    // =======================================================

    return (

        <div className="app-shell">

            <Navbar />


            <main className="main-content">

                <div className="content-container contest-page">

                    {/* =================================================
                        HERO
                    ================================================= */}

                    <section className="contest-hero">

                        <div className="contest-hero-copy">

                            <span className="eyebrow">
                                CODEVIGNEXA
                            </span>


                            <h1>
                                Compete.
                                <br />
                                Solve.
                                <br />
                                Climb the ranks.
                            </h1>


                            <p>
                                Take part in timed coding contests,
                                challenge yourself against other
                                developers, and turn every accepted
                                solution into competitive progress.
                            </p>


                            <div className="contest-hero-stats">

                                <div>

                                    <strong>
                                        {liveCount}
                                    </strong>

                                    <span>
                                        Live now
                                    </span>

                                </div>


                                <div>

                                    <strong>
                                        {sortedContests.length}
                                    </strong>

                                    <span>
                                        {getTabLabel(
                                            activeTab
                                        )} contests
                                    </span>

                                </div>


                                <div>

                                    <strong>
                                        DSA
                                    </strong>

                                    <span>
                                        Challenge arena
                                    </span>

                                </div>

                            </div>

                        </div>


                        <div className="contest-hero-visual">

                            <div className="contest-orbit orbit-one" />

                            <div className="contest-orbit orbit-two" />

                            <div className="contest-orbit orbit-three" />


                            <div className="contest-core">

                                <span>
                                    CV
                                </span>

                            </div>

                        </div>

                    </section>


                    {/* =================================================
                        TABS
                    ================================================= */}

                    <div className="contest-toolbar">

                        <div className="contest-tabs">

                            <button
                                type="button"
                                className={
                                    activeTab ===
                                    TABS.UPCOMING
                                        ? "active"
                                        : ""
                                }
                                onClick={() =>
                                    setActiveTab(
                                        TABS.UPCOMING
                                    )
                                }
                            >
                                Upcoming
                            </button>


                            <button
                                type="button"
                                className={
                                    activeTab ===
                                    TABS.LIVE
                                        ? "active"
                                        : ""
                                }
                                onClick={() =>
                                    setActiveTab(
                                        TABS.LIVE
                                    )
                                }
                            >

                                <span className="live-dot" />

                                Live

                            </button>


                            <button
                                type="button"
                                className={
                                    activeTab ===
                                    TABS.COMPLETED
                                        ? "active"
                                        : ""
                                }
                                onClick={() =>
                                    setActiveTab(
                                        TABS.COMPLETED
                                    )
                                }
                            >
                                Completed
                            </button>

                        </div>


                        <p className="contest-tab-description">
                            {tabDescription}
                        </p>

                    </div>


                    {/* =================================================
                        SUCCESS
                    ================================================= */}

                    {successMessage && (

                        <div className="contest-success-message">

                            <span>
                                ✓
                            </span>

                            {successMessage}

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
                        LOADING
                    ================================================= */}

                    {loading ? (

                        <div className="contest-loading">

                            <div className="contest-spinner" />

                            <strong>
                                Loading contests...
                            </strong>

                            <span>
                                Fetching the latest contest schedule.
                            </span>

                        </div>

                    ) : sortedContests.length === 0 ? (

                        <div className="contest-empty">

                            <div className="contest-empty-icon">
                                ♛
                            </div>


                            <h2>
                                No{" "}
                                {getTabLabel(
                                    activeTab
                                ).toLowerCase()} contests
                            </h2>


                            <p>
                                {activeTab ===
                                TABS.UPCOMING
                                    ? "There are no scheduled contests yet. Check back soon for the next challenge."
                                    : activeTab ===
                                        TABS.LIVE
                                        ? "There are no contests running right now."
                                        : "Completed contests will appear here after they finish."}
                            </p>

                        </div>

                    ) : (

                        <div className="contest-grid-pro">

                            {sortedContests.map(
                                (
                                    contest,
                                    index
                                ) => {

                                    const status =
                                        normalizeStatus(
                                            contest
                                        );


                                    const countdown =
                                        getCountdown(
                                            contest
                                        );


                                    const isRegistering =
                                        registeringId ===
                                        contest.id;


                                    /*
                                     * IMPORTANT:
                                     *
                                     * Completed contests NEVER
                                     * navigate to the normal
                                     * contest/problem page.
                                     *
                                     * They use:
                                     *
                                     * /contests/{id}/results
                                     *
                                     * This route must contain
                                     * results-only UI.
                                     */

                                    const contestDetailsPath =
                                        `/contests/${contest.id}`;


                                    const contestResultsPath =
                                        `/contests/${contest.id}/results`;


                                    return (

                                        <article
                                            key={
                                                contest.id
                                            }
                                            className={`contest-card-pro contest-status-${status.toLowerCase()}`}
                                            style={{
                                                "--contest-index":
                                                    index,
                                            }}
                                        >

                                            {/* =================================
                                                TOP
                                            ================================= */}

                                            <div className="contest-card-top">

                                                <div
                                                    className={`contest-status-badge ${status.toLowerCase()}`}
                                                >

                                                    {status ===
                                                    "LIVE" ? (
                                                        <>
                                                            <span className="live-dot" />
                                                            LIVE
                                                        </>
                                                    ) : (
                                                        status
                                                    )}

                                                </div>


                                                <span className="contest-card-number">

                                                    #
                                                    {String(
                                                        contest.id
                                                    ).padStart(
                                                        2,
                                                        "0"
                                                    )}

                                                </span>

                                            </div>


                                            {/* =================================
                                                TITLE
                                            ================================= */}

                                            {status ===
                                            "COMPLETED" ? (

                                                <div className="contest-completed-title">

                                                    <h2>
                                                        {contest.title}
                                                    </h2>

                                                    <span>
                                                        Contest completed
                                                    </span>

                                                </div>

                                            ) : (

                                                <Link
                                                    to={
                                                        contestDetailsPath
                                                    }
                                                    className="contest-card-title-link"
                                                >

                                                    <h2>
                                                        {contest.title}
                                                    </h2>

                                                </Link>

                                            )}


                                            {/* =================================
                                                DESCRIPTION
                                            ================================= */}

                                            <p className="contest-card-description">

                                                {status ===
                                                "COMPLETED"
                                                    ? "The contest has ended. View your final performance, score, solved problems, and time taken."
                                                    : (
                                                        contest.description ||
                                                        "Competitive programming challenge."
                                                    )}

                                            </p>


                                            {/* =================================
                                                COUNTDOWN
                                            ================================= */}

                                            {countdown && (

                                                <div
                                                    className={`contest-countdown ${
                                                        countdown.type ===
                                                        "ENDS"
                                                            ? "ending"
                                                            : ""
                                                    }`}
                                                >

                                                    <span>
                                                        {countdown.type ===
                                                        "STARTS"
                                                            ? "STARTS IN"
                                                            : countdown.type ===
                                                                "ENDS"
                                                                ? "ENDS IN"
                                                                : "STATUS"}
                                                    </span>


                                                    <strong>
                                                        {countdown.text}
                                                    </strong>

                                                </div>

                                            )}


                                            {/* =================================
                                                SCHEDULE
                                            ================================= */}

                                            <div className="contest-schedule">

                                                <div className="contest-schedule-item">

                                                    <span>
                                                        Starts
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


                                                <div className="contest-schedule-divider" />


                                                <div className="contest-schedule-item">

                                                    <span>
                                                        Ends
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


                                            {/* =================================
                                                META
                                            ================================= */}

                                            <div className="contest-meta-grid">

                                                <div>

                                                    <span>
                                                        Problems
                                                    </span>

                                                    <strong>
                                                        {contest.problemCount ??
                                                            0}
                                                    </strong>

                                                </div>


                                                <div>

                                                    <span>
                                                        Participants
                                                    </span>

                                                    <strong>
                                                        {contest.participantCount ??
                                                            0}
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

                                            </div>


                                            {/* =================================
                                                COMPLETED RESULT PREVIEW
                                            ================================= */}

                                            {status ===
                                            "COMPLETED" && (

                                                <div className="completed-result-preview">

                                                    <div>

                                                        <span>
                                                            STATUS
                                                        </span>

                                                        <strong>
                                                            Finished
                                                        </strong>

                                                    </div>


                                                    <div>

                                                        <span>
                                                            RESULTS
                                                        </span>

                                                        <strong>
                                                            Ready
                                                        </strong>

                                                    </div>


                                                    <div>

                                                        <span>
                                                            ACCESS
                                                        </span>

                                                        <strong>
                                                            Results only
                                                        </strong>

                                                    </div>

                                                </div>

                                            )}


                                            {/* =================================
                                                FOOTER
                                            ================================= */}

                                            <div className="contest-card-footer">

                                                <div className="contest-created-by">

                                                    <span>
                                                        Hosted by
                                                    </span>

                                                    <strong>
                                                        {contest.createdByUsername ||
                                                            "CodeVignexa"}
                                                    </strong>

                                                </div>


                                                <div className="contest-card-actions">

                                                    {status ===
                                                    "COMPLETED" ? (

                                                        /*
                                                         * ONLY RESULT BUTTON
                                                         *
                                                         * This is intentionally
                                                         * NOT /contests/{id}
                                                         *
                                                         * so the user cannot
                                                         * enter the contest
                                                         * problem-solving page.
                                                         */

                                                        <Link
                                                            to={
                                                                contestResultsPath
                                                            }
                                                            className="contest-primary-button completed-results-button"
                                                        >

                                                            <span>
                                                                ✓
                                                            </span>

                                                            View results

                                                        </Link>

                                                    ) : (

                                                        <>

                                                            <Link
                                                                to={
                                                                    contestDetailsPath
                                                                }
                                                                className="contest-secondary-button"
                                                            >
                                                                Details
                                                            </Link>


                                                            {contest.registered ? (

                                                                <Link
                                                                    to={
                                                                        contestDetailsPath
                                                                    }
                                                                    className="contest-primary-button registered"
                                                                >
                                                                    ✓ Registered
                                                                </Link>

                                                            ) : (

                                                                <button
                                                                    type="button"
                                                                    className="contest-primary-button"
                                                                    disabled={
                                                                        status ===
                                                                            "CANCELLED" ||
                                                                        isRegistering
                                                                    }
                                                                    onClick={() =>
                                                                        handleRegister(
                                                                            contest
                                                                        )
                                                                    }
                                                                >

                                                                    {isRegistering
                                                                        ? "Joining..."
                                                                        : status ===
                                                                            "LIVE"
                                                                            ? "Join contest"
                                                                            : "Register"}

                                                                </button>

                                                            )}

                                                        </>

                                                    )}

                                                </div>

                                            </div>

                                        </article>

                                    );
                                }
                            )}

                        </div>

                    )}

                </div>

            </main>


            {/* =====================================================
                STYLES
            ===================================================== */}

                <style>
{`

/* =========================================================
   CONTEST PAGE
   ========================================================= */

.contest-page {
    --contest-bg: #ffffff;
    --contest-surface: #ffffff;
    --contest-surface-soft: #f8fafc;
    --contest-surface-hover: #f8fbff;

    --contest-border: #e2e8f0;
    --contest-border-soft: #eef2f7;

    --contest-text: #0f172a;
    --contest-text-secondary: #475569;
    --contest-text-muted: #64748b;
    --contest-text-light: #94a3b8;

    --contest-blue: #2563eb;
    --contest-blue-dark: #1d4ed8;
    --contest-blue-soft: #eff6ff;
    --contest-blue-border: #dbeafe;

    --contest-danger: #dc2626;
    --contest-danger-soft: #fef2f2;

    --contest-success: #166534;
    --contest-success-soft: #f0fdf4;

    --contest-shadow:
        0 8px 26px
        rgba(15, 23, 42, 0.05);

    padding-bottom: 50px;
}


/* =========================================================
   DARK MODE VARIABLES
   ========================================================= */

/*
   Supports:
   data-theme="dark"
   .dark
   .dark-mode
   body.dark
   body.dark-mode
*/

[data-theme="dark"] .contest-page,
.dark .contest-page,
.dark-mode .contest-page,
body.dark .contest-page,
body.dark-mode .contest-page {

    --contest-bg: #0b1120;

    --contest-surface: #111827;
    --contest-surface-soft: #172033;
    --contest-surface-hover: #182338;

    --contest-border: #263247;
    --contest-border-soft: #202c40;

    --contest-text: #f8fafc;
    --contest-text-secondary: #cbd5e1;
    --contest-text-muted: #94a3b8;
    --contest-text-light: #64748b;

    --contest-blue: #60a5fa;
    --contest-blue-dark: #3b82f6;
    --contest-blue-soft: rgba(37, 99, 235, 0.14);
    --contest-blue-border: rgba(96, 165, 250, 0.24);

    --contest-danger: #f87171;
    --contest-danger-soft: rgba(239, 68, 68, 0.12);

    --contest-success: #4ade80;
    --contest-success-soft: rgba(34, 197, 94, 0.12);

    --contest-shadow:
        0 12px 35px
        rgba(0, 0, 0, 0.30);
}


/* =========================================================
   HERO
   ========================================================= */

.contest-hero {

    position: relative;

    display: grid;

    grid-template-columns:
        minmax(0, 1.15fr)
        minmax(300px, 0.85fr);

    gap: 40px;

    min-height: 390px;

    margin-bottom: 30px;

    padding: 42px;

    overflow: hidden;

    border-radius: 24px;

    /*
       Hero intentionally stays dark in both themes.
    */
    background:
        linear-gradient(
            135deg,
            #0f172a 0%,
            #172554 54%,
            #1d4ed8 100%
        );

    color: #ffffff;

    box-shadow:
        0 24px 60px
        rgba(
            15,
            23,
            42,
            0.18
        );
}


.contest-hero::before {

    content: "";

    position: absolute;

    width: 420px;
    height: 420px;

    right: -120px;
    top: -160px;

    border-radius: 50%;

    border:
        1px solid
        rgba(
            255,
            255,
            255,
            0.09
        );

    pointer-events: none;
}


.contest-hero::after {

    content: "";

    position: absolute;

    width: 520px;
    height: 520px;

    right: -160px;
    bottom: -260px;

    border-radius: 50%;

    border:
        1px solid
        rgba(
            255,
            255,
            255,
            0.06
        );

    pointer-events: none;
}


.contest-hero-copy {

    position: relative;

    z-index: 2;

    max-width: 700px;
}


.contest-hero-copy .eyebrow {

    color:
        rgba(
            255,
            255,
            255,
            0.72
        );
}


.contest-hero-copy h1 {

    margin:
        12px 0 16px;

    font-size:
        clamp(
            38px,
            5vw,
            64px
        );

    line-height: 0.98;

    letter-spacing:
        -0.045em;

    font-weight: 900;

    color: #ffffff;
}


.contest-hero-copy p {

    max-width: 620px;

    margin: 0;

    color:
        rgba(
            255,
            255,
            255,
            0.72
        );

    font-size: 14px;

    line-height: 1.8;
}


.contest-hero-stats {

    display: grid;

    grid-template-columns:
        repeat(
            3,
            1fr
        );

    gap: 10px;

    max-width: 520px;

    margin-top: 30px;
}


.contest-hero-stats div {

    padding:
        14px 15px;

    border:
        1px solid
        rgba(
            255,
            255,
            255,
            0.12
        );

    border-radius: 14px;

    background:
        rgba(
            255,
            255,
            255,
            0.07
        );

    backdrop-filter:
        blur(8px);
}


.contest-hero-stats strong {

    display: block;

    color: #ffffff;

    font-size: 20px;

    font-weight: 850;
}


.contest-hero-stats span {

    display: block;

    margin-top: 3px;

    color:
        rgba(
            255,
            255,
            255,
            0.56
        );

    font-size: 10px;

    font-weight: 700;
}


/* =========================================================
   HERO VISUAL
   ========================================================= */

.contest-hero-visual {

    position: relative;

    min-height: 300px;

    display: flex;

    align-items: center;

    justify-content: center;
}


.contest-orbit {

    position: absolute;

    border-radius: 50%;

    border:
        1px solid
        rgba(
            255,
            255,
            255,
            0.12
        );

    animation:
        contestRotate
        16s
        linear
        infinite;
}


.orbit-one {

    width: 180px;
    height: 180px;
}


.orbit-two {

    width: 260px;
    height: 260px;

    animation-duration: 22s;

    animation-direction: reverse;
}


.orbit-three {

    width: 340px;
    height: 340px;

    animation-duration: 28s;
}


.contest-core {

    position: relative;

    z-index: 3;

    width: 120px;
    height: 120px;

    display: flex;

    flex-direction: column;

    align-items: center;

    justify-content: center;

    border-radius: 50%;

    background:
        linear-gradient(
            145deg,
            #2563eb,
            #60a5fa
        );

    box-shadow:
        0 15px 45px
        rgba(
            0,
            0,
            0,
            0.24
        ),
        inset 0 1px 0
        rgba(
            255,
            255,
            255,
            0.26
        );
}


.contest-core span {

    font-size: 32px;

    line-height: 1;

    font-weight: 900;

    letter-spacing:
        -0.05em;

    color: #ffffff;
}


@keyframes contestRotate {

    from {
        transform:
            rotate(0deg);
    }

    to {
        transform:
            rotate(360deg);
    }

}


/* =========================================================
   TOOLBAR
   ========================================================= */

.contest-toolbar {

    display: flex;

    align-items: center;

    justify-content: space-between;

    gap: 20px;

    margin-bottom: 22px;
}


.contest-tabs {

    display: inline-flex;

    align-items: center;

    gap: 5px;

    padding: 5px;

    border:
        1px solid
        var(--contest-border);

    border-radius: 12px;

    background:
        var(--contest-surface-soft);

    transition:
        background 0.2s ease,
        border-color 0.2s ease;
}


.contest-tabs button {

    display: inline-flex;

    align-items: center;

    gap: 7px;

    border: 0;

    border-radius: 9px;

    background: transparent;

    color:
        var(--contest-text-muted);

    padding:
        9px 14px;

    font-size: 12px;

    font-weight: 800;

    cursor: pointer;

    transition:
        color 0.18s ease,
        background 0.18s ease,
        box-shadow 0.18s ease;
}


.contest-tabs button:hover {

    color:
        var(--contest-text);
}


.contest-tabs button.active {

    background:
        var(--contest-surface);

    color:
        var(--contest-text);

    box-shadow:
        0 3px 12px
        rgba(
            15,
            23,
            42,
            0.08
        );
}


[data-theme="dark"] .contest-tabs button.active,
.dark .contest-tabs button.active,
.dark-mode .contest-tabs button.active,
body.dark .contest-tabs button.active,
body.dark-mode .contest-tabs button.active {

    box-shadow:
        0 4px 14px
        rgba(
            0,
            0,
            0,
            0.25
        );
}


.contest-tab-description {

    margin: 0;

    color:
        var(--contest-text-muted);

    font-size: 12px;

    font-weight: 600;
}


/* =========================================================
   LIVE
   ========================================================= */

.live-dot {

    width: 7px;
    height: 7px;

    display: inline-block;

    border-radius: 50%;

    background: #ef4444;

    box-shadow:
        0 0 0 4px
        rgba(
            239,
            68,
            68,
            0.10
        );

    animation:
        livePulse
        1.5s
        ease
        infinite;
}


@keyframes livePulse {

    0%,
    100% {
        opacity: 1;
    }

    50% {
        opacity: 0.45;
    }

}


/* =========================================================
   SUCCESS MESSAGE
   ========================================================= */

.contest-success-message {

    display: flex;

    align-items: center;

    gap: 9px;

    margin-bottom: 18px;

    padding:
        11px 14px;

    border:
        1px solid
        rgba(
            34,
            197,
            94,
            0.2
        );

    border-radius: 11px;

    background:
        var(--contest-success-soft);

    color:
        var(--contest-success);

    font-size: 12px;

    font-weight: 750;
}


.contest-success-message span {

    display: flex;

    width: 24px;
    height: 24px;

    align-items: center;

    justify-content: center;

    flex-shrink: 0;

    border-radius: 50%;

    background:
        rgba(
            34,
            197,
            94,
            0.14
        );
}


/* =========================================================
   LOADING
   ========================================================= */

.contest-loading {

    min-height: 300px;

    display: flex;

    flex-direction: column;

    align-items: center;

    justify-content: center;

    gap: 7px;

    border:
        1px solid
        var(--contest-border);

    border-radius: 18px;

    background:
        var(--contest-surface);

    color:
        var(--contest-text-muted);

    box-shadow:
        var(--contest-shadow);
}


.contest-loading strong {

    color:
        var(--contest-text);

    font-size: 14px;
}


.contest-loading span {

    font-size: 11px;
}


.contest-spinner {

    width: 34px;
    height: 34px;

    margin-bottom: 7px;

    border:
        3px solid
        var(--contest-blue-border);

    border-top-color:
        var(--contest-blue);

    border-radius: 50%;

    animation:
        contestSpin
        0.8s
        linear
        infinite;
}


@keyframes contestSpin {

    to {
        transform:
            rotate(360deg);
    }

}


/* =========================================================
   EMPTY
   ========================================================= */

.contest-empty {

    min-height: 320px;

    display: flex;

    flex-direction: column;

    align-items: center;

    justify-content: center;

    text-align: center;

    padding: 30px;

    border:
        1px solid
        var(--contest-border);

    border-radius: 18px;

    background:
        var(--contest-surface);

    box-shadow:
        var(--contest-shadow);
}


.contest-empty-icon {

    width: 64px;
    height: 64px;

    display: flex;

    align-items: center;

    justify-content: center;

    margin-bottom: 14px;

    border-radius: 18px;

    background:
        var(--contest-blue-soft);

    color:
        var(--contest-blue);

    font-size: 27px;
}


.contest-empty h2 {

    margin:
        0 0 7px;

    color:
        var(--contest-text);

    font-size: 20px;
}


.contest-empty p {

    max-width: 480px;

    margin: 0;

    color:
        var(--contest-text-muted);

    font-size: 12px;

    line-height: 1.7;
}


/* =========================================================
   GRID
   ========================================================= */

.contest-grid-pro {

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
}


/* =========================================================
   CARD
   ========================================================= */

.contest-card-pro {

    position: relative;

    display: flex;

    flex-direction: column;

    min-width: 0;

    padding: 23px;

    border:
        1px solid
        var(--contest-border);

    border-radius: 18px;

    background:
        var(--contest-surface);

    box-shadow:
        var(--contest-shadow);

    overflow: hidden;

    animation:
        contestCardAppear
        0.45s
        ease
        both;

    animation-delay:
        calc(
            var(--contest-index)
            * 70ms
        );

    transition:
        transform 0.2s ease,
        box-shadow 0.2s ease,
        border-color 0.2s ease,
        background 0.2s ease;
}


.contest-card-pro::before {

    content: "";

    position: absolute;

    left: 0;
    top: 0;
    right: 0;

    height: 3px;

    background:
        #2563eb;
}


.contest-card-pro:hover {

    transform:
        translateY(-4px);

    border-color:
        var(--contest-blue-border);

    box-shadow:
        0 16px 36px
        rgba(
            15,
            23,
            42,
            0.09
        );
}


[data-theme="dark"] .contest-card-pro:hover,
.dark .contest-card-pro:hover,
.dark-mode .contest-card-pro:hover,
body.dark .contest-card-pro:hover,
body.dark-mode .contest-card-pro:hover {

    box-shadow:
        0 18px 40px
        rgba(
            0,
            0,
            0,
            0.34
        );
}


.contest-status-live::before {

    background: #ef4444;
}


.contest-status-completed::before {

    background: #64748b;
}


@keyframes contestCardAppear {

    from {

        opacity: 0;

        transform:
            translateY(12px);
    }

    to {

        opacity: 1;

        transform:
            translateY(0);
    }

}


/* =========================================================
   CARD TOP
   ========================================================= */

.contest-card-top {

    display: flex;

    align-items: center;

    justify-content: space-between;

    gap: 12px;
}


.contest-status-badge {

    display: inline-flex;

    align-items: center;

    gap: 7px;

    padding:
        5px 9px;

    border-radius: 999px;

    font-size: 9px;

    font-weight: 850;

    letter-spacing:
        0.07em;
}


.contest-status-badge.upcoming {

    background:
        var(--contest-blue-soft);

    color:
        var(--contest-blue);
}


.contest-status-badge.live {

    background:
        var(--contest-danger-soft);

    color:
        var(--contest-danger);
}


.contest-status-badge.completed {

    background:
        rgba(
            100,
            116,
            139,
            0.12
        );

    color:
        var(--contest-text-secondary);
}


.contest-status-badge.cancelled {

    background:
        var(--contest-danger-soft);

    color:
        var(--contest-danger);
}


.contest-card-number {

    color:
        var(--contest-text-light);

    font-size: 10px;

    font-weight: 800;
}


/* =========================================================
   TITLE
   ========================================================= */

.contest-card-title-link {

    text-decoration: none;

    color: inherit;
}


.contest-card-title-link h2,
.contest-completed-title h2 {

    margin:
        18px 0 8px;

    color:
        var(--contest-text);

    font-size: 20px;

    line-height: 1.25;

    font-weight: 850;

    letter-spacing:
        -0.02em;

    transition:
        color 0.18s ease;
}


.contest-card-title-link:hover h2 {

    color:
        var(--contest-blue);
}


.contest-completed-title span {

    display: inline-flex;

    margin-bottom: 4px;

    padding:
        4px 8px;

    border-radius: 999px;

    background:
        rgba(
            100,
            116,
            139,
            0.12
        );

    color:
        var(--contest-text-muted);

    font-size: 9px;

    font-weight: 800;
}


/* =========================================================
   DESCRIPTION
   ========================================================= */

.contest-card-description {

    display: -webkit-box;

    -webkit-line-clamp: 2;

    -webkit-box-orient: vertical;

    overflow: hidden;

    min-height: 39px;

    margin: 0;

    color:
        var(--contest-text-muted);

    font-size: 12px;

    line-height: 1.65;
}


/* =========================================================
   COUNTDOWN
   ========================================================= */

.contest-countdown {

    display: flex;

    align-items: center;

    justify-content: space-between;

    gap: 10px;

    margin:
        18px 0 16px;

    padding:
        11px 13px;

    border:
        1px solid
        var(--contest-blue-border);

    border-radius: 11px;

    background:
        var(--contest-blue-soft);
}


.contest-countdown.ending {

    border-color:
        rgba(
            248,
            113,
            113,
            0.30
        );

    background:
        var(--contest-danger-soft);
}


.contest-countdown span {

    color:
        var(--contest-text-muted);

    font-size: 9px;

    font-weight: 850;

    letter-spacing:
        0.08em;
}


.contest-countdown strong {

    color:
        var(--contest-blue-dark);

    font-size: 14px;

    font-weight: 850;

    font-variant-numeric:
        tabular-nums;
}


.contest-countdown.ending strong {

    color:
        var(--contest-danger);
}


/* =========================================================
   SCHEDULE
   ========================================================= */

.contest-schedule {

    display: grid;

    grid-template-columns:
        1fr auto 1fr;

    align-items: center;

    gap: 13px;

    margin-top: 17px;

    padding: 14px;

    border:
        1px solid
        var(--contest-border-soft);

    border-radius: 13px;

    background:
        var(--contest-surface-soft);
}


.contest-schedule-item span,
.contest-schedule-item small {

    display: block;

    color:
        var(--contest-text-light);

    font-size: 9px;

    font-weight: 700;
}


.contest-schedule-item strong {

    display: block;

    margin:
        4px 0 2px;

    color:
        var(--contest-text);

    font-size: 12px;

    font-weight: 800;
}


.contest-schedule-divider {

    width: 1px;

    height: 40px;

    background:
        var(--contest-border);
}


/* =========================================================
   META
   ========================================================= */

.contest-meta-grid {

    display: grid;

    grid-template-columns:
        repeat(
            3,
            1fr
        );

    gap: 8px;

    margin-top: 14px;
}


.contest-meta-grid div {

    padding: 11px;

    border:
        1px solid
        var(--contest-border-soft);

    border-radius: 11px;

    background:
        var(--contest-surface);
}


.contest-meta-grid span {

    display: block;

    color:
        var(--contest-text-light);

    font-size: 9px;

    font-weight: 700;
}


.contest-meta-grid strong {

    display: block;

    margin-top: 4px;

    color:
        var(--contest-text);

    font-size: 12px;

    font-weight: 850;
}


/* =========================================================
   COMPLETED RESULT PREVIEW
   ========================================================= */

.completed-result-preview {

    display: grid;

    grid-template-columns:
        repeat(
            3,
            1fr
        );

    gap: 8px;

    margin-top: 14px;

    padding: 10px;

    border:
        1px solid
        var(--contest-blue-border);

    border-radius: 13px;

    background:
        linear-gradient(
            135deg,
            var(--contest-surface-soft),
            var(--contest-blue-soft)
        );
}


.completed-result-preview div {

    padding: 9px;

    border:
        1px solid
        rgba(
            37,
            99,
            235,
            0.10
        );

    border-radius: 9px;

    background:
        var(--contest-surface);
}


.completed-result-preview span {

    display: block;

    color:
        var(--contest-text-light);

    font-size: 8px;

    font-weight: 850;

    letter-spacing:
        0.06em;
}


.completed-result-preview strong {

    display: block;

    margin-top: 4px;

    color:
        var(--contest-blue-dark);

    font-size: 10px;

    font-weight: 850;
}


/* =========================================================
   FOOTER
   ========================================================= */

.contest-card-footer {

    display: flex;

    align-items: flex-end;

    justify-content: space-between;

    gap: 14px;

    margin-top: auto;

    padding-top: 19px;
}


.contest-created-by span {

    display: block;

    color:
        var(--contest-text-light);

    font-size: 9px;

    font-weight: 700;
}


.contest-created-by strong {

    display: block;

    margin-top: 3px;

    color:
        var(--contest-text-secondary);

    font-size: 11px;

    font-weight: 800;
}


.contest-card-actions {

    display: flex;

    align-items: center;

    gap: 7px;
}


/* =========================================================
   BUTTONS
   ========================================================= */

.contest-secondary-button,
.contest-primary-button {

    display: inline-flex;

    align-items: center;

    justify-content: center;

    gap: 6px;

    min-height: 35px;

    padding:
        0 12px;

    border-radius: 9px;

    font-size: 10px;

    font-weight: 800;

    text-decoration: none;

    transition:
        0.18s ease;

    cursor: pointer;
}


.contest-secondary-button {

    border:
        1px solid
        var(--contest-border);

    background:
        var(--contest-surface);

    color:
        var(--contest-text-secondary);
}


.contest-secondary-button:hover {

    border-color:
        var(--contest-blue-border);

    color:
        var(--contest-blue);

    background:
        var(--contest-surface-hover);
}


.contest-primary-button {

    border:
        1px solid
        #2563eb;

    background:
        #2563eb;

    color:
        #ffffff;
}


.contest-primary-button:hover:not(
    :disabled
) {

    background:
        #1d4ed8;

    border-color:
        #1d4ed8;

    transform:
        translateY(-1px);
}


.contest-primary-button.registered {

    border-color:
        #16a34a;

    background:
        #16a34a;
}


.completed-results-button {

    min-width: 125px;

    border-color:
        #0f172a;

    background:
        #0f172a;
}


.completed-results-button:hover {

    border-color:
        #020617;

    background:
        #020617;
}


.contest-primary-button:disabled {

    opacity: 0.6;

    cursor: not-allowed;
}


/* =========================================================
   DARK MODE - EXTRA CARD DEPTH
   ========================================================= */

[data-theme="dark"] .contest-card-pro,
.dark .contest-card-pro,
.dark-mode .contest-card-pro,
body.dark .contest-card-pro,
body.dark-mode .contest-card-pro {

    box-shadow:
        0 10px 30px
        rgba(
            0,
            0,
            0,
            0.24
        );
}


[data-theme="dark"] .contest-meta-grid div,
.dark .contest-meta-grid div,
.dark-mode .contest-meta-grid div,
body.dark .contest-meta-grid div,
body.dark-mode .contest-meta-grid div {

    background:
        var(--contest-surface-soft);
}


[data-theme="dark"] .contest-secondary-button,
.dark .contest-secondary-button,
.dark-mode .contest-secondary-button,
body.dark .contest-secondary-button,
body.dark-mode .contest-secondary-button {

    background:
        #151f31;
}


[data-theme="dark"] .contest-secondary-button:hover,
.dark .contest-secondary-button:hover,
.dark-mode .contest-secondary-button:hover,
body.dark .contest-secondary-button:hover,
body.dark-mode .contest-secondary-button:hover {

    background:
        #1a2940;
}


/* =========================================================
   RESPONSIVE
   ========================================================= */

@media (max-width: 1000px) {

    .contest-hero {

        grid-template-columns: 1fr;
    }


    .contest-hero-visual {

        min-height: 250px;
    }


    .contest-grid-pro {

        grid-template-columns: 1fr;
    }

}


@media (max-width: 700px) {

    .contest-hero {

        padding: 28px;

        border-radius: 19px;
    }


    .contest-hero-copy h1 {

        font-size: 42px;
    }


    .contest-hero-stats {

        grid-template-columns: 1fr;
    }


    .contest-toolbar {

        flex-direction: column;

        align-items: flex-start;
    }


    .contest-tabs {

        width: 100%;
    }


    .contest-tabs button {

        flex: 1;

        justify-content: center;
    }


    .contest-card-footer {

        align-items: stretch;

        flex-direction: column;
    }


    .contest-card-actions {

        width: 100%;
    }


    .contest-secondary-button,
    .contest-primary-button {

        flex: 1;
    }


    .contest-schedule {

        grid-template-columns: 1fr;
    }


    .contest-schedule-divider {

        width: 100%;

        height: 1px;
    }


    .completed-result-preview {

        grid-template-columns: 1fr;
    }

}


@media (max-width: 460px) {

    .contest-hero-copy h1 {

        font-size: 36px;
    }


    .contest-hero-visual {

        min-height: 200px;
    }


    .orbit-three {

        width: 260px;
        height: 260px;
    }


    .orbit-two {

        width: 205px;
        height: 205px;
    }


    .orbit-one {

        width: 145px;
        height: 145px;
    }


    .contest-core {

        width: 94px;
        height: 94px;
    }


    .contest-core span {

        font-size: 26px;
    }


    .contest-meta-grid {

        grid-template-columns: 1fr;
    }

}


/* =========================================================
   REDUCED MOTION
   ========================================================= */

@media (
    prefers-reduced-motion: reduce
) {

    .contest-orbit,
    .contest-spinner,
    .contest-card-pro,
    .live-dot {

        animation: none !important;
    }

}

`}
</style>

        </div>
    );
}