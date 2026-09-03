import {
    useEffect,
    useMemo,
    useState,
} from "react";

import {
    Link,
} from "react-router-dom";

import Navbar from "../components/Navbar";

import {
    getAllProblems,
} from "../services/problemService";

import {
    getUserSubmissions,
} from "../services/submissionService";

import {
    getCurrentUser,
} from "../services/userService";

import {
    getSubmissionHeatmap,
} from "../services/progressService";

import {
    getLoggedInUser,
} from "../utils/authUtils";

import {
    difficultyClass,
    statusMeta,
    getTopics,
    getApproaches,
} from "../utils/uiUtils";

import {
    calculateStreak,
    getRewardSnapshot,
    solvedProblemIds,
} from "../utils/progressUtils";

import "../styles/heatmap.css";


// =========================================================
// HOME PAGE ONLY LAYOUT OVERRIDES
// =========================================================

const homePageLayoutCSS = `
    /* =====================================================
       HOME PAGE ROOT
       ===================================================== */

    .home-page {
        width: 100% !important;
        max-width: none !important;
        min-width: 0 !important;

        margin: 0 !important;
        padding: 0 !important;

        box-sizing: border-box !important;

        height: auto !important;
        min-height: 0 !important;

        overflow-x: hidden !important;
        overflow-y: visible !important;

        align-items: flex-start !important;
        align-content: flex-start !important;

        flex-grow: 0 !important;
        flex-shrink: 0 !important;

        justify-content: flex-start !important;
    }


    /* =====================================================
       MAIN CONTENT
       
       SIDEBAR = 230px
       GAP     = 20px
       TOTAL   = 250px
       ===================================================== */

    .home-page .main-content {
        width: calc(100% - 250px) !important;
        max-width: none !important;
        min-width: 0 !important;

        /*
         * 230px sidebar + 20px visual gap
         */
        margin-left: 250px !important;
        margin-right: 0 !important;

        height: auto !important;
        min-height: 0 !important;

        padding-left: 8px !important;
        padding-right: 8px !important;
        padding-top: 0 !important;
        padding-bottom: 0 !important;

        box-sizing: border-box !important;

        overflow-x: hidden !important;
        overflow-y: visible !important;

        align-self: flex-start !important;

        flex: 0 0 auto !important;
        flex-grow: 0 !important;
        flex-shrink: 0 !important;
    }


    /* =====================================================
       CONTENT CONTAINER
       ===================================================== */

    .home-page .content-container {
        width: 100% !important;
        max-width: none !important;
        min-width: 0 !important;

        margin: 0 !important;
        padding: 0 !important;

        height: auto !important;
        min-height: 0 !important;

        box-sizing: border-box !important;

        overflow-x: visible !important;
        overflow-y: visible !important;

        align-self: flex-start !important;

        flex-grow: 0 !important;
        flex-shrink: 0 !important;
    }


    /* =====================================================
       DASHBOARD HERO
       ===================================================== */

    .home-page .dashboard-hero {
        width: 100% !important;
        max-width: none !important;
        min-width: 0 !important;

        margin: 0 !important;

        height: auto !important;
        min-height: 0 !important;

        box-sizing: border-box !important;

        overflow: hidden !important;

        flex-grow: 0 !important;
        flex-shrink: 0 !important;
    }


    /* =====================================================
       GAP BETWEEN HERO AND STATS
       ===================================================== */

    .home-page .stats-grid {
        width: 100% !important;
        max-width: none !important;
        min-width: 0 !important;

        margin-top: 16px !important;
        margin-bottom: 0 !important;

        box-sizing: border-box !important;

        height: auto !important;
        min-height: 0 !important;

        align-content: start !important;
        align-items: start !important;
    }


    /* =====================================================
       ERROR
       ===================================================== */

    .home-page .alert {
        width: 100% !important;
        max-width: none !important;

        box-sizing: border-box !important;

        height: auto !important;
        min-height: 0 !important;

        margin-bottom: 0 !important;
    }


    /* =====================================================
       HEATMAP
       ===================================================== */

    .home-page .heatmap-card {
        width: 100% !important;
        max-width: none !important;
        min-width: 0 !important;

        height: auto !important;
        min-height: 0 !important;

        box-sizing: border-box !important;

        margin-bottom: 0 !important;

        align-self: flex-start !important;

        flex-grow: 0 !important;
        flex-shrink: 0 !important;
    }


    /*
     * Submission Heatmap
     *        ↓
     *      20px
     *        ↓
     * Language Usage
     */
    .home-page .heatmap-section-wrapper {
        width: 100% !important;
        max-width: none !important;
        min-width: 0 !important;

        margin: 0 0 20px 0 !important;
        padding: 0 !important;

        box-sizing: border-box !important;

        height: auto !important;
        min-height: 0 !important;

        overflow: visible !important;

        flex-grow: 0 !important;
        flex-shrink: 0 !important;
    }


    .home-page .heatmap-container {
        width: 100% !important;
        max-width: 100% !important;
        min-width: 0 !important;

        overflow-x: auto !important;
        overflow-y: hidden !important;

        box-sizing: border-box !important;
    }


    /* =====================================================
       LANGUAGE USAGE
       ===================================================== */

    .home-page .language-usage-card {
        width: 100% !important;
        max-width: none !important;
        min-width: 0 !important;

        height: auto !important;
        min-height: 0 !important;

        box-sizing: border-box !important;

        margin-top: 0 !important;
        margin-bottom: 0 !important;

        align-self: flex-start !important;

        flex-grow: 0 !important;
        flex-shrink: 0 !important;
    }


    /*
     * Language Usage
     *        ↓
     *      24px
     *        ↓
     * Recommended Queue + Performance
     */
    .home-page .language-section-wrapper {
        width: 100% !important;
        max-width: none !important;
        min-width: 0 !important;

        margin: 0 0 24px 0 !important;
        padding: 0 !important;

        box-sizing: border-box !important;

        height: auto !important;
        min-height: 0 !important;

        overflow: visible !important;

        flex-grow: 0 !important;
        flex-shrink: 0 !important;
    }


    /* =====================================================
       DASHBOARD GRID
       ===================================================== */

    .home-page .dashboard-grid {
        width: 100% !important;
        max-width: none !important;
        min-width: 0 !important;

        height: auto !important;
        min-height: 0 !important;

        box-sizing: border-box !important;

        align-items: start !important;
        align-content: start !important;

        grid-auto-rows: auto !important;

        column-gap: 20px !important;
        row-gap: 20px !important;

        flex-grow: 0 !important;
        flex-shrink: 0 !important;
    }


    .home-page .dashboard-grid > * {
        min-width: 0 !important;
        max-width: 100% !important;

        min-height: 0 !important;

        box-sizing: border-box !important;

        align-self: start !important;
    }


    /* =====================================================
       PANEL CARDS
       ===================================================== */

    .home-page .panel-card {
        max-width: none !important;
        min-width: 0 !important;

        width: 100% !important;

        height: auto !important;
        min-height: 0 !important;

        box-sizing: border-box !important;

        margin-bottom: 0 !important;

        align-self: flex-start !important;

        flex-grow: 0 !important;
        flex-shrink: 0 !important;
    }


    .home-page .dashboard-grid .panel-card {
        margin-bottom: 0 !important;

        min-height: 0 !important;

        box-sizing: border-box !important;
    }


    /* =====================================================
       PROGRESS CARD
       ===================================================== */

    .home-page .dashboard-grid > .progress-card {
        height: 100% !important;
        min-height: 0 !important;

        align-self: stretch !important;

        margin-bottom: 0 !important;

        box-sizing: border-box !important;

        display: flex !important;
        flex-direction: column !important;
    }


    .home-page .dashboard-grid > .progress-card .certificate-link {
        margin-top: 18px !important;
        flex-shrink: 0 !important;
    }


    /* =====================================================
       ACHIEVEMENT AREA
       ===================================================== */

    .home-page .achievement-space {
        width: 100% !important;
        min-width: 0 !important;

        box-sizing: border-box !important;

        margin-top: 18px !important;

        padding: 14px 12px !important;

        border-radius: 14px !important;

        border: 1px solid rgba(148, 163, 184, 0.18) !important;

        background:
            linear-gradient(
                135deg,
                rgba(37, 99, 235, 0.055),
                rgba(124, 58, 237, 0.035)
            ) !important;

        overflow: hidden !important;

        position: relative !important;

        flex-shrink: 0 !important;
    }


    .home-page .achievement-space::before {
        content: "" !important;

        position: absolute !important;

        top: 0 !important;
        left: -45% !important;

        width: 35% !important;
        height: 100% !important;

        background:
            linear-gradient(
                90deg,
                transparent,
                rgba(255, 255, 255, 0.65),
                transparent
            ) !important;

        transform: skewX(-18deg) !important;

        animation:
            achievementShimmer 3.8s ease-in-out infinite !important;

        pointer-events: none !important;
    }


    .home-page .achievement-space-content {
        position: relative !important;
        z-index: 1 !important;

        display: flex !important;

        align-items: center !important;

        gap: 10px !important;

        min-width: 0 !important;
    }


    .home-page .achievement-orb {
        width: 34px !important;
        height: 34px !important;

        min-width: 34px !important;

        border-radius: 50% !important;

        display: flex !important;
        align-items: center !important;
        justify-content: center !important;

        font-size: 16px !important;

        background:
            linear-gradient(
                135deg,
                #2563eb,
                #7c3aed
            ) !important;

        color: #ffffff !important;

        box-shadow:
            0 7px 18px rgba(37, 99, 235, 0.18) !important;

        animation:
            achievementFloat 2.8s ease-in-out infinite !important;
    }


    .home-page .achievement-copy {
        min-width: 0 !important;

        overflow: hidden !important;
    }


    .home-page .achievement-copy strong {
        display: block !important;

        font-size: 12px !important;

        line-height: 1.3 !important;

        font-weight: 700 !important;

        color: #1e293b !important;

        overflow: hidden !important;

        text-overflow: ellipsis !important;

        white-space: nowrap !important;
    }


    .home-page .achievement-copy span {
        display: block !important;

        margin-top: 3px !important;

        font-size: 11px !important;

        line-height: 1.4 !important;

        color: #64748b !important;

        overflow: hidden !important;

        text-overflow: ellipsis !important;

        white-space: nowrap !important;
    }


    @keyframes achievementShimmer {

        0% {
            left: -45%;
        }

        45%,
        100% {
            left: 120%;
        }

    }


    @keyframes achievementFloat {

        0%,
        100% {
            transform: translateY(0);
        }

        50% {
            transform: translateY(-3px);
        }

    }


    /* =====================================================
       PROGRESS CARD CLEANUP
       ===================================================== */

    .home-page .progress-card {
        margin-bottom: 0 !important;

        padding-bottom: 0 !important;

        box-sizing: border-box !important;
    }


    /* =====================================================
       FINAL PANEL
       ===================================================== */

    .home-page .content-container > .panel-card:last-child {
        margin-bottom: 0 !important;

        height: auto !important;
        min-height: 0 !important;

        align-self: flex-start !important;
    }


    .home-page .content-container > div:last-child {
        margin-bottom: 0 !important;
        padding-bottom: 0 !important;

        height: auto !important;
        min-height: 0 !important;
    }


    /* =====================================================
       RECENT SUBMISSIONS
       ===================================================== */

    .home-page .table-wrap {
        width: 100% !important;
        max-width: 100% !important;
        min-width: 0 !important;

        box-sizing: border-box !important;

        overflow-x: auto !important;
        overflow-y: hidden !important;

        margin-bottom: 0 !important;
    }


    .home-page .content-container > section:last-child {
        margin-bottom: 0 !important;

        height: auto !important;
        min-height: 0 !important;

        align-self: flex-start !important;
    }


    /* =====================================================
       GENERAL HOME SECTION WRAPPERS
       ===================================================== */

    .home-page .content-container > div {
        box-sizing: border-box !important;

        height: auto !important;
        min-height: 0 !important;
    }


    .home-page .content-container > :last-child {
        margin-bottom: 0 !important;
    }


    /* =====================================================
       PREVENT COMMON GLOBAL LAYOUT STRETCHING
       ===================================================== */

    .home-page,
    .home-page .main-content,
    .home-page .content-container,
    .home-page .dashboard-grid,
    .home-page .panel-card,
    .home-page .heatmap-card,
    .home-page .language-usage-card {
        flex-grow: 0 !important;
        flex-shrink: 0 !important;
    }


    .home-page {
        align-items: flex-start !important;
        justify-content: flex-start !important;
    }


    /* =====================================================
       RESPONSIVE
       ===================================================== */

    @media (max-width: 1100px) {

        .home-page .main-content {
            width: calc(100% - 250px) !important;

            /*
             * Keep 230px sidebar + 20px gap
             */
            margin-left: 250px !important;

            padding-left: 6px !important;
            padding-right: 6px !important;

            height: auto !important;
            min-height: 0 !important;
        }


        .home-page .stats-grid {
            grid-template-columns:
                repeat(2, minmax(0, 1fr)) !important;

            margin-top: 16px !important;

            margin-bottom: 0 !important;
        }


        .home-page .heatmap-section-wrapper {
            margin-bottom: 20px !important;
        }


        .home-page .language-section-wrapper {
            margin-bottom: 24px !important;
        }


        .home-page .dashboard-grid {
            grid-template-columns:
                minmax(0, 1fr) !important;

            align-items: start !important;
            align-content: start !important;

            row-gap: 20px !important;
        }


        .home-page .dashboard-grid > .progress-card {
            height: auto !important;
            min-height: 0 !important;

            align-self: start !important;

            display: flex !important;
            flex-direction: column !important;
        }


        .home-page .dashboard-grid > .progress-card .certificate-link {
            margin-top: 18px !important;
        }


        .home-page .dashboard-grid > * {
            height: auto !important;
            min-height: 0 !important;
        }

    }


    @media (max-width: 768px) {

        /*
         * Mobile:
         * Sidebar layout is no longer offset.
         */
        .home-page .main-content {
            width: 100% !important;
            max-width: 100% !important;

            margin-left: 0 !important;

            padding-left: 6px !important;
            padding-right: 6px !important;
            padding-bottom: 0 !important;

            height: auto !important;
            min-height: 0 !important;
        }


        .home-page .stats-grid {
            grid-template-columns:
                minmax(0, 1fr) !important;

            margin-top: 16px !important;
            margin-bottom: 0 !important;
        }


        .home-page .heatmap-section-wrapper {
            margin-bottom: 20px !important;
        }


        .home-page .language-section-wrapper {
            margin-bottom: 20px !important;
        }


        .home-page .dashboard-grid {
            grid-template-columns:
                minmax(0, 1fr) !important;

            align-items: start !important;
            align-content: start !important;

            row-gap: 20px !important;
        }


        .home-page .dashboard-grid > * {
            height: auto !important;
            min-height: 0 !important;
        }


        .home-page .dashboard-grid > .progress-card {
            height: auto !important;
            min-height: 0 !important;

            align-self: start !important;

            display: flex !important;
            flex-direction: column !important;
        }


        .home-page .dashboard-grid > .progress-card .certificate-link {
            margin-top: 18px !important;
        }


        .home-page .achievement-space {
            margin-top: 16px !important;

            padding: 12px 10px !important;
        }


        .home-page .achievement-orb {
            width: 30px !important;
            height: 30px !important;

            min-width: 30px !important;

            font-size: 14px !important;
        }

    }


    /* =====================================================
       FINAL DOCUMENT EDGE
       ===================================================== */

    .home-page .content-container > section:last-of-type {
        margin-bottom: 0 !important;
    }


    .home-page .content-container > section:last-of-type::after {
        display: none !important;
        content: none !important;
    }
`;


