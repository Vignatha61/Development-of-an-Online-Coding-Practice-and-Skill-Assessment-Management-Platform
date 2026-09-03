import {
    useEffect,
    useMemo,
    useRef,
    useState,
} from "react";

import Navbar from "../components/Navbar";

import {
    getCurrentUser,
} from "../services/userService";

import {
    getUserSubmissions,
} from "../services/submissionService";

import {
    getGlobalLeaderboard,
} from "../services/leaderboardService";

import {
    calculateStreak,
    getRewardSnapshot,
} from "../utils/progressUtils";

import html2canvas from "html2canvas";
import jsPDF from "jspdf";


// =========================================================
// CONSTANTS
// =========================================================

const REQUIRED_SOLVED = 10;


// =========================================================
// COMPONENT
// =========================================================

export default function Certificate() {

    // =====================================================
    // STATE
    // =====================================================

    const [user, setUser] = useState(null);

    const [submissions, setSubmissions] = useState([]);

    const [leaderboard, setLeaderboard] = useState([]);

    const [loading, setLoading] = useState(true);

    const [error, setError] = useState("");

    const [exporting, setExporting] = useState(false);

    const [printing, setPrinting] = useState(false);


    // =====================================================
    // CERTIFICATE REFERENCE
    // =====================================================

    const certificateRef = useRef(null);


    // =====================================================
    // LOAD DATA
    // =====================================================

    useEffect(() => {

        let active = true;


        const loadCertificateData = async () => {

            try {

                setLoading(true);

                setError("");


                // =================================================
                // CURRENT USER
                // =================================================

                const userResponse =
                    await getCurrentUser();


                if (!userResponse?.data) {

                    throw new Error(
                        "Unable to load current user."
                    );

                }


                const currentUser =
                    userResponse.data;


                // =================================================
                // SUBMISSIONS + LEADERBOARD
                // =================================================

                const [
                    submissionsResponse,
                    leaderboardResponse,
                ] = await Promise.all([

                    getUserSubmissions(
                        currentUser.id
                    ),

                    getGlobalLeaderboard(),

                ]);


                if (!active) {
                    return;
                }


                // =================================================
                // USER
                // =================================================

                setUser(
                    currentUser
                );


                // =================================================
                // SUBMISSIONS
                // =================================================

                const submissionData =
                    Array.isArray(
                        submissionsResponse?.data
                    )
                        ? submissionsResponse.data
                        : [];


                setSubmissions(
                    submissionData
                );


                // =================================================
                // LEADERBOARD
                // =================================================

                const leaderboardData =
                    leaderboardResponse?.data;


                if (
                    Array.isArray(
                        leaderboardData
                    )
                ) {

                    setLeaderboard(
                        leaderboardData
                    );

                }

                else if (
                    Array.isArray(
                        leaderboardData?.content
                    )
                ) {

                    setLeaderboard(
                        leaderboardData.content
                    );

                }

                else {

                    setLeaderboard([]);

                }

            }

            catch (err) {

                console.error(
                    "Certificate loading failed:",
                    err
                );


                if (active) {

                    setError(

                        err?.response?.data?.message ||

                        "Unable to load certificate information."

                    );

                }

            }

            finally {

                if (active) {

                    setLoading(false);

                }

            }

        };


        loadCertificateData();


        return () => {

            active = false;

        };

    }, []);


    // =========================================================
    // REWARDS
    // =========================================================

    const rewards = useMemo(

        () => {

            try {

                const snapshot =
                    getRewardSnapshot(
                        submissions
                    );


                return {

                    solved:
                        Number(
                            snapshot?.solved || 0
                        ),

                    xp:
                        Number(
                            snapshot?.xp || 0
                        ),

                };

            }

            catch (err) {

                console.error(
                    "Reward calculation failed:",
                    err
                );


                return {

                    solved: 0,

                    xp: 0,

                };

            }

        },

        [
            submissions,
        ]

    );


    // =========================================================
    // STREAK
    // =========================================================

    const streak = useMemo(

        () => {

            try {

                const result =
                    calculateStreak(
                        submissions
                    );


                return {

                    best:
                        Number(
                            result?.best || 0
                        ),

                };

            }

            catch (err) {

                console.error(
                    "Streak calculation failed:",
                    err
                );


                return {
                    best: 0,
                };

            }

        },

        [
            submissions,
        ]

    );


    // =========================================================
    // ELIGIBILITY
    //
    // IMPORTANT:
    // Certificate is unlocked ONLY when 10 unique
    // accepted/solved problems have been completed.
    // =========================================================

    const solvedProblems =
        Math.max(
            0,
            rewards.solved
        );


    const eligible =
        solvedProblems >= REQUIRED_SOLVED;


    const remainingProblems =
        Math.max(
            REQUIRED_SOLVED -
            solvedProblems,
            0
        );


    const progressPercentage =
        Math.min(

            100,

            Math.round(

                (
                    solvedProblems /
                    REQUIRED_SOLVED
                ) *
                100

            )

        );


    // =========================================================
    // FULL NAME
    // =========================================================

    const fullName =

        user?.fullName?.trim() ||

        user?.name?.trim() ||

        user?.username?.trim() ||

        "CodeVignexa Coder";


    // =========================================================
    // USERNAME
    // =========================================================

    const username =
        user?.username || "";


    // =========================================================
    // GLOBAL RANK
    // =========================================================

    const userRank = useMemo(

        () => {

            if (
                !leaderboard.length ||
                !user
            ) {

                return null;

            }


            // =================================================
            // MATCH BY USER ID
            // =================================================

            const byId =
                leaderboard.find(

                    (entry) =>

                        Number(
                            entry?.userId
                        ) ===

                        Number(
                            user?.id
                        )

                );


            if (
                byId &&
                byId.rank !== null &&
                byId.rank !== undefined
            ) {

                return Number(
                    byId.rank
                );

            }


            // =================================================
            // FALLBACK: USERNAME
            // =================================================

            const byUsername =
                leaderboard.find(

                    (entry) =>

                        String(
                            entry?.username || ""
                        ).trim().toLowerCase() ===

                        String(
                            user?.username || ""
                        ).trim().toLowerCase()

                );


            if (
                byUsername &&
                byUsername.rank !== null &&
                byUsername.rank !== undefined
            ) {

                return Number(
                    byUsername.rank
                );

            }


            return null;

        },

        [
            leaderboard,
            user,
        ]

    );


    // =========================================================
    // RANK LABEL
    // =========================================================

    const rankLabel =

        userRank

            ? `#${userRank}`

            : "—";


    // =========================================================
    // CERTIFICATE DATE
    // =========================================================

    const certificateDate =

        new Date().toLocaleDateString(

            "en-IN",

            {
                day: "2-digit",
                month: "long",
                year: "numeric",
            }

        );


    // =========================================================
    // MEDAL
    // =========================================================

    const rankMedal =

        userRank === 1

            ? "🥇"

            : userRank === 2

                ? "🥈"

                : userRank === 3

                    ? "🥉"

                    : "★";


    // =========================================================
    // SAFE FILE NAME
    // =========================================================

    const getCertificateFileName = () => {

        const safeUsername =

            String(

                username ||

                fullName ||

                "coder"

            )

                .trim()

                .replace(
                    /[^a-zA-Z0-9_-]+/g,
                    "_"
                )

                .replace(
                    /^_+|_+$/g,
                    "");


        return (

            `CodeVignexa_Certificate_${
                safeUsername || "coder"
            }.pdf`

        );

    };


    // =========================================================
    // WAIT FOR RENDER
    // =========================================================

    const waitForCertificateRender =
        async () => {

            await new Promise(
                (resolve) =>

                    requestAnimationFrame(

                        () =>

                            requestAnimationFrame(
                                resolve
                            )

                    )

            );


            if (
                document.fonts &&
                document.fonts.ready
            ) {

                try {

                    await document.fonts.ready;

                }

                catch (_) {

                    // Ignore font loading error.

                }

            }


            await new Promise(
                (resolve) =>

                    setTimeout(
                        resolve,
                        150
                    )

            );

        };


    // =========================================================
    // CREATE CERTIFICATE CANVAS
    // =========================================================

    const createCertificateCanvas =
        async () => {

            // =================================================
            // SECURITY CHECK
            //
            // Certificate must NEVER be exported unless
            // the user has solved 10 unique problems.
            // =================================================

            if (!eligible) {

                throw new Error(

                    `Certificate is locked. Solve ${
                        remainingProblems
                    } more unique problem${
                        remainingProblems === 1
                            ? ""
                            : "s"
                    } successfully.`

                );

            }


            const certificate =
                certificateRef.current;


            if (!certificate) {

                throw new Error(
                    "Certificate element was not found."
                );

            }


            const computedStyle =
                window.getComputedStyle(
                    certificate
                );


            if (
                computedStyle.display === "none" ||
                computedStyle.visibility === "hidden"
            ) {

                throw new Error(
                    "Certificate is not visible."
                );

            }


            await waitForCertificateRender();


            // =================================================
            // CAPTURE ONLY CERTIFICATE
            // =================================================

            const canvas =
                await html2canvas(

                    certificate,

                    {

                        scale:

                            Math.min(

                                3,

                                Math.max(

                                    2,

                                    window.devicePixelRatio || 1

                                )

                            ),

                        useCORS: true,

                        allowTaint: false,

                        backgroundColor:
                            "#ffffff",

                        logging: false,

                        imageTimeout:
                            15000,

                        removeContainer:
                            true,

                        foreignObjectRendering:
                            false,

                        scrollX:
                            0,

                        scrollY:
                            -window.scrollY,

                        windowWidth:
                            document.documentElement.clientWidth,

                        windowHeight:
                            document.documentElement.clientHeight,

                    }

                );


            if (
                !canvas ||
                canvas.width <= 0 ||
                canvas.height <= 0
            ) {

                throw new Error(
                    "Certificate image could not be generated."
                );

            }


            return canvas;

        };


    // =========================================================
    // SAVE PDF BLOB
    // =========================================================

    const savePdfBlob =
        async (
            pdfBlob,
            fileName
        ) => {

            // =================================================
            // MODERN CHROME / EDGE
            // =================================================

            if (
                "showSaveFilePicker" in window
            ) {

                try {

                    const fileHandle =

                        await window.showSaveFilePicker(

                            {

                                suggestedName:
                                    fileName,

                                startIn:
                                    "desktop",

                                types: [

                                    {

                                        description:
                                            "PDF Document",

                                        accept: {

                                            "application/pdf":
                                                [
                                                    ".pdf",
                                                ],

                                        },

                                    },

                                ],

                                excludeAcceptAllOption:
                                    false,

                            }

                        );


                    const writable =
                        await fileHandle.createWritable();


                    await writable.write(
                        pdfBlob
                    );


                    await writable.close();


                    return true;

                }

                catch (error) {

                    if (
                        error?.name ===
                        "AbortError"
                    ) {

                        return false;

                    }


                    console.warn(
                        "Desktop save picker unavailable:",
                        error
                    );

                }

            }


            // =================================================
            // FALLBACK
            // =================================================

            const blobUrl =
                URL.createObjectURL(
                    pdfBlob
                );


            const anchor =
                document.createElement(
                    "a"
                );


            anchor.href =
                blobUrl;

            anchor.download =
                fileName;

            anchor.style.display =
                "none";


            document.body.appendChild(
                anchor
            );


            anchor.click();


            document.body.removeChild(
                anchor
            );


            setTimeout(

                () =>
                    URL.revokeObjectURL(
                        blobUrl
                    ),

                1000

            );


            return true;

        };


    // =========================================================
    // CREATE PDF
    // =========================================================

    const createCertificatePdf =
        async () => {

            // =================================================
            // DOUBLE SAFETY CHECK
            // =================================================

            if (!eligible) {

                throw new Error(
                    "Certificate is locked."
                );

            }


            const canvas =
                await createCertificateCanvas();


            // =================================================
            // A4 LANDSCAPE
            // =================================================

            const pdf =
                new jsPDF(

                    {

                        orientation:
                            "landscape",

                        unit:
                            "mm",

                        format:
                            "a4",

                        compress:
                            true,

                    }

                );


            const pageWidth =
                pdf.internal.pageSize.getWidth();


            const pageHeight =
                pdf.internal.pageSize.getHeight();


            const margin = 6;


            const availableWidth =
                pageWidth -
                margin * 2;


            const availableHeight =
                pageHeight -
                margin * 2;


            // =================================================
            // PRESERVE ASPECT RATIO
            // =================================================

            const canvasWidth =
                canvas.width;


            const canvasHeight =
                canvas.height;


            const ratio =
                canvasWidth /
                canvasHeight;


            let pdfWidth =
                availableWidth;


            let pdfHeight =
                pdfWidth /
                ratio;


            if (
                pdfHeight >
                availableHeight
            ) {

                pdfHeight =
                    availableHeight;


                pdfWidth =
                    pdfHeight *
                    ratio;

            }


            // =================================================
            // CENTER ON PAGE
            // =================================================

            const x =
                (
                    pageWidth -
                    pdfWidth
                ) /
                2;


            const y =
                (
                    pageHeight -
                    pdfHeight
                ) /
                2;


            // =================================================
            // HIGH QUALITY PNG
            // =================================================

            const imageData =
                canvas.toDataURL(
                    "image/png",
                    1.0
                );


            // =================================================
            // ADD ONLY CERTIFICATE
            // =================================================

            pdf.addImage(

                imageData,

                "PNG",

                x,

                y,

                pdfWidth,

                pdfHeight,

                undefined,

                "FAST"

            );


            return pdf.output(
                "blob"
            );

        };


    // =========================================================
    // SAVE CERTIFICATE
    // =========================================================

    const handleSavePdf =
        async () => {

            // =================================================
            // NEVER ALLOW BEFORE 10 SOLVED
            // =================================================

            if (!eligible) {

                alert(

                    `Certificate is locked.\n\n` +

                    `Solve ${
                        remainingProblems
                    } more unique problem${
                        remainingProblems === 1
                            ? ""
                            : "s"
                    } successfully to unlock it.`

                );

                return;

            }


            if (exporting) {
                return;
            }


            if (!certificateRef.current) {

                alert(
                    "Certificate is not ready yet."
                );

                return;

            }


            try {

                setExporting(true);


                const pdfBlob =
                    await createCertificatePdf();


                const fileName =
                    getCertificateFileName();


                const saved =
                    await savePdfBlob(

                        pdfBlob,

                        fileName

                    );


                if (saved) {

                    console.log(
                        `Certificate saved successfully as ${fileName}`
                    );

                }

            }

            catch (error) {

                console.error(
                    "Certificate PDF generation failed:",
                    error
                );


                alert(

                    "Unable to create the certificate PDF.\n\n" +

                    (
                        error?.message ||
                        "Please try again."
                    )

                );

            }

            finally {

                setExporting(false);

            }

        };


    // =========================================================
    // PRINT CERTIFICATE
    // =========================================================

    const handlePrint =
        async () => {

            // =================================================
            // NEVER ALLOW BEFORE 10 SOLVED
            // =================================================

            if (!eligible) {

                alert(

                    `Certificate is locked.\n\n` +

                    `Solve ${
                        remainingProblems
                    } more unique problem${
                        remainingProblems === 1
                            ? ""
                            : "s"
                    } successfully to unlock it.`

                );

                return;

            }


            if (printing) {
                return;
            }


            if (!certificateRef.current) {

                alert(
                    "Certificate is not ready yet."
                );

                return;

            }


            try {

                setPrinting(true);


                const canvas =
                    await createCertificateCanvas();


                const imageData =
                    canvas.toDataURL(
                        "image/png",
                        1.0
                    );


                // =================================================
                // PRINT WINDOW
                // =================================================

                const printWindow =
                    window.open(

                        "",

                        "_blank",

                        "width=1400,height=1000"

                    );


                if (!printWindow) {

                    throw new Error(

                        "Pop-up was blocked. " +
                        "Please allow pop-ups for CodeVignexa."

                    );

                }


                printWindow.document.open();


                printWindow.document.write(

                    `

                    <!DOCTYPE html>

                    <html>

                    <head>

                        <meta charset="UTF-8" />

                        <title>
                            ${getCertificateFileName()}
                        </title>

                        <style>

                            * {
                                box-sizing: border-box;
                            }

                            html,
                            body {

                                margin: 0;

                                padding: 0;

                                width: 100%;

                                height: 100%;

                                background: #ffffff;

                            }

                            body {

                                display: flex;

                                align-items: center;

                                justify-content: center;

                            }

                            .certificate-print-image {

                                width: 100%;

                                max-width: 1120px;

                                height: auto;

                                display: block;

                            }

                            @page {

                                size: A4 landscape;

                                margin: 0;

                            }

                            @media print {

                                html,
                                body {

                                    width: 297mm;

                                    height: 210mm;

                                    margin: 0;

                                    padding: 0;

                                }

                                body {

                                    display: flex;

                                    align-items: center;

                                    justify-content: center;

                                }

                                .certificate-print-image {

                                    width: 285mm;

                                    height: auto;

                                    max-width: none;

                                }

                            }

                        </style>

                    </head>

                    <body>

                        <img

                            class="certificate-print-image"

                            src="${imageData}"

                            alt="CodeVignexa Certificate"

                        />

                    </body>

                    </html>

                    `

                );


                printWindow.document.close();


                // =================================================
                // WAIT FOR PRINT CONTENT
                // =================================================

                await new Promise(

                    (resolve) =>

                        setTimeout(
                            resolve,
                            500
                        )

                );


                printWindow.focus();


                printWindow.print();


                printWindow.onafterprint =
                    () => {

                        setTimeout(

                            () => {

                                try {

                                    printWindow.close();

                                }

                                catch (_) {

                                    // Ignore.

                                }

                            },

                            300

                        );

                    };


            }

            catch (error) {

                console.error(
                    "Certificate printing failed:",
                    error
                );


                alert(

                    error?.message ||

                    "Unable to print certificate."

                );

            }

            finally {

                setPrinting(false);

            }

        };


    // =========================================================
    // LOADING
    // =========================================================

    if (loading) {

        return (

            <div className="app-shell certificate-page">

                <Navbar />

                <main className="main-content">

                    <div className="content-container">

                        <div className="certificate-page-loading">

                            <div className="certificate-loading-spinner" />

                            <h2>
                                Preparing your certificate...
                            </h2>

                            <p>
                                Loading your achievements and leaderboard rank.
                            </p>

                        </div>

                    </div>

                </main>

            </div>

        );

    }


    // =========================================================
    // ERROR
    // =========================================================

    if (error) {

        return (

            <div className="app-shell certificate-page">

                <Navbar />

                <main className="main-content">

                    <div className="content-container">

                        <div className="certificate-error">

                            <div className="certificate-error-icon">
                                !
                            </div>

                            <h2>
                                Certificate unavailable
                            </h2>

                            <p>
                                {error}
                            </p>

                            <button
                                type="button"
                                className="secondary-button"
                                onClick={() =>
                                    window.location.reload()
                                }
                            >
                                Try again
                            </button>

                        </div>

                    </div>

                </main>

            </div>

        );

    }


    // =========================================================
    // MAIN RENDER
    // =========================================================

    return (

        <div className="app-shell certificate-page">

            <Navbar />


            <main className="main-content">

                <div className="content-container">


                    {/* =================================================
                        HEADER
                    ================================================= */}

                    <div className="certificate-page-heading">

                        <div>

                            <span className="eyebrow">
                                ACHIEVEMENT
                            </span>

                            <h1>
                                Certificate of completion
                            </h1>

                            <p>
                                A professional record of your
                                CodeVignexa problem-solving journey.
                            </p>

                        </div>


                        {/* =================================================
                            BUTTONS
                            Disabled until 10 solved.
                        ================================================= */}

                        <div className="certificate-action-group">

                            <button
                                type="button"
                                className="secondary-button certificate-print-button"
                                onClick={handlePrint}
                                disabled={
                                    !eligible ||
                                    printing ||
                                    exporting
                                }
                                title={
                                    !eligible
                                        ? `Solve ${remainingProblems} more problem${
                                            remainingProblems === 1
                                                ? ""
                                                : "s"
                                        } to unlock`
                                        : "Print certificate"
                                }
                            >

                                {printing

                                    ? "Preparing Print..."

                                    : "Print Certificate"

                                }

                            </button>


                            <button
                                type="button"
                                className="certificate-save-button"
                                onClick={handleSavePdf}
                                disabled={
                                    !eligible ||
                                    exporting ||
                                    printing
                                }
                                title={
                                    !eligible
                                        ? `Solve ${remainingProblems} more problem${
                                            remainingProblems === 1
                                                ? ""
                                                : "s"
                                        } to unlock`
                                        : "Save certificate as PDF"
                                }
                            >

                                {exporting

                                    ? "Generating PDF..."

                                    : "Save Certificate as PDF"

                                }

                            </button>

                        </div>

                    </div>


                    {/* =================================================
                        LOCKED / UNLOCKED STATUS
                    ================================================= */}

                    <div
                        className={

                            `certificate-status ${
                                eligible

                                    ? "certificate-status-unlocked"

                                    : "certificate-status-locked"

                            }`

                        }
                    >

                        <div className="certificate-status-icon">

                            {
                                eligible
                                    ? "✓"
                                    : "🔒"
                            }

                        </div>


                        <div className="certificate-status-content">

                            <strong>

                                {

                                    eligible

                                        ? "Certificate unlocked"

                                        : "Certificate locked"

                                }

                            </strong>


                            <span>

                                {

                                    eligible

                                        ? "You have successfully completed the required milestone. Your certificate is now available."

                                        : `Solve ${remainingProblems} more unique problem${
                                            remainingProblems === 1
                                                ? ""
                                                : "s"
                                        } successfully to unlock your certificate.`

                                }

                            </span>

                        </div>

                    </div>


                    {/* =================================================
                        LOCKED STATE
                        
                        IMPORTANT:
                        The certificate itself is NOT rendered here.
                        ================================================= */}

                    {!eligible && (

                        <section className="certificate-locked-panel">

                            <div className="certificate-lock-visual">

                                <div className="certificate-lock-circle">
                                    🔒
                                </div>

                            </div>


                            <div className="certificate-lock-content">

                                <span className="certificate-lock-eyebrow">
                                    CERTIFICATE REQUIREMENT
                                </span>

                                <h2>
                                    Complete 10 successful problems
                                </h2>

                                <p>
                                    Your official CodeVignexa certificate
                                    will appear here after you solve
                                    10 unique problems successfully.
                                </p>


                                {/* =================================================
                                    PROGRESS
                                ================================================= */}

                                <div className="certificate-progress-section">

                                    <div className="certificate-progress-top">

                                        <strong>
                                            {solvedProblems} / {REQUIRED_SOLVED}
                                        </strong>

                                        <span>
                                            {progressPercentage}%
                                        </span>

                                    </div>


                                    <div className="certificate-progress-track">

                                        <div
                                            className="certificate-progress-fill"
                                            style={{
                                                width:
                                                    `${progressPercentage}%`,
                                            }}
                                        />

                                    </div>


                                    <div className="certificate-progress-bottom">

                                        <span>
                                            Successfully solved
                                        </span>

                                        <span>

                                            {remainingProblems > 0

                                                ? `${remainingProblems} more to unlock`

                                                : "Ready to unlock"

                                            }

                                        </span>

                                    </div>

                                </div>


                                {/* =================================================
                                    REQUIREMENTS
                                ================================================= */}

                                <div className="certificate-requirement-grid">

                                    <div className="certificate-requirement-item">

                                        <div className="requirement-icon">
                                            ✓
                                        </div>

                                        <div>

                                            <strong>
                                                Unique problems
                                            </strong>

                                            <span>
                                                Each problem counts once
                                            </span>

                                        </div>

                                    </div>


                                    <div className="certificate-requirement-item">

                                        <div className="requirement-icon">
                                            ✓
                                        </div>

                                        <div>

                                            <strong>
                                                Accepted solutions
                                            </strong>

                                            <span>
                                                The solution must pass successfully
                                            </span>

                                        </div>

                                    </div>


                                    <div className="certificate-requirement-item">

                                        <div className="requirement-icon">
                                            🔒
                                        </div>

                                        <div>

                                            <strong>
                                                Certificate access
                                            </strong>

                                            <span>
                                                Unlocks automatically at 10
                                            </span>

                                        </div>

                                    </div>

                                </div>

                            </div>

                        </section>

                    )}


                    {/* =================================================
                        UNLOCKED CERTIFICATE
                        
                        IMPORTANT:
                        This entire section exists ONLY after
                        10 successful unique problems.
                        ================================================= */}

                    {eligible && (

                        <>

                            <div className="certificate-wrapper">

                                <article
                                    ref={certificateRef}
                                    className="professional-certificate"
                                >

                                    <div className="certificate-frame-outer">

                                        <div className="certificate-frame-inner">


                                            {/* =================================
                                                BRAND
                                            ================================= */}

                                            <div className="certificate-top-brand">

                                                <div className="certificate-brand-left">

                                                    <div className="certificate-brand-symbol">
                                                        CV
                                                    </div>


                                                    <div>

                                                        <strong>
                                                            CodeVignexa
                                                        </strong>

                                                        <span>
                                                            Code. Solve. Execute. Achieve.
                                                        </span>

                                                    </div>

                                                </div>


                                                <div className="certificate-record">
                                                    ACHIEVEMENT RECORD
                                                </div>

                                            </div>


                                            <div className="certificate-line" />


                                            {/* =================================
                                                TITLE
                                            ================================= */}

                                            <div className="certificate-title-area">

                                                <span className="certificate-kicker">
                                                    CERTIFICATE OF
                                                </span>


                                                <h2>

                                                    ALGORITHMIC
                                                    <br />
                                                    PROBLEM SOLVING

                                                </h2>


                                                <div className="certificate-title-line" />

                                            </div>


                                            {/* =================================
                                                RECIPIENT
                                            ================================= */}

                                            <div className="certificate-recipient">

                                                <p>
                                                    This certificate is proudly
                                                    presented to
                                                </p>


                                                <h3>
                                                    {fullName}
                                                </h3>


                                                {username && (

                                                    <span className="certificate-username">
                                                        @{username}
                                                    </span>

                                                )}


                                                <p>

                                                    for demonstrating consistency,
                                                    technical problem-solving ability,
                                                    and dedication to algorithmic
                                                    programming challenges.

                                                </p>

                                            </div>


                                            {/* =================================
                                                RANK BADGE
                                            ================================= */}

                                            <div className="certificate-achievement-badge">

                                                <div className="certificate-medal-ring">

                                                    <div className="certificate-medal-core">
                                                        {rankMedal}
                                                    </div>

                                                </div>


                                                <span>
                                                    GLOBAL
                                                </span>

                                                <strong>
                                                    RANK {rankLabel}
                                                </strong>

                                            </div>


                                            {/* =================================
                                                METRICS
                                            ================================= */}

                                            <div className="certificate-metrics">


                                                <div className="certificate-metric">

                                                    <strong>
                                                        {rewards.solved}
                                                    </strong>

                                                    <span>
                                                        Problems Solved
                                                    </span>

                                                </div>


                                                <div className="certificate-metric">

                                                    <strong>
                                                        {rewards.xp}
                                                    </strong>

                                                    <span>
                                                        XP Earned
                                                    </span>

                                                </div>


                                                <div className="certificate-metric">

                                                    <strong>
                                                        {streak.best}
                                                    </strong>

                                                    <span>
                                                        Best Streak
                                                    </span>

                                                </div>


                                                <div className="certificate-metric">

                                                    <strong>
                                                        {rankLabel}
                                                    </strong>

                                                    <span>
                                                        Global Rank
                                                    </span>

                                                </div>

                                            </div>


                                            {/* =================================
                                                FOOTER
                                            ================================= */}

                                            <div className="certificate-footer">


                                                <div className="certificate-signature">

                                                    <span className="certificate-signature-line" />

                                                    <strong>
                                                        CodeVignexa
                                                    </strong>

                                                    <span>
                                                        Achievement Platform
                                                    </span>

                                                </div>


                                                <div className="certificate-date">

                                                    <span>
                                                        Date of Achievement
                                                    </span>

                                                    <strong>
                                                        {certificateDate}
                                                    </strong>

                                                </div>


                                                <div className="certificate-seal">

                                                    <span>
                                                        CV
                                                    </span>

                                                    <small>
                                                        VERIFIED
                                                    </small>

                                                </div>

                                            </div>


                                            {/* =================================
                                                TAGLINE
                                            ================================= */}

                                            <div className="certificate-bottom-line">

                                                Code. Solve. Execute. Achieve.

                                            </div>

                                        </div>

                                    </div>

                                </article>

                            </div>


                            {/* =================================================
                                SUPPORTING INFORMATION
                            ================================================= */}

                            <section className="certificate-info-grid">


                                <div className="certificate-info-card">

                                    <span>
                                        Your achievement
                                    </span>

                                    <strong>
                                        Algorithmic Problem Solving
                                    </strong>

                                    <p>
                                        This certificate recognizes your
                                        completed coding journey on CodeVignexa.
                                    </p>

                                </div>


                                <div className="certificate-info-card">

                                    <span>
                                        Leaderboard position
                                    </span>

                                    <strong>
                                        {rankLabel}
                                    </strong>

                                    <p>
                                        Current global ranking based on your
                                        CodeVignexa leaderboard performance.
                                    </p>

                                </div>


                                <div className="certificate-info-card">

                                    <span>
                                        Eligibility
                                    </span>

                                    <strong>
                                        {solvedProblems} / {REQUIRED_SOLVED}
                                    </strong>

                                    <p>
                                        Unique accepted problems completed.
                                        Certificate requirement achieved.
                                    </p>

                                </div>


                            </section>

                        </>

                    )}

                </div>

            </main>


            {/* =========================================================
                STYLES
            ========================================================= */}

            <style>
                {`

                /* =====================================================
                   PAGE
                ===================================================== */

                .certificate-page {

                    min-height: 100vh;

                }


                .certificate-page .main-content {

                    width: 100%;

                }


                .certificate-page .content-container {

                    width: 100%;

                    max-width: 1280px;

                    margin: 0 auto;

                    padding-top: 20px;

                    padding-bottom: 32px;

                    box-sizing: border-box;

                }


                /* =====================================================
                   HEADER
                ===================================================== */

                .certificate-page-heading {

                    display: flex;

                    align-items: flex-start;

                    justify-content: space-between;

                    gap: 20px;

                    margin-bottom: 18px;

                }


                .certificate-page-heading h1 {

                    margin: 4px 0 6px;

                    color: #164cca;

                }


                .certificate-page-heading p {

                    margin: 0;

                    color: #64748b;

                    font-size: 13px;

                    line-height: 1.5;

                }


                /* =====================================================
                   ACTION BUTTONS
                ===================================================== */

                .certificate-action-group {

                    display: flex;

                    align-items: center;

                    justify-content: flex-end;

                    gap: 9px;

                    flex-wrap: wrap;

                }


                .certificate-print-button,
                .certificate-save-button {

                    min-height: 40px;

                    white-space: nowrap;

                    transition:

                        opacity 0.2s ease,

                        transform 0.15s ease,

                        box-shadow 0.15s ease;

                }


                .certificate-save-button {

                    border: 0;

                    padding: 10px 17px;

                    border-radius: 10px;

                    background:

                        linear-gradient(
                            135deg,
                            #1d4ed8,
                            #2563eb
                        );

                    color: #ffffff;

                    font-weight: 800;

                    cursor: pointer;

                    box-shadow:

                        0 7px 18px

                        rgba(
                            37,
                            99,
                            235,
                            0.20
                        );

                }


                .certificate-save-button:hover:not(:disabled) {

                    transform:
                        translateY(-1px);

                    box-shadow:

                        0 10px 22px

                        rgba(
                            37,
                            99,
                            235,
                            0.26
                        );

                }


                .certificate-save-button:disabled,
                .certificate-print-button:disabled {

                    opacity: 0.48;

                    cursor: not-allowed;

                    transform: none;

                    box-shadow: none;

                }


                /* =====================================================
                   STATUS
                ===================================================== */

                .certificate-status {

                    display: flex;

                    align-items: center;

                    gap: 12px;

                    padding: 12px 16px;

                    margin-bottom: 18px;

                    border-radius: 13px;

                    border: 1px solid #dbe4ef;

                }


                .certificate-status-unlocked {

                    background: #e3f2fd;

                    border-color: #1565C0;

                }


                .certificate-status-locked {

                    background: #fffaf0;

                    border-color: #fed7aa;

                }


                .certificate-status-icon {

                    width: 36px;

                    height: 36px;

                    flex: 0 0 36px;

                    display: flex;

                    align-items: center;

                    justify-content: center;

                    border-radius: 50%;

                    background: #1349dd72;

                    box-shadow:

                        0 3px 10px

                        rgba(
                            15,
                            23,
                            42,
                            0.07
                        );

                    font-size: 16px;

                }


                .certificate-status-content {

                    min-width: 0;

                }


                .certificate-status strong {

                    display: block;

                    color: #0f172a;

                    font-size: 13px;

                    font-weight: 800;

                }


                .certificate-status-content span {

                    display: block;

                    margin-top: 2px;

                    color: #0f172a;

                    font-size: 11px;

                    line-height: 1.5;

                }


                /* =====================================================
                   LOCKED CERTIFICATE PANEL
                   No huge empty area.
                ===================================================== */

                .certificate-locked-panel {

                    width: 100%;

                    display: flex;

                    align-items: center;

                    gap: 28px;

                    padding: 28px 32px;

                    margin-bottom: 18px;

                    border:

                        1px solid

                        #dbe4ef;

                    border-radius: 16px;

                    background:

                        linear-gradient(
                            135deg,
                            #ffffff,
                            #f8fbff
                        );

                    box-shadow:

                        0 8px 28px

                        rgba(
                            15,
                            23,
                            42,
                            0.06
                        );

                    box-sizing: border-box;

                }


                .certificate-lock-visual {

                    flex: 0 0 110px;

                    display: flex;

                    align-items: center;

                    justify-content: center;

                }


                .certificate-lock-circle {

                    width: 92px;

                    height: 92px;

                    display: flex;

                    align-items: center;

                    justify-content: center;

                    border-radius: 50%;

                    background:

                        linear-gradient(
                            135deg,
                            #eff6ff,
                            #dbeafe
                        );

                    border:

                        1px solid

                        #bfdbfe;

                    font-size: 36px;

                    box-shadow:

                        inset

                        0 0 0 7px

                        rgba(
                            255,
                            255,
                            255,
                            0.7
                        );

                }


                .certificate-lock-content {

                    flex: 1;

                    min-width: 0;

                }


                .certificate-lock-eyebrow {

                    display: block;

                    color: #2563eb;

                    font-size: 9px;

                    font-weight: 900;

                    letter-spacing: 0.16em;

                }


                .certificate-lock-content h2 {

                    margin: 5px 0 5px;

                    color: #0f172a;

                    font-size: 23px;

                    line-height: 1.2;

                }


                .certificate-lock-content > p {

                    margin: 0;

                    max-width: 720px;

                    color: #64748b;

                    font-size: 12px;

                    line-height: 1.6;

                }


                /* =====================================================
                   PROGRESS
                ===================================================== */

                .certificate-progress-section {

                    margin-top: 20px;

                    max-width: 760px;

                }


                .certificate-progress-top {

                    display: flex;

                    align-items: center;

                    justify-content: space-between;

                    margin-bottom: 7px;

                }


                .certificate-progress-top strong {

                    color: #0f172a;

                    font-size: 14px;

                    font-weight: 900;

                }


                .certificate-progress-top span {

                    color: #2563eb;

                    font-size: 12px;

                    font-weight: 900;

                }


                .certificate-progress-track {

                    width: 100%;

                    height: 9px;

                    overflow: hidden;

                    border-radius: 999px;

                    background: #e8eef7;

                }


                .certificate-progress-fill {

                    height: 100%;

                    min-width: 0;

                    border-radius: inherit;

                    background:

                        linear-gradient(
                            90deg,
                            #2563eb,
                            #3b82f6
                        );

                    transition:
                        width 0.35s ease;

                }


                .certificate-progress-bottom {

                    display: flex;

                    align-items: center;

                    justify-content: space-between;

                    gap: 10px;

                    margin-top: 6px;

                }


                .certificate-progress-bottom span {

                    color: #94a3b8;

                    font-size: 10px;

                }


                /* =====================================================
                   REQUIREMENTS
                ===================================================== */

                .certificate-requirement-grid {

                    display: grid;

                    grid-template-columns:
                        repeat(3, 1fr);

                    gap: 10px;

                    margin-top: 18px;

                }


                .certificate-requirement-item {

                    display: flex;

                    align-items: center;

                    gap: 9px;

                    min-width: 0;

                    padding: 10px;

                    border:

                        1px solid

                        #e2e8f0;

                    border-radius: 10px;

                    background: #ffffff;

                }


                .requirement-icon {

                    width: 28px;

                    height: 28px;

                    flex: 0 0 28px;

                    display: flex;

                    align-items: center;

                    justify-content: center;

                    border-radius: 8px;

                    background: #eff6ff;

                    color: #2563eb;

                    font-size: 12px;

                    font-weight: 900;

                }


                .certificate-requirement-item strong {

                    display: block;

                    color: #1e293b;

                    font-size: 10px;

                    font-weight: 800;

                }


                .certificate-requirement-item span {

                    display: block;

                    margin-top: 2px;

                    color: #94a3b8;

                    font-size: 9px;

                    line-height: 1.35;

                }


                /* =====================================================
                   CERTIFICATE WRAPPER
                ===================================================== */

                .certificate-wrapper {

                    width: 100%;

                    display: flex;

                    justify-content: center;

                    margin-bottom: 18px;

                }


                /* =====================================================
                   MAIN CERTIFICATE
                ===================================================== */

                .professional-certificate {

                    width: 100%;

                    max-width: 1040px;

                    min-height: 680px;

                    padding: 16px;

                    background:

                        linear-gradient(

                            135deg,

                            #d9b76f,

                            #f4df9a,

                            #c79b4b,

                            #f5e2a6,

                            #c79b4b

                        );

                    box-shadow:

                        0 22px 55px

                        rgba(
                            15,
                            23,
                            42,
                            0.16
                        );

                    box-sizing: border-box;

                }


                .certificate-frame-outer {

                    width: 100%;

                    min-height: 648px;

                    padding: 7px;

                    background:

                        linear-gradient(

                            135deg,

                            #fff8df,

                            #d4ab5d,

                            #fff9e8,

                            #b98b3c

                        );

                    box-sizing: border-box;

                }


                .certificate-frame-inner {

                    position: relative;

                    min-height: 634px;

                    padding:

                        42px

                        56px

                        28px;

                    overflow: hidden;

                    background:

                        radial-gradient(

                            circle at 50% 20%,

                            rgba(
                                219,
                                234,
                                254,
                                0.65
                            ),

                            transparent 34%

                        ),

                        linear-gradient(

                            135deg,

                            #ffffff,

                            #f8fbff 55%,

                            #eef5ff

                        );

                    border:

                        1px solid

                        rgba(
                            148,
                            163,
                            184,
                            0.28
                        );

                    box-sizing: border-box;

                }


                .certificate-frame-inner::before {

                    content: "";

                    position: absolute;

                    inset: 14px;

                    border:

                        1px solid

                        rgba(
                            180,
                            138,
                            53,
                            0.34
                        );

                    pointer-events: none;

                }


                .certificate-frame-inner::after {

                    content: "";

                    position: absolute;

                    width: 500px;

                    height: 500px;

                    left: 50%;

                    top: 50%;

                    transform:

                        translate(
                            -50%,
                            -50%
                        );

                    border-radius: 50%;

                    border:

                        1px solid

                        rgba(
                            37,
                            99,
                            235,
                            0.035
                        );

                    box-shadow:

                        0 0 0 42px

                        rgba(
                            37,
                            99,
                            235,
                            0.012
                        ),

                        0 0 0 84px

                        rgba(
                            37,
                            99,
                            235,
                            0.008
                        );

                    pointer-events: none;

                }


                /* =====================================================
                   BRAND
                ===================================================== */

                .certificate-top-brand {

                    position: relative;

                    z-index: 2;

                    display: flex;

                    align-items: center;

                    justify-content: space-between;

                    gap: 20px;

                }


                .certificate-brand-left {

                    display: flex;

                    align-items: center;

                    gap: 11px;

                }


                .certificate-brand-symbol {

                    width: 40px;

                    height: 40px;

                    display: flex;

                    align-items: center;

                    justify-content: center;

                    border-radius: 50%;

                    background:

                        linear-gradient(
                            135deg,
                            #1d4ed8,
                            #3b82f6
                        );

                    color: #ffffff;

                    font-size: 11px;

                    font-weight: 900;

                    box-shadow:

                        0 7px 17px

                        rgba(
                            37,
                            99,
                            235,
                            0.20
                        );

                }


                .certificate-brand-left strong {

                    display: block;

                    color: #0f172a;

                    font-size: 16px;

                    font-weight: 900;

                }


                .certificate-brand-left span {

                    display: block;

                    margin-top: 2px;

                    color: #64748b;

                    font-size: 8px;

                    font-weight: 600;

                    letter-spacing: 0.04em;

                }


                .certificate-record {

                    color: #64748b;

                    font-size: 8px;

                    font-weight: 800;

                    letter-spacing: 0.18em;

                }


                .certificate-line {

                    position: relative;

                    z-index: 2;

                    height: 1px;

                    margin:

                        16px

                        0

                        28px;

                    background:

                        linear-gradient(

                            90deg,

                            transparent,

                            #d6b15e,

                            transparent

                        );

                }


                /* =====================================================
                   TITLE
                ===================================================== */

                .certificate-title-area {

                    position: relative;

                    z-index: 2;

                    text-align: center;

                }


                .certificate-kicker {

                    color: #64748b;

                    font-size: 9px;

                    font-weight: 800;

                    letter-spacing: 0.28em;

                }


                .certificate-title-area h2 {

                    margin:

                        10px

                        0

                        7px;

                    color: #10264a;

                    font-family:

                        Georgia,

                        "Times New Roman",

                        serif;

                    font-size: 43px;

                    line-height: 1.06;

                    font-weight: 700;

                    letter-spacing: 0.025em;

                }


                .certificate-title-line {

                    width: 105px;

                    height: 3px;

                    margin:

                        12px

                        auto

                        0;

                    border-radius: 999px;

                    background:

                        linear-gradient(

                            90deg,

                            #1d4ed8,

                            #d4a84f

                        );

                }


                /* =====================================================
                   RECIPIENT
                ===================================================== */

                .certificate-recipient {

                    position: relative;

                    z-index: 2;

                    max-width: 700px;

                    margin:

                        24px

                        auto

                        0;

                    text-align: center;

                }


                .certificate-recipient p {

                    margin: 0 auto;

                    color: #64748b;

                    font-family:

                        Georgia,

                        "Times New Roman",

                        serif;

                    font-size: 13px;

                    line-height: 1.6;

                }


                .certificate-recipient h3 {

                    margin:

                        7px

                        0

                        1px;

                    color: #0f172a;

                    font-family:

                        Georgia,

                        "Times New Roman",

                        serif;

                    font-size: 40px;

                    line-height: 1.1;

                    font-weight: 700;

                    text-transform: uppercase;

                    letter-spacing: 0.045em;

                }


                .certificate-username {

                    display: inline-block;

                    margin-bottom: 11px;

                    color: #2563eb;

                    font-size: 10px;

                    font-weight: 700;

                }


                /* =====================================================
                   BADGE
                ===================================================== */

                .certificate-achievement-badge {

                    position: relative;

                    z-index: 2;

                    width: 110px;

                    margin:

                        20px

                        auto

                        18px;

                    text-align: center;

                }


                .certificate-medal-ring {

                    width: 68px;

                    height: 68px;

                    margin:

                        0

                        auto

                        6px;

                    padding: 5px;

                    border-radius: 50%;

                    background:

                        linear-gradient(

                            135deg,

                            #d7b35b,

                            #fff0af,

                            #b98228,

                            #f5da7a

                        );

                    box-shadow:

                        0 8px 20px

                        rgba(
                            150,
                            108,
                            27,
                            0.20
                        );

                    box-sizing: border-box;

                }


                .certificate-medal-core {

                    width: 100%;

                    height: 100%;

                    display: flex;

                    align-items: center;

                    justify-content: center;

                    border-radius: 50%;

                    background:

                        radial-gradient(

                            circle,

                            #ffffff,

                            #f3f7ff

                        );

                    color: #1d4ed8;

                    font-size: 25px;

                }


                .certificate-achievement-badge > span {

                    display: block;

                    color: #94a3b8;

                    font-size: 7px;

                    font-weight: 800;

                    letter-spacing: 0.2em;

                }


                .certificate-achievement-badge > strong {

                    display: block;

                    margin-top: 3px;

                    color: #132b50;

                    font-size: 11px;

                    font-weight: 900;

                    letter-spacing: 0.08em;

                }


                /* =====================================================
                   METRICS
                ===================================================== */

                .certificate-metrics {

                    position: relative;

                    z-index: 2;

                    display: grid;

                    grid-template-columns:
                        repeat(4, 1fr);

                    max-width: 750px;

                    margin: 0 auto;

                    border-top:

                        1px solid

                        #dbe4ef;

                    border-bottom:

                        1px solid

                        #dbe4ef;

                }


                .certificate-metric {

                    min-height: 68px;

                    display: flex;

                    align-items: center;

                    justify-content: center;

                    flex-direction: column;

                    padding: 10px;

                    border-right:

                        1px solid

                        #dbe4ef;

                    box-sizing: border-box;

                }


                .certificate-metric:last-child {

                    border-right: 0;

                }


                .certificate-metric strong {

                    color: #173560;

                    font-size: 20px;

                    font-weight: 900;

                }


                .certificate-metric span {

                    margin-top: 3px;

                    color: #64748b;

                    font-size: 8px;

                    font-weight: 700;

                    text-transform: uppercase;

                    letter-spacing: 0.08em;

                    text-align: center;

                }


                /* =====================================================
                   FOOTER
                ===================================================== */

                .certificate-footer {

                    position: relative;

                    z-index: 2;

                    display: grid;

                    grid-template-columns:
                        1fr 1fr auto;

                    align-items: end;

                    gap: 25px;

                    margin-top: 23px;

                }


                .certificate-signature,
                .certificate-date {

                    display: flex;

                    flex-direction: column;

                    gap: 3px;

                }


                .certificate-signature-line {

                    display: block;

                    width: 140px;

                    margin-bottom: 2px;

                    border-top:

                        1px solid

                        #94a3b8;

                }


                .certificate-signature strong,
                .certificate-date strong {

                    color: #1e293b;

                    font-family:

                        Georgia,

                        "Times New Roman",

                        serif;

                    font-size: 13px;

                }


                .certificate-signature span:last-child,
                .certificate-date span {

                    color: #94a3b8;

                    font-size: 7px;

                    font-weight: 700;

                    text-transform: uppercase;

                    letter-spacing: 0.08em;

                }


                .certificate-seal {

                    width: 60px;

                    height: 60px;

                    display: flex;

                    align-items: center;

                    justify-content: center;

                    flex-direction: column;

                    border-radius: 50%;

                    border:

                        2px solid

                        #d3ad58;

                    color: #9b741f;

                    background:

                        radial-gradient(

                            circle,

                            #fffdf3,

                            #f6e9b9

                        );

                    box-shadow:

                        inset

                        0 0 0 4px

                        rgba(
                            255,
                            255,
                            255,
                            0.55
                        );

                }


                .certificate-seal span {

                    font-size: 13px;

                    font-weight: 900;

                }


                .certificate-seal small {

                    margin-top: 1px;

                    font-size: 5px;

                    font-weight: 900;

                    letter-spacing: 0.12em;

                }


                .certificate-bottom-line {

                    position: relative;

                    z-index: 2;

                    margin-top: 15px;

                    padding-top: 8px;

                    border-top:

                        1px solid

                        #dbe4ef;

                    text-align: center;

                    color: #94a3b8;

                    font-size: 7px;

                    font-weight: 800;

                    letter-spacing: 0.16em;

                }


                /* =====================================================
                   SUPPORTING CARDS
                ===================================================== */

                .certificate-info-grid {

                    display: grid;

                    grid-template-columns:
                        repeat(3, 1fr);

                    gap: 14px;

                    margin-top: 18px;

                }


                .certificate-info-card {

                    padding: 15px;

                    border:

                        1px solid

                        #dbe4ef;

                    border-radius: 13px;

                    background: #ffffff;

                }


                .certificate-info-card > span {

                    display: block;

                    color: #64748b;

                    font-size: 9px;

                    font-weight: 800;

                    text-transform: uppercase;

                    letter-spacing: 0.08em;

                }


                .certificate-info-card > strong {

                    display: block;

                    margin-top: 6px;

                    color: #0f172a;

                    font-size: 16px;

                    font-weight: 900;

                }


                .certificate-info-card > p {

                    margin:

                        5px

                        0

                        0;

                    color: #64748b;

                    font-size: 10px;

                    line-height: 1.55;

                }


                /* =====================================================
                   LOADING
                ===================================================== */

                .certificate-page-loading {

                    min-height: 300px;

                    display: flex;

                    align-items: center;

                    justify-content: center;

                    flex-direction: column;

                    text-align: center;

                }


                .certificate-loading-spinner {

                    width: 38px;

                    height: 38px;

                    margin-bottom: 15px;

                    border:

                        3px solid

                        #dbeafe;

                    border-top-color:

                        #2563eb;

                    border-radius: 50%;

                    animation:

                        certificateSpin

                        0.8s

                        linear

                        infinite;

                }


                .certificate-page-loading h2 {

                    margin:

                        0

                        0

                        6px;

                    color: #0f172a;

                    font-size: 20px;

                }


                .certificate-page-loading p {

                    margin: 0;

                    color: #64748b;

                    font-size: 12px;

                }


                /* =====================================================
                   ERROR
                ===================================================== */

                .certificate-error {

                    min-height: 300px;

                    display: flex;

                    align-items: center;

                    justify-content: center;

                    flex-direction: column;

                    text-align: center;

                }


                .certificate-error-icon {

                    width: 46px;

                    height: 46px;

                    display: flex;

                    align-items: center;

                    justify-content: center;

                    margin-bottom: 14px;

                    border-radius: 50%;

                    background: #fef2f2;

                    color: #dc2626;

                    font-size: 19px;

                    font-weight: 900;

                }


                .certificate-error h2 {

                    margin:

                        0

                        0

                        6px;

                    color: #0f172a;

                }


                .certificate-error p {

                    margin:

                        0

                        0

                        16px;

                    color: #64748b;

                    font-size: 12px;

                }


                /* =====================================================
                   ANIMATION
                ===================================================== */

                @keyframes certificateSpin {

                    to {

                        transform:
                            rotate(360deg);

                    }

                }


                /* =====================================================
                   RESPONSIVE
                ===================================================== */

                @media (max-width: 1100px) {

                    .certificate-page .content-container {

                        padding-left: 18px;

                        padding-right: 18px;

                    }

                }


                @media (max-width: 900px) {

                    .certificate-page-heading {

                        flex-direction: column;

                    }


                    .certificate-action-group {

                        width: 100%;

                        justify-content: flex-start;

                    }


                    .certificate-locked-panel {

                        align-items: flex-start;

                        padding: 24px;

                    }


                    .certificate-requirement-grid {

                        grid-template-columns: 1fr;

                    }


                    .professional-certificate {

                        padding: 10px;

                    }


                    .certificate-frame-inner {

                        padding:

                            34px

                            25px

                            25px;

                    }


                    .certificate-top-brand {

                        flex-direction: column;

                        align-items: flex-start;

                    }


                    .certificate-footer {

                        grid-template-columns:

                            1fr

                            1fr;

                    }


                    .certificate-seal {

                        display: none;

                    }


                    .certificate-info-grid {

                        grid-template-columns: 1fr;

                    }

                }


                @media (max-width: 650px) {

                    .certificate-action-group {

                        flex-direction: column;

                    }


                    .certificate-print-button,
                    .certificate-save-button {

                        width: 100%;

                    }


                    .certificate-locked-panel {

                        flex-direction: column;

                        align-items: center;

                        text-align: center;

                        padding: 22px 18px;

                        gap: 18px;

                    }


                    .certificate-lock-visual {

                        flex-basis: auto;

                    }


                    .certificate-lock-content {

                        width: 100%;

                    }


                    .certificate-progress-section {

                        width: 100%;

                    }


                    .certificate-title-area h2 {

                        font-size: 27px;

                    }


                    .certificate-recipient h3 {

                        font-size: 28px;

                    }


                    .certificate-metrics {

                        grid-template-columns:
                            repeat(2, 1fr);

                    }


                    .certificate-metric:nth-child(2) {

                        border-right: 0;

                    }


                    .certificate-metric:nth-child(-n+2) {

                        border-bottom:

                            1px solid

                            #dbe4ef;

                    }


                    .certificate-footer {

                        grid-template-columns: 1fr;

                        gap: 16px;

                    }


                    .certificate-frame-inner {

                        min-height: auto;

                    }

                }


                /* =====================================================
                   IMPORTANT
                   
                   NO @media print CSS is used here.
                   
                   Printing is performed using the generated
                   certificate image so the complete certificate
                   design is preserved.
                ===================================================== */

                `}
            </style>

        </div>

    );

}