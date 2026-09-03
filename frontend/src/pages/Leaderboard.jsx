import {
    useEffect,
    useMemo,
    useState,
} from "react";

import Navbar from "../components/Navbar";

import {
    getCurrentUser,
} from "../services/userService";

import {
    getGlobalLeaderboard,
    getWeeklyLeaderboard,
    getLanguageLeaderboard,
} from "../services/leaderboardService";


// =========================================================
// CONSTANTS
// =========================================================

const LANGUAGE_OPTIONS = [
    {
        value: "java",
        label: "Java",
    },
    {
        value: "python",
        label: "Python",
    },
    {
        value: "cpp",
        label: "C++",
    },
    {
        value: "javascript",
        label: "JavaScript",
    },
];


// =========================================================
// LANGUAGE LABEL
// =========================================================

const getLanguageLabel =
    (
        value
    ) => {

        if (
            !value
        ) {

            return "—";

        }


        const normalized =
            String(
                value
            )
                .trim()
                .toLowerCase();


        switch (
            normalized
        ) {

            case "java":
                return "Java";

            case "python":
            case "python3":
            case "py":
                return "Python";

            case "cpp":
            case "c++":
                return "C++";

            case "javascript":
            case "js":
            case "node":
            case "nodejs":
                return "JavaScript";

            default:
                return value;

        }

    };


// =========================================================
// FORMAT SCORE
// =========================================================

const formatScore =
    (
        value
    ) => {

        const number =
            Number(
                value
            );


        if (
            Number.isNaN(
                number
            )
        ) {

            return "0";

        }


        return number.toLocaleString();

    };


// =========================================================
// FORMAT ACCEPTANCE
// =========================================================

const formatAcceptance =
    (
        value
    ) => {

        const number =
            Number(
                value
            );


        if (
            Number.isNaN(
                number
            )
        ) {

            return "0.0%";

        }


        return `${number.toFixed(1)}%`;

    };


// =========================================================
// FORMAT TIME
// =========================================================

const formatExecutionTime =
    (
        value
    ) => {

        if (
            value ===
            null ||
            value ===
            undefined ||
            value ===
            ""
        ) {

            return "—";

        }


        const number =
            Number(
                value
            );


        if (
            Number.isNaN(
                number
            )
        ) {

            return "—";

        }


        return `${number.toLocaleString()} ms`;

    };


// =========================================================
// GET RANK
// =========================================================

const getRank =
    (
        entry,
        index
    ) => {

        const backendRank =
            Number(
                entry?.rank
            );


        if (
            Number.isFinite(
                backendRank
            ) &&
            backendRank >
            0
        ) {

            return backendRank;

        }


        return index + 1;

    };


// =========================================================
// RANK CLASS
// =========================================================

const getRankClass =
    (
        rank
    ) => {

        if (
            rank ===
            1
        ) {

            return "rank-first";

        }


        if (
            rank ===
            2
        ) {

            return "rank-second";

        }


        if (
            rank ===
            3
        ) {

            return "rank-third";

        }


        return "";

    };


// =========================================================
// RANK ICON
// =========================================================

const getRankIcon =
    (
        rank
    ) => {

        if (
            rank ===
            1
        ) {

            return "🥇";

        }


        if (
            rank ===
            2
        ) {

            return "🥈";

        }


        if (
            rank ===
            3
        ) {

            return "🥉";

        }


        return `#${rank}`;

    };


// =========================================================
// PODIUM
// =========================================================