// =========================================================
// CONSTANTS
// =========================================================

const CURRENT_YEAR = new Date().getFullYear();

const MONTH_NAMES = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "May",
    "Jun",
    "Jul",
    "Aug",
    "Sep",
    "Oct",
    "Nov",
    "Dec",
];

const WEEKDAY_NAMES = [
    "Sun",
    "Mon",
    "Tue",
    "Wed",
    "Thu",
    "Fri",
    "Sat",
];


// =========================================================
// DATE KEY
// =========================================================

const createDateKey = (
    year,
    month,
    day
) => {

    return (
        `${year}-` +
        `${String(month + 1).padStart(2, "0")}-` +
        `${String(day).padStart(2, "0")}`
    );

};


// =========================================================
// BUILD YEAR HEATMAP
// =========================================================

const buildYearHeatmap = (
    year,
    activityMap
) => {

    const firstDate = new Date(
        year,
        0,
        1
    );

    const lastDate = new Date(
        year,
        11,
        31
    );

    const firstWeekday =
        firstDate.getDay();

    const weeks = [];

    let currentWeek = [];


    for (
        let index = 0;
        index < firstWeekday;
        index++
    ) {

        currentWeek.push(null);

    }


    const cursor =
        new Date(firstDate);


    while (
        cursor <= lastDate
    ) {

        const cursorYear =
            cursor.getFullYear();

        const cursorMonth =
            cursor.getMonth();

        const cursorDay =
            cursor.getDate();

        const dateKey =
            createDateKey(
                cursorYear,
                cursorMonth,
                cursorDay
            );


        currentWeek.push({

            dateKey,

            date: new Date(cursor),

            month: cursorMonth,

            day: cursorDay,

            dayOfWeek:
                cursor.getDay(),

            count:
                Number(
                    activityMap[dateKey] || 0
                ),

        });


        if (
            currentWeek.length === 7
        ) {

            weeks.push(
                currentWeek
            );

            currentWeek = [];

        }


        cursor.setDate(
            cursor.getDate() + 1
        );

    }


    if (
        currentWeek.length > 0
    ) {

        while (
            currentWeek.length < 7
        ) {

            currentWeek.push(null);

        }

        weeks.push(
            currentWeek
        );

    }


    const monthPositions =
        Array(12).fill(null);


    weeks.forEach(
        (
            week,
            weekIndex
        ) => {

            week.forEach(
                (
                    cell
                ) => {

                    if (
                        !cell
                    ) {
                        return;
                    }


                    if (
                        monthPositions[
                            cell.month
                        ] === null
                    ) {

                        monthPositions[
                            cell.month
                        ] =
                            weekIndex;

                    }

                }
            );

        }
    );


    return {
        weeks,
        monthPositions,
    };

};


// =========================================================
// HEAT LEVEL
// =========================================================

const getHeatLevel = (
    count,
    maxActivity
) => {

    if (
        count <= 0
    ) {

        return "level-0";

    }


    const ratio =
        count /
        Math.max(
            maxActivity,
            1
        );


    if (
        ratio <= 0.20
    ) {

        return "level-1";

    }


    if (
        ratio <= 0.40
    ) {

        return "level-2";

    }


    if (
        ratio <= 0.70
    ) {

        return "level-3";

    }


    return "level-4";

};


// =========================================================
// LANGUAGE NORMALIZATION
// =========================================================

const normalizeLanguage = (
    language
) => {

    const value =
        String(
            language || ""
        )
            .trim()
            .toLowerCase();


    switch (
        value
    ) {

        case "java":
            return "Java";

        case "python":
        case "python3":
        case "py":
            return "Python";

        case "cpp":
        case "c++":
        case "c":
            return "C++";

        case "javascript":
        case "js":
        case "node":
        case "nodejs":
            return "JavaScript";

        default:
            return value
                ? "Other"
                : "Unknown";

    }

};


// =========================================================
// LANGUAGE CONFIG
// =========================================================

const LANGUAGE_CONFIG = {

    Java: {
        short: "JV",
        className: "language-java",
        fillClass: "language-fill-0",
    },

    Python: {
        short: "PY",
        className: "language-python",
        fillClass: "language-fill-1",
    },

    "C++": {
        short: "C+",
        className: "language-cpp",
        fillClass: "language-fill-2",
    },

    JavaScript: {
        short: "JS",
        className: "language-javascript",
        fillClass: "language-fill-3",
    },

    Other: {
        short: "OT",
        className: "language-other",
        fillClass: "language-fill-4",
    },

    Unknown: {
        short: "?",
        className: "language-other",
        fillClass: "language-fill-4",
    },

};


// =========================================================
// LANGUAGE USAGE BREAKDOWN
// =========================================================