function LeaderboardPodium({
    leaderboard,
}) {

    const podium =
        [
            leaderboard[1],
            leaderboard[0],
            leaderboard[2],
        ]
            .filter(Boolean);


    if (
        podium.length ===
        0
    ) {

        return null;

    }


    return (

        <div
            className="leaderboard-podium"
        >

            {
                podium.map(
                    (
                        entry,
                        visualIndex
                    ) => {

                        const originalRank =
                            entry?.rank ||
                            (
                                entry ===
                                leaderboard[0]
                                    ? 1
                                    : entry ===
                                      leaderboard[1]
                                        ? 2
                                        : 3
                            );


                        const rank =
                            Number(
                                originalRank
                            ) ||
                            (
                                visualIndex +
                                1
                            );


                        const username =
                            entry?.username ||
                            "Unknown user";


                        const initials =
                            username
                                .charAt(
                                    0
                                )
                                .toUpperCase();


                        return (

                            <div
                                key={`${username}-${rank}`}
                                className={`podium-card ${getRankClass(
                                    rank
                                )}`}
                            >

                                <div
                                    className="podium-rank-icon"
                                >
                                    {
                                        getRankIcon(
                                            rank
                                        )
                                    }
                                </div>


                                <div
                                    className="podium-avatar"
                                >
                                    {initials}
                                </div>


                                <strong
                                    className="podium-username"
                                >
                                    {username}
                                </strong>


                                <div
                                    className="podium-score"
                                >
                                    {formatScore(
                                        entry?.totalScore
                                    )}{" "}
                                    <span>
                                        pts
                                    </span>
                                </div>


                                <div
                                    className="podium-meta"
                                >
                                    <span>
                                        {
                                            entry?.problemsSolved ??
                                            0
                                        }{" "}
                                        solved
                                    </span>

                                    <span>
                                        {formatAcceptance(
                                            entry?.acceptanceRate
                                        )}
                                    </span>
                                </div>


                                <div
                                    className="podium-platform"
                                >
                                    #{rank}
                                </div>

                            </div>

                        );

                    }
                )
            }

        </div>

    );

}


// =========================================================
// LEADERBOARD
// =========================================================