function LanguageUsageBreakdown({
    submissions,
}) {

    const languageStats =
        useMemo(
            () => {

                const counts = {

                    Java: 0,

                    Python: 0,

                    "C++": 0,

                    JavaScript: 0,

                    Other: 0,

                };


                submissions.forEach(
                    (
                        submission
                    ) => {

                        const language =
                            normalizeLanguage(
                                submission?.language
                            );


                        if (
                            Object.prototype.hasOwnProperty.call(
                                counts,
                                language
                            )
                        ) {

                            counts[
                                language
                            ] += 1;

                        } else {

                            counts.Other += 1;

                        }

                    }
                );


                const total =
                    submissions.length;


                return Object.entries(
                    counts
                )
                    .filter(
                        (
                            [, count]
                        ) =>
                            count > 0
                    )
                    .map(
                        (
                            [
                                language,
                                count,
                            ]
                        ) => ({

                            language,

                            count,

                            percentage:
                                total > 0
                                    ?
                                    (
                                        count /
                                        total
                                    ) * 100
                                    :
                                    0,

                        })
                    )
                    .sort(
                        (
                            a,
                            b
                        ) =>
                            b.count -
                            a.count
                    );

            },
            [
                submissions,
            ]
        );


    const totalSubmissions =
        submissions.length;


    const donutGradient =
        useMemo(
            () => {

                if (
                    languageStats.length === 0
                ) {

                    return (
                        "conic-gradient(" +
                        "#e8eef5 0deg 360deg" +
                        ")"
                    );

                }


                const colors = [

                    "#2563eb",

                    "#f59e0b",

                    "#7c3aed",

                    "#0ea5e9",

                    "#94a3b8",

                ];


                let currentAngle = 0;

                const segments = [];


                languageStats.forEach(
                    (
                        item,
                        index
                    ) => {

                        const angle =
                            (
                                item.percentage /
                                100
                            ) * 360;


                        const start =
                            currentAngle;

                        const end =
                            currentAngle +
                            angle;


                        segments.push(
                            `${colors[index % colors.length]} ${start}deg ${end}deg`
                        );


                        currentAngle =
                            end;

                    }
                );


                return (
                    "conic-gradient(" +
                    segments.join(", ") +
                    ")"
                );

            },
            [
                languageStats,
            ]
        );


    if (
        totalSubmissions === 0
    ) {

        return (

            <section
                className="panel-card language-usage-card"
                style={{
                    width: "100%",
                    maxWidth: "none",
                    minWidth: 0,
                    boxSizing: "border-box",
                    overflow: "hidden",
                    marginBottom: 0,
                }}
            >

                <div
                    className="section-heading"
                    style={{
                        minWidth: 0,
                    }}
                >

                    <div
                        style={{
                            minWidth: 0,
                        }}
                    >

                        <span className="eyebrow">
                            CODE DISTRIBUTION
                        </span>

                        <h2>
                            Language usage
                        </h2>

                        <p className="language-usage-subtitle">
                            Languages used across your submissions.
                        </p>

                    </div>

                </div>


                <div className="language-empty">

                    <div className="language-empty-icon">
                        &lt;/&gt;
                    </div>


                    <h3>
                        No language activity yet
                    </h3>


                    <p>
                        Submit a solution to see how your
                        coding activity is distributed across
                        programming languages.
                    </p>

                </div>

            </section>

        );

    }


    return (

        <section
            className="panel-card language-usage-card"
            style={{
                width: "100%",
                maxWidth: "none",
                minWidth: 0,
                boxSizing: "border-box",
                overflow: "hidden",
                marginBottom: 0,
            }}
        >

            <div
                className="section-heading"
                style={{
                    minWidth: 0,
                }}
            >

                <div
                    style={{
                        minWidth: 0,
                    }}
                >

                    <span className="eyebrow">
                        CODE DISTRIBUTION
                    </span>

                    <h2>
                        Language usage
                    </h2>

                    <p className="language-usage-subtitle">
                        See which programming languages you use most.
                    </p>

                </div>


                <div className="language-total-pill">
                    {totalSubmissions} submissions
                </div>

            </div>


            <div
                className="language-usage-content"
                style={{
                    minWidth: 0,
                    maxWidth: "100%",
                }}
            >

                <div className="language-donut-wrapper">

                    <div
                        className="language-donut"
                        style={{
                            background:
                                donutGradient,
                        }}
                    >

                        <div className="language-donut-center">

                            <strong>
                                {totalSubmissions}
                            </strong>

                            <span>
                                submissions
                            </span>

                        </div>

                    </div>

                </div>


                <div
                    className="language-list"
                    style={{
                        minWidth: 0,
                        maxWidth: "100%",
                    }}
                >

                    {
                        languageStats.map(
                            (
                                item,
                                index
                            ) => {

                                const config =
                                    LANGUAGE_CONFIG[
                                        item.language
                                    ] ||
                                    LANGUAGE_CONFIG.Other;


                                return (

                                    <div
                                        className="language-row"
                                        key={
                                            item.language
                                        }
                                        style={{
                                            minWidth: 0,
                                        }}
                                    >

                                        <div className="language-row-top">

                                            <div className="language-name">

                                                <span
                                                    className={
                                                        `language-icon ${config.className}`
                                                    }
                                                >
                                                    {
                                                        config.short
                                                    }
                                                </span>


                                                <div
                                                    style={{
                                                        minWidth: 0,
                                                    }}
                                                >

                                                    <strong>
                                                        {
                                                            item.language
                                                        }
                                                    </strong>

                                                    <span>
                                                        {
                                                            item.count
                                                        } submission
                                                        {
                                                            item.count === 1
                                                                ? ""
                                                                : "s"
                                                        }
                                                    </span>

                                                </div>

                                            </div>


                                            <span className="language-percentage">
                                                {
                                                    item.percentage.toFixed(
                                                        1
                                                    )
                                                }%
                                            </span>

                                        </div>


                                        <div className="language-progress-track">

                                            <span
                                                className={
                                                    `language-progress-fill ${config.fillClass}`
                                                }
                                                style={{
                                                    width:
                                                        `${Math.max(
                                                            item.percentage,
                                                            3
                                                        )}%`,
                                                    animationDelay:
                                                        `${index * 90}ms`,
                                                }}
                                            />

                                        </div>


                                        <div className="language-row-bottom">

                                            <span>
                                                {
                                                    item.count
                                                } of{" "}
                                                {
                                                    totalSubmissions
                                                } submissions
                                            </span>


                                            {
                                                index === 0 && (

                                                    <span>
                                                        Most used
                                                    </span>

                                                )
                                            }

                                        </div>

                                    </div>

                                );

                            }
                        )
                    }

                </div>

            </div>

        </section>

    );

}


// =========================================================
// SUBMISSION HEATMAP
// =========================================================

function SubmissionHeatmap({
    heatmap,
}) {

    const [
        selectedYear,
        setSelectedYear,
    ] = useState(
        CURRENT_YEAR
    );


    const activityMap =
        useMemo(
            () => {

                const map = {};


                if (
                    heatmap &&
                    Array.isArray(
                        heatmap.activity
                    )
                ) {

                    heatmap.activity.forEach(
                        (
                            item
                        ) => {

                            if (
                                item &&
                                item.date
                            ) {

                                map[
                                    item.date
                                ] =
                                    Number(
                                        item.submissionCount ||
                                        0
                                    );

                            }

                        }
                    );

                }


                return map;

            },
            [
                heatmap,
            ]
        );


    const {
        weeks,
        monthPositions,
    } =
        useMemo(
            () =>
                buildYearHeatmap(
                    selectedYear,
                    activityMap
                ),
            [
                selectedYear,
                activityMap,
            ]
        );


    const selectedYearDays =
        useMemo(
            () =>
                weeks
                    .flat()
                    .filter(Boolean),
            [
                weeks,
            ]
        );


    const selectedYearTotal =
        useMemo(
            () =>
                selectedYearDays.reduce(
                    (
                        total,
                        day
                    ) =>
                        total +
                        day.count,
                    0
                ),
            [
                selectedYearDays,
            ]
        );


    const selectedYearActiveDays =
        useMemo(
            () =>
                selectedYearDays.filter(
                    (
                        day
                    ) =>
                        day.count > 0
                ).length,
            [
                selectedYearDays,
            ]
        );


    const maxActivity =
        useMemo(
            () =>
                Math.max(
                    1,
                    ...selectedYearDays.map(
                        (
                            day
                        ) =>
                            day.count
                    )
                ),
            [
                selectedYearDays,
            ]
        );


    const monthTotals =
        useMemo(
            () => {

                const totals =
                    Array(12).fill(0);


                selectedYearDays.forEach(
                    (
                        day
                    ) => {

                        totals[
                            day.month
                        ] += day.count;

                    }
                );


                return totals;

            },
            [
                selectedYearDays,
            ]
        );


    const previousYear = () => {

        setSelectedYear(
            (
                year
            ) =>
                year - 1
        );

    };


    const nextYear = () => {

        setSelectedYear(
            (
                year
            ) =>
                Math.min(
                    CURRENT_YEAR,
                    year + 1
                )
        );

    };


    return (

        <section
            className="panel-card heatmap-card"
            style={{
                width: "100%",
                maxWidth: "none",
                minWidth: 0,
                boxSizing: "border-box",
                overflow: "hidden",
                marginBottom: 0,
            }}
        >

            <div
                className="heatmap-header"
                style={{
                    minWidth: 0,
                    maxWidth: "100%",
                }}
            >

                <div
                    style={{
                        minWidth: 0,
                    }}
                >

                    <span className="eyebrow">
                        CONTRIBUTION ACTIVITY
                    </span>


                    <h2>
                        Submission heatmap
                    </h2>


                    <p className="heatmap-subtitle">
                        Your coding activity throughout{" "}
                        {selectedYear}.
                    </p>

                </div>


                <div className="heatmap-year-controls">

                    <button
                        type="button"
                        className="heatmap-year-button"
                        onClick={
                            previousYear
                        }
                        aria-label="Previous year"
                    >
                        ←
                    </button>


                    <strong>
                        {selectedYear}
                    </strong>


                    <button
                        type="button"
                        className="heatmap-year-button"
                        disabled={
                            selectedYear >=
                            CURRENT_YEAR
                        }
                        onClick={
                            nextYear
                        }
                        aria-label="Next year"
                    >
                        →
                    </button>

                </div>

            </div>


            <div
                className="heatmap-summary"
                style={{
                    width: "100%",
                    maxWidth: "100%",
                    minWidth: 0,
                    boxSizing: "border-box",
                }}
            >

                <div
                    className="heatmap-summary-card"
                    style={{
                        minWidth: 0,
                    }}
                >

                    <span>
                        Submissions
                    </span>

                    <strong>
                        {selectedYearTotal}
                    </strong>

                    <small>
                        Total activity
                    </small>

                </div>


                <div
                    className="heatmap-summary-card"
                    style={{
                        minWidth: 0,
                    }}
                >

                    <span>
                        Active days
                    </span>

                    <strong>
                        {selectedYearActiveDays}
                    </strong>

                    <small>
                        Days with submissions
                    </small>

                </div>


                <div
                    className="heatmap-summary-card"
                    style={{
                        minWidth: 0,
                    }}
                >

                    <span>
                        Best streak 🔥
                    </span>

                    <strong>
                        {
                            selectedYear === CURRENT_YEAR
                                ? heatmap?.longestStreak || 0
                                : "—"
                        }
                    </strong>

                    <small>
                        Consecutive active days
                    </small>

                </div>

            </div>


            <div
                className="heatmap-container"
                style={{
                    width: "100%",
                    maxWidth: "100%",
                    minWidth: 0,
                    overflowX: "auto",
                    overflowY: "hidden",
                    boxSizing: "border-box",
                    WebkitOverflowScrolling: "touch",
                }}
            >

                <div
                    className="heatmap-month-header"
                    style={{
                        minWidth: "760px",
                    }}
                >

                    <div className="heatmap-weekday-spacer" />


                    <div className="heatmap-month-track">

                        {
                            MONTH_NAMES.map(
                                (
                                    month,
                                    monthIndex
                                ) => {

                                    const weekIndex =
                                        monthPositions[
                                            monthIndex
                                        ];


                                    return (

                                        <div
                                            key={
                                                month
                                            }
                                            className="heatmap-month-label"
                                            style={{
                                                gridColumn:
                                                    `${
                                                        (
                                                            weekIndex ?? 0
                                                        ) + 1
                                                    } / span 1`,
                                            }}
                                        >

                                            <span>
                                                {month}
                                            </span>


                                            <small>
                                                {
                                                    monthTotals[
                                                        monthIndex
                                                    ]
                                                }
                                            </small>

                                        </div>

                                    );

                                }
                            )
                        }

                    </div>

                </div>


                <div
                    className="heatmap-main"
                    style={{
                        minWidth: "760px",
                    }}
                >

                    <div className="heatmap-weekday-labels">

                        {
                            WEEKDAY_NAMES.map(
                                (
                                    weekday
                                ) => (

                                    <span
                                        key={
                                            weekday
                                        }
                                    >
                                        {weekday}
                                    </span>

                                )
                            )
                        }

                    </div>


                    <div className="heatmap-grid">

                        {
                            weeks.map(
                                (
                                    week,
                                    weekIndex
                                ) => (

                                    <div
                                        className="heatmap-week"
                                        key={
                                            weekIndex
                                        }
                                    >

                                        {
                                            week.map(
                                                (
                                                    day,
                                                    dayIndex
                                                ) => {

                                                    if (
                                                        !day
                                                    ) {

                                                        return (

                                                            <span
                                                                key={
                                                                    `empty-${weekIndex}-${dayIndex}`
                                                                }
                                                                className="heatmap-cell empty"
                                                            />

                                                        );

                                                    }


                                                    const level =
                                                        getHeatLevel(
                                                            day.count,
                                                            maxActivity
                                                        );


                                                    return (

                                                        <span
                                                            key={
                                                                day.dateKey
                                                            }
                                                            className={
                                                                `heatmap-cell ${level}`
                                                            }
                                                            title={
                                                                `${day.dateKey} • ${day.count} submission${
                                                                    day.count === 1
                                                                        ? ""
                                                                        : "s"
                                                                }`
                                                            }
                                                        />

                                                    );

                                                }
                                            )
                                        }

                                    </div>

                                )
                            )
                        }

                    </div>

                </div>


                <div className="heatmap-footer">

                    <span>
                        Less
                    </span>


                    <span className="heatmap-legend-box level-0" />

                    <span className="heatmap-legend-box level-1" />

                    <span className="heatmap-legend-box level-2" />

                    <span className="heatmap-legend-box level-3" />

                    <span className="heatmap-legend-box level-4" />

                    <span>
                        More
                    </span>

                </div>

            </div>

        </section>

    );

}


// =========================================================
// HOME
// =========================================================