export default function Leaderboard() {

    // =====================================================
    // STATE
    // =====================================================

    const [
        leaderboard,
        setLeaderboard,
    ] = useState([]);


    const [
        activeTab,
        setActiveTab,
    ] = useState(
        "global"
    );


    const [
        language,
        setLanguage,
    ] = useState(
        "java"
    );


    const [
        currentUser,
        setCurrentUser,
    ] = useState(
        null
    );


    const [
        loading,
        setLoading,
    ] = useState(
        true
    );


    const [
        userLoading,
        setUserLoading,
    ] = useState(
        true
    );


    const [
        error,
        setError,
    ] = useState(
        ""
    );


    // =====================================================
    // CURRENT USER
    // =====================================================

    useEffect(
        () => {

            let active =
                true;


            const loadUser =
                async () => {

                    try {

                        setUserLoading(
                            true
                        );


                        const response =
                            await getCurrentUser();


                        if (
                            !active
                        ) {

                            return;

                        }


                        setCurrentUser(
                            response?.data ||
                            null
                        );

                    } catch (
                        error
                    ) {

                        console.error(
                            "Unable to load current user:",
                            error
                        );

                    } finally {

                        if (
                            active
                        ) {

                            setUserLoading(
                                false
                            );

                        }

                    }

                };


            loadUser();


            return () => {

                active =
                    false;

            };

        },
        []
    );


    // =====================================================
    // LOAD LEADERBOARD
    // =====================================================

    const loadLeaderboard =
        async () => {

            try {

                setLoading(
                    true
                );

                setError(
                    ""
                );


                let response;


                if (
                    activeTab ===
                    "global"
                ) {

                    response =
                        await getGlobalLeaderboard();

                } else if (
                    activeTab ===
                    "weekly"
                ) {

                    response =
                        await getWeeklyLeaderboard();

                } else {

                    response =
                        await getLanguageLeaderboard(
                            language
                        );

                }


                const data =
                    response?.data;


                let result = [];


                if (
                    Array.isArray(
                        data
                    )
                ) {

                    result =
                        data;

                } else if (
                    Array.isArray(
                        data?.content
                    )
                ) {

                    result =
                        data.content;

                }


                setLeaderboard(
                    result
                );

            } catch (
                error
            ) {

                console.error(
                    "Failed to load leaderboard:",
                    error
                );


                setLeaderboard([]);


                if (
                    error?.response?.status ===
                    401
                ) {

                    setError(
                        "Your session has expired. Please login again."
                    );

                } else if (
                    error?.response?.status ===
                    403
                ) {

                    setError(
                        "You do not have permission to view the leaderboard."
                    );

                } else {

                    setError(
                        error?.response?.data?.message ||
                        "Unable to load leaderboard. Please try again."
                    );

                }

            } finally {

                setLoading(
                    false
                );

            }

        };


    // =====================================================
    // LOAD ON TAB / LANGUAGE CHANGE
    // =====================================================

    useEffect(
        () => {

            loadLeaderboard();

        },
        [
            activeTab,
            language,
        ]
    );


    // =====================================================
    // FIND CURRENT USER RANK
    // =====================================================

    const currentUserRanking =
        useMemo(
            () => {

                if (
                    !currentUser ||
                    leaderboard.length ===
                    0
                ) {

                    return null;

                }


                const userId =
                    currentUser?.id;


                const username =
                    String(
                        currentUser?.username ||
                        ""
                    )
                        .trim()
                        .toLowerCase();


                const found =
                    leaderboard.find(
                        (
                            entry
                        ) => {

                            const entryUserId =
                                entry?.userId;


                            const entryUsername =
                                String(
                                    entry?.username ||
                                    ""
                                )
                                    .trim()
                                    .toLowerCase();


                            if (
                                userId !==
                                    null &&
                                userId !==
                                    undefined &&
                                entryUserId !==
                                    null &&
                                entryUserId !==
                                    undefined
                            ) {

                                return (
                                    Number(
                                        entryUserId
                                    ) ===
                                    Number(
                                        userId
                                    )
                                );

                            }


                            return (
                                username &&
                                entryUsername ===
                                username
                            );

                        }
                    );


                if (
                    !found
                ) {

                    return null;

                }


                const index =
                    leaderboard.indexOf(
                        found
                    );


                return {

                    ...found,

                    rank:
                        getRank(
                            found,
                            index
                        ),

                };

            },
            [
                currentUser,
                leaderboard,
            ]
        );


    // =====================================================
    // LEADERBOARD TOTALS
    // =====================================================

    const leaderboardStats =
        useMemo(
            () => {

                if (
                    leaderboard.length ===
                    0
                ) {

                    return {

                        players:
                            0,

                        topScore:
                            0,

                        averageScore:
                            0,

                    };

                }


                const scores =
                    leaderboard.map(
                        (
                            entry
                        ) =>
                            Number(
                                entry?.totalScore ||
                                0
                            )
                    );


                const topScore =
                    Math.max(
                        ...scores
                    );


                const averageScore =
                    scores.length
                        ? Math.round(
                            scores.reduce(
                                (
                                    total,
                                    value
                                ) =>
                                    total +
                                    value,
                                0
                            ) /
                            scores.length
                        )
                        : 0;


                return {

                    players:
                        leaderboard.length,

                    topScore,

                    averageScore,

                };

            },
            [
                leaderboard,
            ]
        );


    // =====================================================
    // CURRENT MODE LABEL
    // =====================================================

    const modeLabel =
        activeTab ===
        "global"
            ? "Global rankings"
            : activeTab ===
              "weekly"
                ? "Weekly rankings"
                : `${getLanguageLabel(
                    language
                )} rankings`;


    // =====================================================
    // REFRESH
    // =====================================================

    const handleRefresh =
        () => {

            loadLeaderboard();

        };


    // =====================================================
    // RENDER
    // =====================================================

    return (

        <div
            className="app-shell"
        >

            <Navbar />


            <main
                className="main-content"
            >

                <div
                    className="content-container"
                >

                    {/* =================================================
                        HEADER
                    ================================================= */}

                    <div
                        className="page-heading leaderboard-page-heading"
                    >

                        <div>

                            <span
                                className="eyebrow"
                            >
                                COMPETITION
                            </span>


                            <h1>
                                Leaderboard
                            </h1>


                            <p>
                                Compare your coding performance
                                with the CodeVignexa community.
                            </p>

                        </div>


                        <button
                            type="button"
                            className="leaderboard-refresh-button"
                            onClick={
                                handleRefresh
                            }
                            disabled={
                                loading
                            }
                        >

                            <span
                                className={
                                    loading
                                        ? "refresh-icon spinning"
                                        : "refresh-icon"
                                }
                            >
                                ↻
                            </span>

                            Refresh

                        </button>

                    </div>


                    {/* =================================================
                        MODE CONTROLS
                    ================================================= */}

                    <div
                        className="leaderboard-controls"
                    >

                        <div
                            className="leaderboard-tabs"
                        >

                            <button
                                type="button"
                                className={
                                    activeTab ===
                                    "global"
                                        ? "active"
                                        : ""
                                }
                                onClick={() =>
                                    setActiveTab(
                                        "global"
                                    )
                                }
                            >
                                Global
                            </button>


                            <button
                                type="button"
                                className={
                                    activeTab ===
                                    "weekly"
                                        ? "active"
                                        : ""
                                }
                                onClick={() =>
                                    setActiveTab(
                                        "weekly"
                                    )
                                }
                            >
                                Weekly
                            </button>


                            <button
                                type="button"
                                className={
                                    activeTab ===
                                    "language"
                                        ? "active"
                                        : ""
                                }
                                onClick={() =>
                                    setActiveTab(
                                        "language"
                                    )
                                }
                            >
                                Language
                            </button>

                        </div>


                        {
                            activeTab ===
                                "language" && (

                                <select
                                    value={
                                        language
                                    }
                                    onChange={(
                                        event
                                    ) =>
                                        setLanguage(
                                            event.target.value
                                        )
                                    }
                                    className="leaderboard-language-select"
                                >

                                    {
                                        LANGUAGE_OPTIONS.map(
                                            (
                                                option
                                            ) => (

                                                <option
                                                    key={
                                                        option.value
                                                    }
                                                    value={
                                                        option.value
                                                    }
                                                >
                                                    {
                                                        option.label
                                                    }
                                                </option>

                                            )
                                        )
                                    }

                                </select>

                            )
                        }

                    </div>


                    {/* =================================================
                        YOUR RANK CARD
                    ================================================= */}

                    {
                        !userLoading &&
                        !loading &&
                        !error &&
                        currentUserRanking && (

                            <div
                                className="leaderboard-your-rank"
                            >

                                <div
                                    className="your-rank-icon"
                                >
                                    ✦
                                </div>


                                <div
                                    className="your-rank-main"
                                >

                                    <span>
                                        YOUR CURRENT RANK
                                    </span>


                                    <strong>
                                        #{currentUserRanking.rank}
                                    </strong>

                                </div>


                                <div
                                    className="your-rank-divider"
                                />


                                <div
                                    className="your-rank-stat"
                                >

                                    <span>
                                        Score
                                    </span>

                                    <strong>
                                        {
                                            formatScore(
                                                currentUserRanking.totalScore
                                            )
                                        }
                                    </strong>

                                </div>


                                <div
                                    className="your-rank-stat"
                                >

                                    <span>
                                        Solved
                                    </span>

                                    <strong>
                                        {
                                            currentUserRanking.problemsSolved ??
                                            0
                                        }
                                    </strong>

                                </div>


                                <div
                                    className="your-rank-stat"
                                >

                                    <span>
                                        Acceptance
                                    </span>

                                    <strong>
                                        {
                                            formatAcceptance(
                                                currentUserRanking.acceptanceRate
                                            )
                                        }
                                    </strong>

                                </div>

                            </div>

                        )
                    }


                    {/* =================================================
                        SUMMARY STATS
                    ================================================= */}

                    {
                        !loading &&
                        !error &&
                        leaderboard.length >
                            0 && (

                            <div
                                className="leaderboard-summary"
                            >

                                <div
                                    className="leaderboard-summary-card"
                                >

                                    <span>
                                        PLAYERS
                                    </span>

                                    <strong>
                                        {
                                            leaderboardStats.players
                                        }
                                    </strong>

                                    <small>
                                        Currently ranked
                                    </small>

                                </div>


                                <div
                                    className="leaderboard-summary-card"
                                >

                                    <span>
                                        TOP SCORE
                                    </span>

                                    <strong>
                                        {
                                            formatScore(
                                                leaderboardStats.topScore
                                            )
                                        }
                                    </strong>

                                    <small>
                                        Highest weighted score
                                    </small>

                                </div>


                                <div
                                    className="leaderboard-summary-card"
                                >

                                    <span>
                                        AVERAGE SCORE
                                    </span>

                                    <strong>
                                        {
                                            formatScore(
                                                leaderboardStats.averageScore
                                            )
                                        }
                                    </strong>

                                    <small>
                                        Average among ranked users
                                    </small>

                                </div>


                                <div
                                    className="leaderboard-summary-card"
                                >

                                    <span>
                                        CATEGORY
                                    </span>

                                    <strong
                                        className="leaderboard-category-value"
                                    >
                                        {
                                            modeLabel
                                        }
                                    </strong>

                                    <small>
                                        Active ranking
                                    </small>

                                </div>

                            </div>

                        )
                    }


                    {/* =================================================
                        LEADERBOARD CARD
                    ================================================= */}

                    <div
                        className="leaderboard-card"
                    >

                        {/* =============================================
                            LOADING
                        ============================================= */}

                        {
                            loading && (

                                <div
                                    className="leaderboard-loading"
                                >

                                    <div
                                        className="loading-spinner"
                                    />

                                    <strong>
                                        Loading rankings...
                                    </strong>

                                    <span>
                                        Fetching the latest leaderboard data.
                                    </span>

                                </div>

                            )
                        }


                        {/* =============================================
                            ERROR
                        ============================================= */}

                        {
                            !loading &&
                            error && (

                                <div
                                    className="leaderboard-error"
                                >

                                    <div
                                        className="leaderboard-error-icon"
                                    >
                                        !
                                    </div>


                                    <strong>
                                        Unable to load leaderboard
                                    </strong>


                                    <span>
                                        {error}
                                    </span>


                                    <button
                                        type="button"
                                        onClick={
                                            handleRefresh
                                        }
                                    >
                                        Try again
                                    </button>

                                </div>

                            )
                        }


                        {/* =============================================
                            EMPTY
                        ============================================= */}

                        {
                            !loading &&
                            !error &&
                            leaderboard.length ===
                                0 && (

                                <div
                                    className="leaderboard-empty"
                                >

                                    <div
                                        className="feature-icon"
                                    >
                                        ♛
                                    </div>


                                    <h2>
                                        No rankings yet
                                    </h2>


                                    <p>
                                        Solve problems and submit
                                        accepted solutions to appear
                                        on the {modeLabel.toLowerCase()}.
                                    </p>

                                </div>

                            )
                        }


                        {/* =============================================
                            PODIUM
                        ============================================= */}

                        {
                            !loading &&
                            !error &&
                            leaderboard.length >
                                0 && (

                                <LeaderboardPodium
                                    leaderboard={
                                        leaderboard
                                    }
                                />

                            )
                        }


                        {/* =============================================
                            TABLE
                        ============================================= */}

                        {
                            !loading &&
                            !error &&
                            leaderboard.length >
                                0 && (

                                <div
                                    className="leaderboard-table-wrapper"
                                >

                                    <table
                                        className="leaderboard-table professional-leaderboard-table"
                                    >

                                        <thead>

                                            <tr>

                                                <th>
                                                    Rank
                                                </th>

                                                <th>
                                                    User
                                                </th>

                                                <th>
                                                    Solved
                                                </th>

                                                <th>
                                                    Score
                                                </th>

                                                <th>
                                                    Acceptance
                                                </th>

                                                <th>
                                                    Fastest
                                                </th>

                                                <th>
                                                    Language
                                                </th>

                                            </tr>

                                        </thead>


                                        <tbody>

                                            {
                                                leaderboard.map(
                                                    (
                                                        entry,
                                                        index
                                                    ) => {

                                                        const rank =
                                                            getRank(
                                                                entry,
                                                                index
                                                            );


                                                        const username =
                                                            entry?.username ||
                                                            "Unknown user";


                                                        const initials =
                                                            username
                                                                .charAt(
                                                                    0
                                                                )
                                                                .toUpperCase();


                                                        const isCurrentUser =
                                                            currentUser &&
                                                            (
                                                                Number(
                                                                    entry?.userId
                                                                ) ===
                                                                Number(
                                                                    currentUser?.id
                                                                ) ||
                                                                (
                                                                    entry?.username &&
                                                                    currentUser?.username &&
                                                                    String(
                                                                        entry.username
                                                                    ).toLowerCase() ===
                                                                    String(
                                                                        currentUser.username
                                                                    ).toLowerCase()
                                                                )
                                                            );


                                                        return (

                                                            <tr
                                                                key={
                                                                    entry?.userId ??
                                                                    `${username}-${index}`
                                                                }
                                                                className={[
                                                                    getRankClass(
                                                                        rank
                                                                    ),
                                                                    isCurrentUser
                                                                        ? "current-user-row"
                                                                        : "",
                                                                ]
                                                                    .filter(
                                                                        Boolean
                                                                    )
                                                                    .join(
                                                                        " "
                                                                    )}
                                                            >

                                                                {/* RANK */}

                                                                <td>

                                                                    <div
                                                                        className="rank-cell"
                                                                    >

                                                                        {
                                                                            rank <=
                                                                            3 ? (

                                                                                <span
                                                                                    className="rank-medal"
                                                                                >
                                                                                    {
                                                                                        getRankIcon(
                                                                                            rank
                                                                                        )
                                                                                    }
                                                                                </span>

                                                                            ) : (

                                                                                <span
                                                                                    className="rank-number"
                                                                                >
                                                                                    #
                                                                                    {
                                                                                        rank
                                                                                    }
                                                                                </span>

                                                                            )
                                                                        }

                                                                    </div>

                                                                </td>


                                                                {/* USER */}

                                                                <td>

                                                                    <div
                                                                        className="leaderboard-user"
                                                                    >

                                                                        <div
                                                                            className="leaderboard-avatar"
                                                                        >
                                                                            {
                                                                                initials
                                                                            }
                                                                        </div>


                                                                        <div
                                                                            className="leaderboard-user-details"
                                                                        >

                                                                            <strong>
                                                                                {
                                                                                    username
                                                                                }
                                                                            </strong>


                                                                            {
                                                                                isCurrentUser && (

                                                                                    <span
                                                                                        className="you-badge"
                                                                                    >
                                                                                        YOU
                                                                                    </span>

                                                                                )
                                                                            }

                                                                        </div>

                                                                    </div>

                                                                </td>


                                                                {/* SOLVED */}

                                                                <td>

                                                                    <strong
                                                                        className="leaderboard-number"
                                                                    >
                                                                        {
                                                                            entry?.problemsSolved ??
                                                                            0
                                                                        }
                                                                    </strong>

                                                                </td>


                                                                {/* SCORE */}

                                                                <td>

                                                                    <strong
                                                                        className="leaderboard-score"
                                                                    >
                                                                        {
                                                                            formatScore(
                                                                                entry?.totalScore
                                                                            )
                                                                        }
                                                                    </strong>

                                                                </td>


                                                                {/* ACCEPTANCE */}

                                                                <td>

                                                                    <div
                                                                        className="acceptance-cell"
                                                                    >

                                                                        <strong>
                                                                            {
                                                                                formatAcceptance(
                                                                                    entry?.acceptanceRate
                                                                                )
                                                                            }
                                                                        </strong>


                                                                        <div
                                                                            className="acceptance-mini-track"
                                                                        >

                                                                            <span
                                                                                style={{
                                                                                    width:
                                                                                        `${Math.min(
                                                                                            Math.max(
                                                                                                Number(
                                                                                                    entry?.acceptanceRate ||
                                                                                                    0
                                                                                                ),
                                                                                                0
                                                                                            ),
                                                                                            100
                                                                                        )}%`,
                                                                                }}
                                                                            />

                                                                        </div>

                                                                    </div>

                                                                </td>


                                                                {/* FASTEST */}

                                                                <td>

                                                                    <span
                                                                        className="leaderboard-fastest"
                                                                    >
                                                                        {
                                                                            formatExecutionTime(
                                                                                entry?.fastestExecutionTime
                                                                            )
                                                                        }
                                                                    </span>

                                                                </td>


                                                                {/* LANGUAGE */}

                                                                <td>

                                                                    <span
                                                                        className="leaderboard-language"
                                                                    >
                                                                        {
                                                                            getLanguageLabel(
                                                                                entry?.language
                                                                            )
                                                                        }
                                                                    </span>

                                                                </td>

                                                            </tr>

                                                        );

                                                    }
                                                )
                                            }

                                        </tbody>

                                    </table>

                                </div>

                            )
                        }


                        {/* =============================================
                            MOBILE LIST
                        ============================================= */}

                        {
                            !loading &&
                            !error &&
                            leaderboard.length >
                                0 && (

                                <div
                                    className="leaderboard-mobile-list professional-mobile-leaderboard"
                                >

                                    {
                                        leaderboard.map(
                                            (
                                                entry,
                                                index
                                            ) => {

                                                const rank =
                                                    getRank(
                                                        entry,
                                                        index
                                                    );


                                                const username =
                                                    entry?.username ||
                                                    "Unknown user";


                                                const initials =
                                                    username
                                                        .charAt(
                                                            0
                                                        )
                                                        .toUpperCase();


                                                const isCurrentUser =
                                                    currentUser &&
                                                    (
                                                        Number(
                                                            entry?.userId
                                                        ) ===
                                                        Number(
                                                            currentUser?.id
                                                        ) ||
                                                        (
                                                            entry?.username &&
                                                            currentUser?.username &&
                                                            String(
                                                                entry.username
                                                            ).toLowerCase() ===
                                                            String(
                                                                currentUser.username
                                                            ).toLowerCase()
                                                        )
                                                    );


                                                return (

                                                    <div
                                                        key={
                                                            entry?.userId ??
                                                            `${username}-${index}`
                                                        }
                                                        className={`leaderboard-mobile-card ${getRankClass(
                                                            rank
                                                        )} ${
                                                            isCurrentUser
                                                                ? "current-user-mobile-card"
                                                                : ""
                                                        }`}
                                                    >

                                                        <div
                                                            className="leaderboard-mobile-top"
                                                        >

                                                            <span
                                                                className="mobile-rank-display"
                                                            >
                                                                {
                                                                    getRankIcon(
                                                                        rank
                                                                    )
                                                                }
                                                            </span>


                                                            <div
                                                                className="leaderboard-user"
                                                            >

                                                                <div
                                                                    className="leaderboard-avatar"
                                                                >
                                                                    {
                                                                        initials
                                                                    }
                                                                </div>


                                                                <div
                                                                    className="leaderboard-user-details"
                                                                >

                                                                    <strong>
                                                                        {
                                                                            username
                                                                        }
                                                                    </strong>


                                                                    {
                                                                        isCurrentUser && (

                                                                            <span
                                                                                className="you-badge"
                                                                            >
                                                                                YOU
                                                                            </span>

                                                                        )
                                                                    }

                                                                </div>

                                                            </div>

                                                        </div>


                                                        <div
                                                            className="leaderboard-mobile-stats"
                                                        >

                                                            <div>

                                                                <span>
                                                                    Solved
                                                                </span>

                                                                <strong>
                                                                    {
                                                                        entry?.problemsSolved ??
                                                                        0
                                                                    }
                                                                </strong>

                                                            </div>


                                                            <div>

                                                                <span>
                                                                    Score
                                                                </span>

                                                                <strong
                                                                    className="leaderboard-score"
                                                                >
                                                                    {
                                                                        formatScore(
                                                                            entry?.totalScore
                                                                        )
                                                                    }
                                                                </strong>

                                                            </div>


                                                            <div>

                                                                <span>
                                                                    Acceptance
                                                                </span>

                                                                <strong>
                                                                    {
                                                                        formatAcceptance(
                                                                            entry?.acceptanceRate
                                                                        )
                                                                    }
                                                                </strong>

                                                            </div>


                                                            <div>

                                                                <span>
                                                                    Fastest
                                                                </span>

                                                                <strong>
                                                                    {
                                                                        formatExecutionTime(
                                                                            entry?.fastestExecutionTime
                                                                        )
                                                                    }
                                                                </strong>

                                                            </div>

                                                        </div>


                                                        <div
                                                            className="leaderboard-mobile-footer"
                                                        >

                                                            <span>
                                                                Language
                                                            </span>

                                                            <strong>
                                                                {
                                                                    getLanguageLabel(
                                                                        entry?.language
                                                                    )
                                                                }
                                                            </strong>

                                                        </div>

                                                    </div>

                                                );

                                            }
                                        )
                                    }

                                </div>

                            )
                        }

                    </div>

                </div>

            </main>

        </div>

    );

}