export default function Home() {

    const tokenUser =
        getLoggedInUser();


    const [
        user,
        setUser,
    ] = useState(
        tokenUser
    );


    const [
        problems,
        setProblems,
    ] = useState([]);


    const [
        submissions,
        setSubmissions,
    ] = useState([]);


    const [
        heatmap,
        setHeatmap,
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
    // LOAD DASHBOARD
    // =====================================================

    useEffect(
        () => {

            let active = true;


            const loadDashboard =
                async () => {

                    try {

                        setLoading(true);

                        setError("");


                        const userResponse =
                            await getCurrentUser();


                        const currentUser =
                            userResponse.data;


                        const [
                            problemsResponse,
                            submissionsResponse,
                            heatmapResponse,
                        ] =
                            await Promise.all([

                                getAllProblems(),

                                getUserSubmissions(
                                    currentUser.id
                                ),

                                getSubmissionHeatmap(),

                            ]);


                        if (
                            !active
                        ) {
                            return;
                        }


                        setUser(
                            currentUser
                        );


                        setProblems(
                            Array.isArray(
                                problemsResponse?.data
                            )
                                ?
                                problemsResponse.data
                                :
                                []
                        );


                        setSubmissions(
                            Array.isArray(
                                submissionsResponse?.data
                            )
                                ?
                                submissionsResponse.data
                                :
                                []
                        );


                        setHeatmap(
                            heatmapResponse?.data ||
                            null
                        );

                    } catch (
                        err
                    ) {

                        console.error(
                            "Dashboard loading failed:",
                            err
                        );


                        if (
                            active
                        ) {

                            setError(
                                "Some dashboard data could not be loaded."
                            );

                        }

                    } finally {

                        if (
                            active
                        ) {

                            setLoading(false);

                        }

                    }

                };


            loadDashboard();


            return () => {

                active = false;

            };

        },
        []
    );


    // =====================================================
    // SOLVED
    // =====================================================

    const solved =
        solvedProblemIds(
            submissions
        );


    // =====================================================
    // STATISTICS
    // =====================================================

    const stats =
        useMemo(
            () => {

                const accepted =
                    submissions.filter(
                        (
                            submission
                        ) =>
                            String(
                                submission.status
                            ).toUpperCase() ===
                            "ACCEPTED"
                    );


                return {

                    solved:
                        solved.size,

                    attempted:
                        new Set(
                            submissions.map(
                                (
                                    submission
                                ) =>
                                    submission.problemId
                            )
                        ).size,

                    acceptance:
                        submissions.length
                            ?
                            Math.round(
                                (
                                    accepted.length /
                                    submissions.length
                                ) * 100
                            )
                            :
                            0,

                };

            },
            [
                submissions,
                solved,
            ]
        );


    // =====================================================
    // STREAK
    // =====================================================

    const streak =
        calculateStreak(
            submissions
        );


    // =====================================================
    // REWARDS
    // =====================================================

    const rewards =
        getRewardSnapshot(
            submissions
        );


    // =====================================================
    // USER NAME
    // =====================================================

    const name =
        user?.fullName ||
        user?.username ||
        tokenUser?.username ||
        "Coder";


    // =====================================================
    // RECOMMENDATIONS
    // =====================================================

    const pending =
        problems.filter(
            (
                problem
            ) =>
                !solved.has(
                    Number(
                        problem.id
                    )
                )
        );


    const recommendations =
        [
            ...pending,

            ...problems.filter(
                (
                    problem
                ) =>
                    solved.has(
                        Number(
                            problem.id
                        )
                    )
            ),
        ].slice(
            0,
            6
        );


    // =====================================================
    // RECENT SUBMISSIONS
    // =====================================================

    const recent =
        [...submissions]
            .sort(
                (
                    a,
                    b
                ) =>
                    new Date(
                        b.submittedAt || 0
                    ) -
                    new Date(
                        a.submittedAt || 0
                    )
            )
            .slice(
                0,
                5
            );


    // =====================================================
    // RENDER
    // =====================================================

    return (

        <>

            <style>
                {homePageLayoutCSS}
            </style>


            <div
                className="app-shell home-page"
                style={{
                    width: "100%",
                    maxWidth: "none",
                    minWidth: 0,
                    margin: 0,
                    padding: 0,

                    height: "auto",
                    minHeight: 0,

                    overflowX: "hidden",
                    overflowY: "visible",

                    boxSizing: "border-box",

                    alignItems: "flex-start",
                }}
            >

                <Navbar />


                <main
                    className="main-content"
                    style={{
                        /*
                         * 230px sidebar
                         * + 20px gap
                         * = 250px
                         */
                        width: "calc(100% - 250px)",
                        maxWidth: "none",
                        minWidth: 0,

                        marginLeft: "250px",
                        marginRight: 0,

                        paddingLeft: "8px",
                        paddingRight: "8px",
                        paddingTop: 0,
                        paddingBottom: 0,

                        height: "auto",
                        minHeight: 0,

                        boxSizing: "border-box",

                        overflowX: "hidden",
                        overflowY: "visible",

                        alignSelf: "flex-start",
                    }}
                >

                    <div
                        className="content-container"
                        style={{
                            width: "100%",
                            maxWidth: "none",
                            minWidth: 0,

                            margin: 0,
                            padding: 0,

                            height: "auto",
                            minHeight: 0,

                            overflowX: "visible",
                            overflowY: "visible",

                            boxSizing: "border-box",

                            alignSelf: "flex-start",
                        }}
                    >

                        {/* =================================================
                            HERO
                        ================================================= */}

                        <section
                            className="dashboard-hero"
                            style={{
                                width: "100%",
                                maxWidth: "none",
                                minWidth: 0,

                                margin: 0,

                                height: "auto",
                                minHeight: 0,

                                boxSizing: "border-box",
                                overflow: "hidden",
                            }}
                        >

                            <div
                                style={{
                                    minWidth: 0,
                                    maxWidth: "100%",
                                    boxSizing: "border-box",
                                }}
                            >

                                <span
                                    className="eyebrow light"
                                >
                                    YOUR CODING COMMAND CENTER
                                </span>


                                <h1>
                                    Welcome back,{" "}
                                    {
                                        name.split(" ")[0]
                                    }.
                                </h1>


                                <p>
                                    Keep your momentum. Solve deliberately,
                                    execute confidently, and turn consistency
                                    into measurable progress.
                                </p>


                                <div className="hero-actions">

                                    <Link
                                        to="/problems"
                                        className="primary-button"
                                    >
                                        Explore problem library
                                    </Link>


                                    <Link
                                        to="/submissions"
                                        className="hero-link"
                                    >
                                        View recent activity →
                                    </Link>

                                </div>

                            </div>


                            <div className="hero-orbit">

                                <div className="orbit-ring" />

                                <div className="orbit-core">
                                    CV
                                </div>

                            </div>

                        </section>


                        {/* =================================================
                            ERROR
                        ================================================= */}

                        {
                            error && (

                                <div
                                    className="alert error"
                                    style={{
                                        width: "100%",
                                        maxWidth: "none",
                                        boxSizing: "border-box",

                                        height: "auto",
                                        minHeight: 0,
                                    }}
                                >
                                    {error}
                                </div>

                            )
                        }


                        {/* =================================================
                            MAIN STATS
                        ================================================= */}

                        <section
                            className="stats-grid"
                            style={{
                                display: "grid",

                                gridTemplateColumns:
                                    "repeat(4, minmax(0, 1fr))",

                                width: "100%",
                                maxWidth: "none",
                                minWidth: 0,

                                boxSizing: "border-box",

                                marginTop: "16px",

                                marginBottom: 0,

                                height: "auto",
                                minHeight: 0,
                            }}
                        >

                            <div
                                className="stat-card"
                                style={{
                                    minWidth: 0,
                                    maxWidth: "100%",
                                    width: "100%",
                                    boxSizing: "border-box",
                                }}
                            >

                                <span>
                                    Problems solved
                                </span>

                                <strong>
                                    {
                                        loading
                                            ? "—"
                                            : stats.solved
                                    }
                                </strong>

                                <small>
                                    Unique accepted challenges
                                </small>

                            </div>


                            <div
                                className="stat-card"
                                style={{
                                    minWidth: 0,
                                    maxWidth: "100%",
                                    width: "100%",
                                    boxSizing: "border-box",
                                }}
                            >

                                <span>
                                    Acceptance rate
                                </span>

                                <strong>
                                    {
                                        loading
                                            ? "—"
                                            : `${stats.acceptance}%`
                                    }
                                </strong>

                                <small>
                                    Across all submissions
                                </small>

                            </div>


                            <div
                                className="stat-card streak-stat"
                                style={{
                                    minWidth: 0,
                                    maxWidth: "100%",
                                    width: "100%",
                                    boxSizing: "border-box",
                                }}
                            >

                                <span>
                                    Current streak
                                </span>

                                <strong>
                                    {
                                        loading
                                            ? "—"
                                            : `${streak.current} days`
                                    }
                                </strong>

                                <small>
                                    {
                                        streak.activeToday
                                            ? "Active today"
                                            : "Solve today to keep it alive"
                                    }
                                </small>

                            </div>


                            <div
                                className="stat-card reward-stat"
                                style={{
                                    minWidth: 0,
                                    maxWidth: "100%",
                                    width: "100%",
                                    boxSizing: "border-box",
                                }}
                            >

                                <span>
                                    CodeVignexa XP
                                </span>

                                <strong>
                                    {
                                        loading
                                            ? "—"
                                            : rewards.xp
                                    }
                                </strong>

                                <small>
                                    {
                                        rewards.unlocked.length
                                    } achievement
                                    {
                                        rewards.unlocked.length === 1
                                            ? ""
                                            : "s"
                                    } unlocked
                                </small>

                            </div>

                        </section>


                        {/* =================================================
                            HEATMAP
                        ================================================= */}

                        {
                            heatmap && (

                                <div
                                    className="heatmap-section-wrapper"
                                    style={{
                                        width: "100%",
                                        maxWidth: "none",
                                        minWidth: 0,

                                        margin: "0 0 20px 0",
                                        padding: 0,

                                        overflow: "visible",

                                        height: "auto",
                                        minHeight: 0,

                                        boxSizing: "border-box",
                                    }}
                                >

                                    <SubmissionHeatmap
                                        heatmap={
                                            heatmap
                                        }
                                    />

                                </div>

                            )
                        }


                        {/* =================================================
                            LANGUAGE USAGE
                        ================================================= */}

                        <div
                            className="language-section-wrapper"
                            style={{
                                width: "100%",
                                maxWidth: "none",
                                minWidth: 0,

                                margin: "0 0 24px 0",
                                padding: 0,

                                overflow: "visible",

                                height: "auto",
                                minHeight: 0,

                                boxSizing: "border-box",
                            }}
                        >

                            <LanguageUsageBreakdown
                                submissions={
                                    submissions
                                }
                            />

                        </div>


                        {/* =================================================
                            DASHBOARD GRID
                        ================================================= */}

                        <section
                            className="dashboard-grid"
                            style={{
                                display: "grid",

                                gridTemplateColumns:
                                    "minmax(0, 1.5fr) minmax(0, 1fr)",

                                width: "100%",
                                maxWidth: "none",
                                minWidth: 0,

                                boxSizing: "border-box",

                                height: "auto",
                                minHeight: 0,

                                alignItems: "start",
                                alignContent: "start",

                                gridAutoRows: "auto",

                                columnGap: "20px",
                                rowGap: "20px",
                            }}
                        >

                            {/* =================================================
                                RECOMMENDED QUEUE
                            ================================================= */}

                            <div
                                className="panel-card"
                                style={{
                                    minWidth: 0,
                                    maxWidth: "100%",
                                    width: "100%",

                                    height: "auto",
                                    minHeight: 0,

                                    boxSizing: "border-box",
                                    overflow: "hidden",

                                    marginBottom: 0,

                                    alignSelf: "start",
                                }}
                            >

                                <div
                                    className="section-heading"
                                    style={{
                                        minWidth: 0,
                                    }}
                                >

                                    <div
                                        style={{
                                            minWidth: 0,
                                        }}
                                    >

                                        <span className="eyebrow">
                                            RECOMMENDED QUEUE
                                        </span>

                                        <h2>
                                            Continue solving
                                        </h2>

                                    </div>


                                    <Link
                                        to="/problems"
                                        className="text-link"
                                    >
                                        View all →
                                    </Link>

                                </div>


                                {
                                    loading

                                        ? (

                                            <div className="loading-box">
                                                Loading challenges...
                                            </div>

                                        )

                                        : recommendations.length === 0

                                            ? (

                                                <div className="empty-box">
                                                    No problems available yet.
                                                </div>

                                            )

                                            : (

                                                <div
                                                    className="problem-list"
                                                    style={{
                                                        minWidth: 0,
                                                        maxWidth: "100%",
                                                        width: "100%",
                                                    }}
                                                >

                                                    {
                                                        recommendations.map(
                                                            (
                                                                problem
                                                            ) => {

                                                                const isSolved =
                                                                    solved.has(
                                                                        Number(
                                                                            problem.id
                                                                        )
                                                                    );


                                                                return (

                                                                    <Link
                                                                        key={
                                                                            problem.id
                                                                        }
                                                                        to={
                                                                            `/problems/${problem.id}`
                                                                        }
                                                                        className="problem-list-row"
                                                                        style={{
                                                                            minWidth: 0,
                                                                            maxWidth: "100%",
                                                                            width: "100%",
                                                                            boxSizing: "border-box",
                                                                        }}
                                                                    >

                                                                        <span
                                                                            className={
                                                                                `problem-state ${
                                                                                    isSolved
                                                                                        ? "solved"
                                                                                        : "pending"
                                                                                }`
                                                                            }
                                                                        >
                                                                            {
                                                                                isSolved
                                                                                    ? "✓"
                                                                                    : "⌛"
                                                                            }
                                                                        </span>


                                                                        <span
                                                                            className="problem-main"
                                                                            style={{
                                                                                minWidth: 0,
                                                                                maxWidth: "100%",
                                                                                overflow: "hidden",
                                                                            }}
                                                                        >

                                                                            <strong
                                                                                style={{
                                                                                    display: "block",
                                                                                    minWidth: 0,
                                                                                    overflow: "hidden",
                                                                                    textOverflow: "ellipsis",
                                                                                    whiteSpace: "nowrap",
                                                                                }}
                                                                            >
                                                                                {
                                                                                    problem.title
                                                                                }
                                                                            </strong>


                                                                            <small
                                                                                style={{
                                                                                    display: "block",
                                                                                    minWidth: 0,
                                                                                    overflow: "hidden",
                                                                                    textOverflow: "ellipsis",
                                                                                    whiteSpace: "nowrap",
                                                                                }}
                                                                            >

                                                                                {
                                                                                    getTopics(
                                                                                        problem
                                                                                    )[0] ||
                                                                                    "DSA"
                                                                                }

                                                                                {" · "}

                                                                                {
                                                                                    getApproaches(
                                                                                        problem
                                                                                    )[0] ||
                                                                                    "Problem solving"
                                                                                }

                                                                            </small>

                                                                        </span>


                                                                        <span
                                                                            className={
                                                                                difficultyClass(
                                                                                    problem.difficulty
                                                                                )
                                                                            }
                                                                        >
                                                                            {
                                                                                problem.difficulty ||
                                                                                "—"
                                                                            }
                                                                        </span>


                                                                        <span className="row-arrow">
                                                                            →
                                                                        </span>

                                                                    </Link>

                                                                );

                                                            }
                                                        )
                                                    }

                                                </div>

                                            )
                                }

                            </div>


                            {/* =================================================
                                PROGRESS SNAPSHOT
                            ================================================= */}

                            <aside
                                className="panel-card progress-card"
                                style={{
                                    minWidth: 0,
                                    maxWidth: "100%",
                                    width: "100%",

                                    height: "100%",
                                    minHeight: 0,

                                    boxSizing: "border-box",
                                    overflow: "hidden",

                                    marginBottom: 0,

                                    alignSelf: "stretch",

                                    display: "flex",
                                    flexDirection: "column",
                                }}
                            >

                                <div
                                    className="section-heading"
                                    style={{
                                        minWidth: 0,
                                    }}
                                >

                                    <div
                                        style={{
                                            minWidth: 0,
                                        }}
                                    >

                                        <span className="eyebrow">
                                            PERFORMANCE
                                        </span>

                                        <h2>
                                            Progress snapshot
                                        </h2>

                                    </div>

                                </div>


                                <div className="progress-line">

                                    <span>
                                        Library completion
                                    </span>

                                    <strong>
                                        {
                                            problems.length
                                                ?
                                                Math.round(
                                                    (
                                                        stats.solved /
                                                        problems.length
                                                    ) * 100
                                                )
                                                :
                                                0
                                        }%
                                    </strong>

                                </div>


                                <div className="progress-track">

                                    <span
                                        style={{
                                            width:
                                                `${
                                                    problems.length
                                                        ?
                                                        Math.min(
                                                            (
                                                                stats.solved /
                                                                problems.length
                                                            ) * 100,
                                                            100
                                                        )
                                                        :
                                                        0
                                                }%`,
                                        }}
                                    />

                                </div>


                                <div className="progress-line">

                                    <span>
                                        Best streak
                                    </span>

                                    <strong>
                                        {
                                            streak.best
                                        } days
                                    </strong>

                                </div>


                                <div className="progress-track">

                                    <span
                                        style={{
                                            width:
                                                `${Math.min(
                                                    (
                                                        streak.best /
                                                        30
                                                    ) * 100,
                                                    100
                                                )}%`,
                                        }}
                                    />

                                </div>


                                {/* =================================================
                                    REWARD HIGHLIGHT
                                ================================================= */}

                                <div
                                    className="reward-highlight"
                                    style={{
                                        minWidth: 0,
                                        maxWidth: "100%",
                                        boxSizing: "border-box",
                                    }}
                                >

                                    <span className="reward-badge">
                                        ★
                                    </span>


                                    <div
                                        style={{
                                            minWidth: 0,
                                            maxWidth: "100%",
                                            overflow: "hidden",
                                        }}
                                    >

                                        <strong
                                            style={{
                                                display: "block",
                                                overflow: "hidden",
                                                textOverflow: "ellipsis",
                                            }}
                                        >

                                            {
                                                rewards.next
                                                    ?
                                                    `${rewards.next[0] -
                                                        rewards.solved
                                                    } more solve${
                                                        rewards.next[0] -
                                                        rewards.solved === 1
                                                            ? ""
                                                            : "s"
                                                    } to ${
                                                        rewards.next[1]
                                                    }`
                                                    :
                                                    "All milestones unlocked"
                                            }

                                        </strong>


                                        <p>
                                            Every unique accepted problem earns{" "}
                                            <b>
                                                +50 XP
                                            </b>.
                                        </p>

                                    </div>

                                </div>


                                {/* =================================================
                                    ACHIEVEMENT AREA
                                ================================================= */}

                                <div className="achievement-space">

                                    <div className="achievement-space-content">

                                        <div className="achievement-orb">
                                            ✦
                                        </div>


                                        <div className="achievement-copy">

                                            <strong>
                                                Keep building your streak
                                            </strong>

                                            <span>
                                                Consistency unlocks more CodeVignexa achievements.
                                            </span>

                                        </div>

                                    </div>

                                </div>


                                {/* =================================================
                                    CERTIFICATE
                                ================================================= */}

                                <Link
                                    to="/certificate"
                                    className="certificate-link"
                                    style={{
                                        marginTop: "18px",
                                    }}
                                >
                                    View achievement certificate →
                                </Link>

                            </aside>

                        </section>


                        {/* =================================================
                            RECENT SUBMISSIONS
                        ================================================= */}

                        <section
                            className="panel-card"
                            style={{
                                width: "100%",
                                maxWidth: "none",
                                minWidth: 0,

                                height: "auto",
                                minHeight: 0,

                                boxSizing: "border-box",
                                overflow: "hidden",

                                marginBottom: 0,
                                paddingBottom: 0,

                                alignSelf: "flex-start",
                            }}
                        >

                            <div
                                className="section-heading"
                                style={{
                                    minWidth: 0,
                                    maxWidth: "100%",
                                }}
                            >

                                <div
                                    style={{
                                        minWidth: 0,
                                    }}
                                >

                                    <span className="eyebrow">
                                        RECENT ACTIVITY
                                    </span>

                                    <h2>
                                        Latest submissions
                                    </h2>

                                </div>


                                <Link
                                    to="/submissions"
                                    className="text-link"
                                >
                                    Full history →
                                </Link>

                            </div>


                            {
                                recent.length === 0

                                    ? (

                                        <div className="empty-box">
                                            No submissions yet.
                                            Solve your first problem.
                                        </div>

                                    )

                                    : (

                                        <div
                                            className="table-wrap"
                                            style={{
                                                width: "100%",
                                                maxWidth: "100%",
                                                minWidth: 0,

                                                overflowX: "auto",
                                                overflowY: "hidden",

                                                boxSizing: "border-box",

                                                WebkitOverflowScrolling:
                                                    "touch",

                                                marginBottom: 0,
                                            }}
                                        >

                                            <table
                                                className="data-table"
                                                style={{
                                                    width: "100%",
                                                    minWidth: "650px",
                                                }}
                                            >

                                                <thead>

                                                    <tr>

                                                        <th>
                                                            Problem
                                                        </th>

                                                        <th>
                                                            Language
                                                        </th>

                                                        <th>
                                                            Status
                                                        </th>

                                                        <th>
                                                            Runtime
                                                        </th>

                                                        <th>
                                                            Submitted
                                                        </th>

                                                    </tr>

                                                </thead>


                                                <tbody>

                                                    {
                                                        recent.map(
                                                            (
                                                                submission
                                                            ) => {

                                                                const [
                                                                    cls,
                                                                    icon,
                                                                    label,
                                                                ] =
                                                                    statusMeta(
                                                                        submission.status
                                                                    );


                                                                return (

                                                                    <tr
                                                                        key={
                                                                            submission.id
                                                                        }
                                                                    >

                                                                        <td>

                                                                            <Link
                                                                                className="table-link"
                                                                                to={
                                                                                    `/problems/${submission.problemId}/submit`
                                                                                }
                                                                            >
                                                                                {
                                                                                    submission.problemTitle ||
                                                                                    `Problem #${submission.problemId}`
                                                                                }
                                                                            </Link>

                                                                        </td>


                                                                        <td>
                                                                            {
                                                                                submission.language ||
                                                                                "—"
                                                                            }
                                                                        </td>


                                                                        <td>

                                                                            <span
                                                                                className={
                                                                                    cls
                                                                                }
                                                                            >
                                                                                {
                                                                                    icon
                                                                                }{" "}
                                                                                {
                                                                                    label
                                                                                }
                                                                            </span>

                                                                        </td>


                                                                        <td>
                                                                            {
                                                                                submission.executionTime ??
                                                                                0
                                                                            }{" "}
                                                                            ms
                                                                        </td>


                                                                        <td>
                                                                            {
                                                                                submission.submittedAt
                                                                                    ?
                                                                                    new Date(
                                                                                        submission.submittedAt
                                                                                    ).toLocaleString()
                                                                                    :
                                                                                    "—"
                                                                            }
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

                        </section>

                    </div>

                </main>

            </div>

        </>

    );

}