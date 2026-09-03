import {
    useEffect,
    useMemo,
    useRef,
    useState,
} from "react";

import {
    Link,
    useNavigate,
    useParams,
} from "react-router-dom";

import Editor from "@monaco-editor/react";

import Navbar from "../components/Navbar";

import {
    getContestById,
    getContestErrorMessage,
    submitContestSolution,
    runContestSamples,
} from "../services/contestService";

import {
    getProblemById,
} from "../services/problemService";


// =========================================================
// STARTER CODE
// =========================================================

const starterCode = {

    Java:
`import java.util.Scanner;

public class Solution {

    public static void main(String[] args) {

        Scanner sc = new Scanner(System.in);

        // Write your solution here

        sc.close();
    }
}`,

    Python:
`def main():

    # Write your solution here

    pass


if __name__ == "__main__":
    main()`,

    "C++":
`#include <bits/stdc++.h>
using namespace std;

int main() {

    // Write your solution here

    return 0;
}`,

    JavaScript:
`function main() {

    // Write your solution here

}

main();`,
};


// =========================================================
// MONACO LANGUAGE
// =========================================================

const monacoLanguageMap = {

    Java: "java",

    Python: "python",

    "C++": "cpp",

    JavaScript: "javascript",
};


// =========================================================
// BACKEND LANGUAGE
// =========================================================

const backendLanguageMap = {

    Java: "java",

    Python: "python",

    "C++": "cpp",

    JavaScript: "javascript",
};


// =========================================================
// STATUS
// =========================================================

const statusMeta = {

    ACCEPTED: {
        label: "Accepted",
        className: "accepted",
    },

    WRONG_ANSWER: {
        label: "Wrong Answer",
        className: "wrong",
    },

    TIME_LIMIT_EXCEEDED: {
        label: "Time Limit Exceeded",
        className: "tle",
    },

    MEMORY_LIMIT_EXCEEDED: {
        label: "Memory Limit Exceeded",
        className: "mle",
    },

    RUNTIME_ERROR: {
        label: "Runtime Error",
        className: "runtime",
    },

    COMPILATION_ERROR: {
        label: "Compilation Error",
        className: "compile",
    },

    PENDING: {
        label: "Pending",
        className: "pending",
    },

    RUNNING: {
        label: "Running",
        className: "running",
    },
};


// =========================================================
// FORMAT COUNTDOWN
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

    const hours =
        Math.floor(
            totalSeconds / 3600
        );

    const minutes =
        Math.floor(
            (
                totalSeconds % 3600
            ) / 60
        );

    const seconds =
        totalSeconds % 60;

    return `${String(hours).padStart(
        2,
        "0"
    )}:${String(minutes).padStart(
        2,
        "0"
    )}:${String(seconds).padStart(
        2,
        "0"
    )}`;
};


// =========================================================
// NORMALIZE STATUS
// =========================================================

const getContestStatus = (
    contest
) => {

    const backendStatus =
        String(
            contest?.status || ""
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

    const start =
        contest?.startTime
            ? new Date(
                contest.startTime
            ).getTime()
            : NaN;

    const end =
        contest?.endTime
            ? new Date(
                contest.endTime
            ).getTime()
            : NaN;

    const now =
        Date.now();

    if (
        Number.isFinite(start) &&
        Number.isFinite(end)
    ) {

        if (
            now >= start &&
            now < end
        ) {
            return "LIVE";
        }

        if (
            now >= end
        ) {
            return "COMPLETED";
        }
    }

    return "UPCOMING";
};


// =========================================================
// COMPONENT
// =========================================================

export default function ContestSubmission() {

    const {
        contestId,
        problemId,
    } = useParams();

    const navigate =
        useNavigate();


    // =========================================================
    // DATA
    // =========================================================

    const [
        contest,
        setContest,
    ] = useState(null);

    const [
        problem,
        setProblem,
    ] = useState(null);


    // =========================================================
    // LOADING
    // =========================================================

    const [
        loading,
        setLoading,
    ] = useState(true);


    // =========================================================
    // ACTION
    // =========================================================

    const [
        submitting,
        setSubmitting,
    ] = useState(false);

    const [
        runningSamples,
        setRunningSamples,
    ] = useState(false);


    // =========================================================
    // ERROR / MESSAGE
    // =========================================================

    const [
        error,
        setError,
    ] = useState("");

    const [
        message,
        setMessage,
    ] = useState("");


    // =========================================================
    // EDITOR
    // =========================================================

    const [
        language,
        setLanguage,
    ] = useState("Java");

    const [
        sourceCode,
        setSourceCode,
    ] = useState(
        starterCode.Java
    );

    const editorRef =
        useRef(null);


    // =========================================================
    // RESULT
    // =========================================================

    const [
        result,
        setResult,
    ] = useState(null);

    const [
        sampleResult,
        setSampleResult,
    ] = useState(null);


    // =========================================================
    // CLOCK
    // =========================================================

    const [
        now,
        setNow,
    ] = useState(
        Date.now()
    );


    // =========================================================
    // LOAD CONTEST + PROBLEM
    // =========================================================

    useEffect(() => {

        let active = true;

        const loadWorkspace =
            async () => {

                try {

                    setLoading(true);

                    setError("");

                    if (!contestId) {

                        throw new Error(
                            "Contest ID is missing."
                        );
                    }

                    if (!problemId) {

                        throw new Error(
                            "Problem ID is missing."
                        );
                    }


                    const [
                        contestResponse,
                        problemResponse,
                    ] = await Promise.all([
                        getContestById(
                            contestId
                        ),

                        getProblemById(
                            problemId
                        ),
                    ]);


                    if (!active) {
                        return;
                    }


                    const loadedContest =
                        contestResponse?.data ||
                        null;

                    const loadedProblem =
                        problemResponse?.data ||
                        null;


                    if (!loadedContest) {

                        throw new Error(
                            "Contest was not found."
                        );
                    }


                    if (!loadedProblem) {

                        throw new Error(
                            "Problem was not found."
                        );
                    }


                    setContest(
                        loadedContest
                    );

                    setProblem(
                        loadedProblem
                    );


                    // -------------------------------------------------
                    // CHECK THAT PROBLEM BELONGS TO CONTEST
                    // -------------------------------------------------

                    const contestProblems =
                        Array.isArray(
                            loadedContest.problems
                        )
                            ? loadedContest.problems
                            : [];


                    const belongsToContest =
                        contestProblems.some(
                            (item) =>
                                Number(
                                    item?.problemId
                                ) ===
                                Number(
                                    problemId
                                )
                        );


                    if (
                        !belongsToContest
                    ) {

                        throw new Error(
                            "This problem does not belong to the selected contest."
                        );
                    }


                    // -------------------------------------------------
                    // RESTORE SAVED CONTEST CODE
                    // -------------------------------------------------

                    const saveKey =
                        `codevignexa-contest-${contestId}-${problemId}-${language}`;


                    const savedCode =
                        localStorage.getItem(
                            saveKey
                        );


                    const problemStarter =
                        loadedProblem?.javaStarterCode;


                    if (
                        savedCode
                    ) {

                        setSourceCode(
                            savedCode
                        );

                    } else if (
                        language === "Java" &&
                        problemStarter
                    ) {

                        setSourceCode(
                            problemStarter
                        );

                    } else {

                        setSourceCode(
                            starterCode[
                                language
                            ] || ""
                        );
                    }

                } catch (err) {

                    console.error(
                        "Unable to open contest problem:",
                        err
                    );

                    if (active) {

                        setError(
                            getContestErrorMessage(
                                err,
                                "Unable to open contest problem."
                            )
                        );
                    }

                } finally {

                    if (active) {

                        setLoading(false);
                    }
                }
            };


        loadWorkspace();


        return () => {

            active = false;
        };

    }, [
        contestId,
        problemId,
    ]);


    // =========================================================
    // CLOCK
    // =========================================================

    useEffect(() => {

        const interval =
            window.setInterval(
                () => {

                    setNow(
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
    // STATUS
    // =========================================================

    const contestStatus =
        useMemo(
            () =>
                getContestStatus(
                    contest
                ),
            [
                contest,
                now,
            ]
        );


    // =========================================================
    // TIME LEFT
    // =========================================================

    const timeRemaining =
        useMemo(() => {

            if (
                !contest?.endTime
            ) {
                return null;
            }

            const end =
                new Date(
                    contest.endTime
                ).getTime();

            if (
                !Number.isFinite(end)
            ) {
                return null;
            }

            return Math.max(
                0,
                end - now
            );

        }, [
            contest,
            now,
        ]);


    // =========================================================
    // LOCAL SAVE KEY
    // =========================================================

    const saveKey =
        `codevignexa-contest-${contestId}-${problemId}-${language}`;


    // =========================================================
    // EDITOR CHANGE
    // =========================================================

    const handleEditorChange =
        (value) => {

            const code =
                value ?? "";

            setSourceCode(
                code
            );

            localStorage.setItem(
                saveKey,
                code
            );
        };


    // =========================================================
    // LANGUAGE CHANGE
    // =========================================================

    const handleLanguageChange =
        (event) => {

            const nextLanguage =
                event.target.value;


            const oldCode =
                editorRef.current
                    ? editorRef.current.getValue()
                    : sourceCode;


            localStorage.setItem(
                saveKey,
                oldCode
            );


            const nextSaveKey =
                `codevignexa-contest-${contestId}-${problemId}-${nextLanguage}`;


            const savedCode =
                localStorage.getItem(
                    nextSaveKey
                );


            let nextCode =
                savedCode ||
                starterCode[
                    nextLanguage
                ] ||
                "";


            // Problem-specific starter
            if (
                !savedCode &&
                problem
            ) {

                if (
                    nextLanguage ===
                    "Java" &&
                    problem.javaStarterCode
                ) {

                    nextCode =
                        problem.javaStarterCode;

                } else if (
                    nextLanguage ===
                    "Python" &&
                    problem.pythonStarterCode
                ) {

                    nextCode =
                        problem.pythonStarterCode;

                } else if (
                    nextLanguage ===
                    "C++" &&
                    problem.cppStarterCode
                ) {

                    nextCode =
                        problem.cppStarterCode;

                } else if (
                    nextLanguage ===
                    "JavaScript" &&
                    problem.javascriptStarterCode
                ) {

                    nextCode =
                        problem.javascriptStarterCode;
                }
            }


            setLanguage(
                nextLanguage
            );

            setSourceCode(
                nextCode
            );

            setResult(null);

            setSampleResult(null);

            setError("");

            setMessage("");
        };


    // =========================================================
    // EDITOR MOUNT
    // =========================================================

    const handleEditorMount =
        (editor) => {

            editorRef.current =
                editor;

            editor.focus();
        };


    // =========================================================
    // RUN SAMPLE TESTS
    // =========================================================

    const handleRun =
        async () => {

            const code =
                editorRef.current
                    ? editorRef.current.getValue()
                    : sourceCode;


            if (!code.trim()) {

                setError(
                    "Please enter your solution before running."
                );

                return;
            }


            if (
                submitting ||
                runningSamples
            ) {
                return;
            }


            try {

                setRunningSamples(
                    true
                );

                setError("");

                setMessage("");

                setResult(null);

                setSampleResult(null);


                const response =
                    await runContestSamples(
                        contestId,
                        {
                            problemId:
                                Number(
                                    problemId
                                ),

                            sourceCode:
                                code,

                            language:
                                backendLanguageMap[
                                    language
                                ],
                        }
                    );


                const data =
                    response?.data ||
                    {};


                setSampleResult(
                    data
                );


                const passed =
                    Number(
                        data?.passedTestCases ??
                        data?.passed ??
                        0
                    );


                const total =
                    Number(
                        data?.totalTestCases ??
                        data?.total ??
                        0
                    );


                setMessage(
                    `Sample execution completed: ${passed} / ${total} passed.`
                );

            } catch (err) {

                console.error(
                    "Contest sample execution failed:",
                    err
                );


                setError(
                    getContestErrorMessage(
                        err,
                        "Unable to run sample test cases."
                    )
                );

            } finally {

                setRunningSamples(
                    false
                );
            }
        };


    // =========================================================
    // SUBMIT
    // =========================================================

    const handleSubmit =
        async () => {

            const code =
                editorRef.current
                    ? editorRef.current.getValue()
                    : sourceCode;


            if (!code.trim()) {

                setError(
                    "Please enter your solution before submitting."
                );

                return;
            }


            if (
                submitting ||
                runningSamples
            ) {
                return;
            }


            if (
                contestStatus !==
                "LIVE"
            ) {

                setError(
                    "Contest submission is available only while the contest is live."
                );

                return;
            }


            try {

                setSubmitting(
                    true
                );

                setError("");

                setMessage("");

                setSampleResult(null);

                setResult(null);


                localStorage.setItem(
                    saveKey,
                    code
                );


                const response =
                    await submitContestSolution(
                        contestId,
                        {
                            problemId:
                                Number(
                                    problemId
                                ),

                            sourceCode:
                                code,

                            language:
                                backendLanguageMap[
                                    language
                                ],
                        }
                    );


                const data =
                    response?.data ||
                    {};


                setResult(
                    data
                );


                setMessage(
                    "Your contest submitted."
                );


            } catch (err) {

                console.error(
                    "Contest submission failed:",
                    err
                );


                setError(
                    getContestErrorMessage(
                        err,
                        "Unable to submit your contest solution."
                    )
                );

            } finally {

                setSubmitting(
                    false
                );
            }
        };


    // =========================================================
    // RESET CODE
    // =========================================================

    const handleReset =
        () => {

            let code =
                starterCode[
                    language
                ] || "";


            if (
                language === "Java" &&
                problem?.javaStarterCode
            ) {

                code =
                    problem.javaStarterCode;

            } else if (
                language === "Python" &&
                problem?.pythonStarterCode
            ) {

                code =
                    problem.pythonStarterCode;

            } else if (
                language === "C++" &&
                problem?.cppStarterCode
            ) {

                code =
                    problem.cppStarterCode;

            } else if (
                language === "JavaScript" &&
                problem?.javascriptStarterCode
            ) {

                code =
                    problem.javascriptStarterCode;
            }


            setSourceCode(
                code
            );


            localStorage.setItem(
                saveKey,
                code
            );


            if (
                editorRef.current
            ) {

                editorRef.current.setValue(
                    code
                );
            }


            setResult(null);

            setSampleResult(null);

            setError("");

            setMessage(
                "Editor reset."
            );
        };


    // =========================================================
    // LOADING
    // =========================================================

    if (loading) {

        return (

            <div className="app-shell">

                <Navbar />

                <main className="contest-workspace">

                    <div className="contest-workspace-loading">

                        <div className="workspace-spinner" />

                        <strong>
                            Opening contest problem...
                        </strong>

                        <span>
                            Loading problem and coding workspace.
                        </span>

                    </div>

                </main>

            </div>
        );
    }


    // =========================================================
    // ERROR WITHOUT DATA
    // =========================================================

    if (
        error &&
        (!contest || !problem)
    ) {

        return (

            <div className="app-shell">

                <Navbar />

                <main className="contest-workspace">

                    <div className="contest-workspace-error">

                        <div className="error-icon">
                            !
                        </div>

                        <h2>
                            Unable to open contest problem
                        </h2>

                        <p>
                            {error}
                        </p>

                        <button
                            type="button"
                            onClick={() =>
                                navigate(
                                    `/contests/${contestId}`
                                )
                            }
                        >
                            ← Back to Contest
                        </button>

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


            <main className="contest-workspace">

                {/* =================================================
                    HEADER
                ================================================= */}

                <header className="contest-workspace-header">

                    <div className="workspace-header-left">

                        <div className="workspace-breadcrumb">

                            <Link to="/contests">
                                Contests
                            </Link>

                            <span>
                                /
                            </span>

                            <Link
                                to={`/contests/${contestId}`}
                            >
                                {contest?.title ||
                                    `Contest #${contestId}`}
                            </Link>

                            <span>
                                /
                            </span>

                            <span>
                                Problem
                            </span>

                        </div>


                        <div className="workspace-title-row">

                            <div>

                                <h1>
                                    {problem?.title ||
                                        `Problem #${problemId}`}
                                </h1>

                                <div className="workspace-meta">

                                    <span
                                        className={
                                            `difficulty ${String(
                                                problem?.difficulty ||
                                                ""
                                            ).toLowerCase()}`
                                        }
                                    >
                                        {problem?.difficulty ||
                                            "—"}
                                    </span>

                                    <span>
                                        Contest Problem
                                    </span>

                                </div>

                            </div>

                        </div>

                    </div>


                    <div className="workspace-header-right">

                        <div
                            className={
                                `contest-live-status ${
                                    contestStatus === "LIVE"
                                        ? "live"
                                        : ""
                                }`
                            }
                        >

                            {contestStatus ===
                                "LIVE" && (
                                <span className="live-indicator" />
                            )}

                            {contestStatus}

                        </div>


                        {timeRemaining !== null && (
                            <div className="contest-time">

                                <span>
                                    TIME LEFT
                                </span>

                                <strong>
                                    {formatCountdown(
                                        timeRemaining
                                    )}
                                </strong>

                            </div>
                        )}

                    </div>

                </header>


                {/* =================================================
                    ALERTS
                ================================================= */}

                {error && (

                    <div className="workspace-alert error">

                        <strong>
                            Error
                        </strong>

                        <span>
                            {error}
                        </span>

                    </div>
                )}


                {message && (

                    <div className="workspace-alert success">

                        <strong>
                            ✓
                        </strong>

                        <span>
                            {message}
                        </span>

                    </div>
                )}


                {/* =================================================
                    MAIN SPLIT
                ================================================= */}

                <section className="contest-workspace-grid">


                    {/* =================================================
                        PROBLEM DESCRIPTION
                    ================================================= */}

                    <div className="contest-problem-panel">

                        <div className="panel-heading">

                            <div>

                                <span>
                                    CONTEST PROBLEM
                                </span>

                                <h2>
                                    {problem?.title ||
                                        "Problem"}
                                </h2>

                            </div>

                            <span className="points-badge">
                                {contest?.problems?.find(
                                    (item) =>
                                        Number(
                                            item?.problemId
                                        ) ===
                                        Number(
                                            problemId
                                        )
                                )?.points ??
                                    100}{" "}
                                pts
                            </span>

                        </div>


                        <div className="problem-scroll">


                            {/* DESCRIPTION */}

                            <section className="problem-section">

                                <h3>
                                    Description
                                </h3>

                                <div className="problem-text">
                                    {problem?.description ||
                                        "No description available."}
                                </div>

                            </section>


                            {/* INPUT */}

                            {problem?.inputFormat && (

                                <section className="problem-section">

                                    <h3>
                                        Input
                                    </h3>

                                    <div className="problem-text">
                                        {problem.inputFormat}
                                    </div>

                                </section>
                            )}


                            {/* OUTPUT */}

                            {problem?.outputFormat && (

                                <section className="problem-section">

                                    <h3>
                                        Output
                                    </h3>

                                    <div className="problem-text">
                                        {problem.outputFormat}
                                    </div>

                                </section>
                            )}


                            {/* CONSTRAINTS */}

                            {problem?.constraints && (

                                <section className="problem-section">

                                    <h3>
                                        Constraints
                                    </h3>

                                    <pre className="constraint-box">
                                        {problem.constraints}
                                    </pre>

                                </section>
                            )}


                            {/* EXAMPLE INPUT */}

                            {problem?.sampleInput && (

                                <section className="problem-section">

                                    <h3>
                                        Example Input
                                    </h3>

                                    <pre className="example-box">
                                        {problem.sampleInput}
                                    </pre>

                                </section>
                            )}


                            {/* EXAMPLE OUTPUT */}

                            {problem?.sampleOutput && (

                                <section className="problem-section">

                                    <h3>
                                        Example Output
                                    </h3>

                                    <pre className="example-box">
                                        {problem.sampleOutput}
                                    </pre>

                                </section>
                            )}

                        </div>

                    </div>


                    {/* =================================================
                        EDITOR SIDE
                    ================================================= */}

                    <div className="contest-editor-panel">


                        {/* EDITOR TOOLBAR */}

                        <div className="editor-toolbar">

                            <div className="language-control">

                                <label>
                                    Language
                                </label>

                                <select
                                    value={language}
                                    onChange={
                                        handleLanguageChange
                                    }
                                    disabled={
                                        submitting ||
                                        runningSamples
                                    }
                                >

                                    <option value="Java">
                                        Java
                                    </option>

                                    <option value="Python">
                                        Python
                                    </option>

                                    <option value="C++">
                                        C++
                                    </option>

                                    <option value="JavaScript">
                                        JavaScript
                                    </option>

                                </select>

                            </div>


                            <div className="editor-actions">

                                <button
                                    type="button"
                                    className="editor-action"
                                    onClick={
                                        handleReset
                                    }
                                    disabled={
                                        submitting ||
                                        runningSamples
                                    }
                                >
                                    Reset
                                </button>

                            </div>

                        </div>


                        {/* MONACO */}

                        <div className="monaco-wrapper">

                            <Editor
                                height="100%"
                                language={
                                    monacoLanguageMap[
                                        language
                                    ]
                                }
                                value={
                                    sourceCode
                                }
                                onChange={
                                    handleEditorChange
                                }
                                onMount={
                                    handleEditorMount
                                }
                                theme="vs-dark"
                                options={{
                                    automaticLayout: true,

                                    minimap: {
                                        enabled: false,
                                    },

                                    fontSize: 14,

                                    lineNumbers:
                                        "on",

                                    roundedSelection:
                                        false,

                                    scrollBeyondLastLine:
                                        false,

                                    wordWrap:
                                        "on",

                                    tabSize: 4,

                                    padding: {
                                        top: 14,
                                        bottom: 14,
                                    },
                                }}
                            />

                        </div>


                        {/* ACTION BAR */}

                        <div className="editor-bottom-bar">

                            <div className="keyboard-help">

                                <span>
                                    Ctrl + Enter
                                </span>

                                <small>
                                    Submit
                                </small>

                            </div>


                            <div className="submission-buttons">

                                <button
                                    type="button"
                                    className="run-button"
                                    onClick={
                                        handleRun
                                    }
                                    disabled={
                                        submitting ||
                                        runningSamples
                                    }
                                >

                                    {runningSamples
                                        ? "Running..."
                                        : "▶ Run"}

                                </button>


                                <button
                                    type="button"
                                    className="submit-button"
                                    onClick={
                                        handleSubmit
                                    }
                                    disabled={
                                        submitting ||
                                        runningSamples ||
                                        contestStatus !==
                                            "LIVE"
                                    }
                                >

                                    {submitting
                                        ? "Submitting..."
                                        : "Submit"}

                                </button>

                            </div>

                        </div>


                        {/* =================================================
                            RESULT
                        ================================================= */}

                        <div className="contest-result-panel">

                            <div className="result-heading">

                                <span>
                                    RESULT
                                </span>

                                {result?.status && (

                                    <StatusBadge
                                        status={
                                            result.status
                                        }
                                    />

                                )}

                                {sampleResult &&
                                    !result && (

                                    <span className="sample-badge">
                                        SAMPLE RUN
                                    </span>
                                )}

                            </div>


                            <div className="result-content">


                                {/* SUBMISSION RESULT */}

                                {result ? (

                                    <SubmissionResult
                                        result={
                                            result
                                        }
                                    />

                                ) : sampleResult ? (

                                    <SampleResult
                                        result={
                                            sampleResult
                                        }
                                    />

                                ) : (

                                    <div className="result-empty">

                                        <div>
                                            ✓
                                        </div>

                                        <strong>
                                            No result yet
                                        </strong>

                                        <span>
                                            Click Run to test
                                            visible examples,
                                            or Submit to evaluate
                                            your solution.
                                        </span>

                                    </div>
                                )}

                            </div>

                        </div>

                    </div>

                </section>


                {/* =================================================
                    FOOTER
                ================================================= */}

                <div className="workspace-footer">

                    <Link
                        to={`/contests/${contestId}`}
                    >
                        ← Back to contest problems
                    </Link>

                    <span>
                        Contest #{contestId}
                    </span>

                </div>

            </main>


            {/* =====================================================
                CSS
            ===================================================== */}

            <style>
                {`

                .contest-workspace {
                    min-height: calc(100vh - 70px);
                    padding: 18px;
                    background: #f5f7fb;
                    box-sizing: border-box;
                }

                .contest-workspace-header {
                    display: flex;
                    justify-content: space-between;
                    align-items: flex-end;
                    gap: 20px;
                    margin-bottom: 14px;
                }

                .workspace-header-left {
                    min-width: 0;
                }

                .workspace-breadcrumb {
                    display: flex;
                    align-items: center;
                    gap: 8px;
                    margin-bottom: 8px;
                    color: #94a3b8;
                    font-size: 11px;
                }

                .workspace-breadcrumb a {
                    color: #2563eb;
                    text-decoration: none;
                }

                .workspace-breadcrumb a:hover {
                    text-decoration: underline;
                }

                .workspace-title-row h1 {
                    margin: 0;
                    color: #0f172a;
                    font-size: 25px;
                    font-weight: 900;
                    letter-spacing: -0.025em;
                }

                .workspace-meta {
                    display: flex;
                    align-items: center;
                    gap: 8px;
                    margin-top: 7px;
                    color: #64748b;
                    font-size: 10px;
                    font-weight: 700;
                }

                .difficulty {
                    padding: 4px 8px;
                    border-radius: 999px;
                    background: #f1f5f9;
                }

                .difficulty.easy {
                    color: #15803d;
                    background: #f0fdf4;
                }

                .difficulty.medium {
                    color: #b45309;
                    background: #fffbeb;
                }

                .difficulty.hard {
                    color: #dc2626;
                    background: #fef2f2;
                }

                .workspace-header-right {
                    display: flex;
                    align-items: center;
                    gap: 10px;
                    flex-shrink: 0;
                }

                .contest-live-status {
                    display: inline-flex;
                    align-items: center;
                    gap: 7px;
                    padding: 8px 11px;
                    border-radius: 999px;
                    background: #f1f5f9;
                    color: #64748b;
                    font-size: 10px;
                    font-weight: 850;
                    letter-spacing: 0.07em;
                }

                .contest-live-status.live {
                    background: #fef2f2;
                    color: #dc2626;
                }

                .live-indicator {
                    width: 7px;
                    height: 7px;
                    border-radius: 50%;
                    background: #ef4444;
                    box-shadow:
                        0 0 0 4px
                        rgba(239,68,68,0.10);
                }

                .contest-time {
                    min-width: 105px;
                    padding: 8px 12px;
                    border: 1px solid #dbe4ef;
                    border-radius: 10px;
                    background: #ffffff;
                    text-align: right;
                }

                .contest-time span {
                    display: block;
                    color: #94a3b8;
                    font-size: 8px;
                    font-weight: 800;
                    letter-spacing: 0.08em;
                }

                .contest-time strong {
                    display: block;
                    margin-top: 2px;
                    color: #0f172a;
                    font-size: 15px;
                    font-variant-numeric: tabular-nums;
                }

                .workspace-alert {
                    display: flex;
                    align-items: center;
                    gap: 9px;
                    margin-bottom: 12px;
                    padding: 10px 13px;
                    border-radius: 9px;
                    font-size: 11px;
                }

                .workspace-alert.error {
                    border: 1px solid #fecaca;
                    background: #fef2f2;
                    color: #b91c1c;
                }

                .workspace-alert.success {
                    border: 1px solid #bbf7d0;
                    background: #f0fdf4;
                    color: #166534;
                }

                .contest-workspace-grid {
                    display: grid;
                    grid-template-columns:
                        minmax(330px, 43%)
                        minmax(0, 57%);
                    gap: 10px;
                    height: calc(100vh - 175px);
                    min-height: 620px;
                }

                .contest-problem-panel,
                .contest-editor-panel {
                    min-width: 0;
                    min-height: 0;
                    border: 1px solid #dfe6ef;
                    border-radius: 13px;
                    overflow: hidden;
                    background: #ffffff;
                    box-shadow:
                        0 8px 25px
                        rgba(15,23,42,0.045);
                }

                .contest-problem-panel {
                    display: flex;
                    flex-direction: column;
                }

                .panel-heading {
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    gap: 10px;
                    padding: 16px;
                    border-bottom: 1px solid #edf1f6;
                }

                .panel-heading > div {
                    min-width: 0;
                }

                .panel-heading span:first-child {
                    display: block;
                    color: #2563eb;
                    font-size: 8px;
                    font-weight: 850;
                    letter-spacing: 0.1em;
                }

                .panel-heading h2 {
                    margin: 5px 0 0;
                    color: #0f172a;
                    font-size: 18px;
                    line-height: 1.25;
                }

                .points-badge {
                    flex-shrink: 0;
                    padding: 6px 9px;
                    border-radius: 999px;
                    background: #eff6ff;
                    color: #2563eb;
                    font-size: 9px;
                    font-weight: 850;
                }

                .problem-scroll {
                    flex: 1;
                    min-height: 0;
                    overflow-y: auto;
                    padding: 18px;
                }

                .problem-section {
                    margin-bottom: 23px;
                }

                .problem-section:last-child {
                    margin-bottom: 0;
                }

                .problem-section h3 {
                    margin: 0 0 9px;
                    color: #0f172a;
                    font-size: 13px;
                    font-weight: 850;
                }

                .problem-text {
                    color: #475569;
                    font-size: 12px;
                    line-height: 1.8;
                    white-space: pre-wrap;
                }

                .constraint-box,
                .example-box {
                    margin: 0;
                    padding: 12px;
                    border: 1px solid #e7edf4;
                    border-radius: 9px;
                    background: #f8fafc;
                    color: #334155;
                    font-family:
                        Consolas,
                        "Courier New",
                        monospace;
                    font-size: 11px;
                    line-height: 1.65;
                    white-space: pre-wrap;
                    overflow-x: auto;
                }

                .contest-editor-panel {
                    display: grid;
                    grid-template-rows:
                        auto
                        minmax(300px, 1fr)
                        auto
                        180px;
                    background: #111827;
                }

                .editor-toolbar {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    gap: 12px;
                    padding: 9px 11px;
                    border-bottom: 1px solid #263142;
                    background: #151d2b;
                }

                .language-control {
                    display: flex;
                    align-items: center;
                    gap: 8px;
                }

                .language-control label {
                    color: #94a3b8;
                    font-size: 9px;
                    font-weight: 750;
                }

                .language-control select {
                    min-width: 115px;
                    height: 31px;
                    padding: 0 9px;
                    border: 1px solid #334155;
                    border-radius: 7px;
                    outline: none;
                    background: #1e293b;
                    color: #e2e8f0;
                    font-size: 10px;
                    font-weight: 700;
                }

                .editor-action {
                    min-height: 30px;
                    padding: 0 10px;
                    border: 1px solid #334155;
                    border-radius: 7px;
                    background: #1e293b;
                    color: #cbd5e1;
                    cursor: pointer;
                    font-size: 9px;
                    font-weight: 750;
                }

                .editor-action:hover:not(:disabled) {
                    border-color: #64748b;
                    color: #ffffff;
                }

                .editor-action:disabled {
                    opacity: 0.45;
                    cursor: not-allowed;
                }

                .monaco-wrapper {
                    min-height: 0;
                }

                .editor-bottom-bar {
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    gap: 10px;
                    padding: 9px 11px;
                    border-top: 1px solid #263142;
                    background: #151d2b;
                }

                .keyboard-help {
                    display: flex;
                    align-items: center;
                    gap: 6px;
                    color: #64748b;
                    font-size: 9px;
                }

                .keyboard-help span {
                    padding: 4px 6px;
                    border: 1px solid #334155;
                    border-radius: 5px;
                    background: #1e293b;
                    color: #94a3b8;
                    font-family: monospace;
                }

                .submission-buttons {
                    display: flex;
                    gap: 7px;
                }

                .run-button,
                .submit-button {
                    min-height: 34px;
                    padding: 0 14px;
                    border-radius: 7px;
                    cursor: pointer;
                    font-size: 10px;
                    font-weight: 850;
                }

                .run-button {
                    border: 1px solid #475569;
                    background: #1e293b;
                    color: #e2e8f0;
                }

                .run-button:hover:not(:disabled) {
                    background: #334155;
                }

                .submit-button {
                    border: 1px solid #2563eb;
                    background: #2563eb;
                    color: #ffffff;
                }

                .submit-button:hover:not(:disabled) {
                    background: #1d4ed8;
                }

                .run-button:disabled,
                .submit-button:disabled {
                    opacity: 0.45;
                    cursor: not-allowed;
                }

                .contest-result-panel {
                    min-height: 0;
                    overflow: hidden;
                    background: #0f172a;
                    color: #cbd5e1;
                }

                .result-heading {
                    display: flex;
                    align-items: center;
                    gap: 9px;
                    height: 38px;
                    padding: 0 12px;
                    border-bottom: 1px solid #263142;
                    background: #151d2b;
                }

                .result-heading > span:first-child {
                    color: #94a3b8;
                    font-size: 8px;
                    font-weight: 850;
                    letter-spacing: 0.1em;
                }

                .sample-badge {
                    padding: 4px 7px;
                    border-radius: 999px;
                    background: #1e293b;
                    color: #94a3b8;
                    font-size: 7px;
                    font-weight: 800;
                }

                .result-content {
                    height: calc(100% - 38px);
                    overflow-y: auto;
                    padding: 12px;
                }

                .result-empty {
                    height: 100%;
                    display: flex;
                    flex-direction: column;
                    align-items: center;
                    justify-content: center;
                    text-align: center;
                    gap: 5px;
                }

                .result-empty > div {
                    width: 30px;
                    height: 30px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    margin-bottom: 3px;
                    border-radius: 9px;
                    background: #1e293b;
                    color: #64748b;
                }

                .result-empty strong {
                    color: #cbd5e1;
                    font-size: 11px;
                }

                .result-empty span {
                    max-width: 350px;
                    color: #64748b;
                    font-size: 9px;
                    line-height: 1.6;
                }

                .result-status {
                    display: inline-flex;
                    align-items: center;
                    padding: 4px 7px;
                    border-radius: 999px;
                    font-size: 7px;
                    font-weight: 850;
                    text-transform: uppercase;
                    letter-spacing: 0.06em;
                }

                .result-status.accepted {
                    background: #14532d;
                    color: #86efac;
                }

                .result-status.wrong {
                    background: #7f1d1d;
                    color: #fecaca;
                }

                .result-status.tle,
                .result-status.mle,
                .result-status.runtime,
                .result-status.compile {
                    background: #78350f;
                    color: #fed7aa;
                }

                .result-status.pending,
                .result-status.running {
                    background: #1e3a8a;
                    color: #bfdbfe;
                }

                .result-metrics {
                    display: grid;
                    grid-template-columns:
                        repeat(3, 1fr);
                    gap: 7px;
                    margin-bottom: 10px;
                }

                .result-metric {
                    padding: 9px;
                    border: 1px solid #263142;
                    border-radius: 8px;
                    background: #111827;
                }

                .result-metric span {
                    display: block;
                    color: #64748b;
                    font-size: 7px;
                    text-transform: uppercase;
                    font-weight: 800;
                }

                .result-metric strong {
                    display: block;
                    margin-top: 3px;
                    color: #e2e8f0;
                    font-size: 11px;
                }

                .result-message {
                    margin: 0;
                    padding: 10px;
                    border-radius: 8px;
                    background: #111827;
                    color: #cbd5e1;
                    font-family:
                        Consolas,
                        monospace;
                    font-size: 9px;
                    line-height: 1.6;
                    white-space: pre-wrap;
                    overflow-x: auto;
                }

                .sample-test-list {
                    display: flex;
                    flex-direction: column;
                    gap: 7px;
                }

                .sample-test-item {
                    padding: 9px;
                    border: 1px solid #263142;
                    border-radius: 8px;
                    background: #111827;
                }

                .sample-test-item strong {
                    display: block;
                    color: #e2e8f0;
                    font-size: 9px;
                }

                .sample-test-item pre {
                    margin: 5px 0 0;
                    color: #94a3b8;
                    font-size: 8px;
                    white-space: pre-wrap;
                }

                .workspace-footer {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    gap: 10px;
                    margin-top: 10px;
                    color: #94a3b8;
                    font-size: 10px;
                }

                .workspace-footer a {
                    color: #2563eb;
                    text-decoration: none;
                    font-weight: 750;
                }

                .workspace-footer a:hover {
                    text-decoration: underline;
                }

                .contest-workspace-loading,
                .contest-workspace-error {
                    min-height: 500px;
                    display: flex;
                    flex-direction: column;
                    align-items: center;
                    justify-content: center;
                    text-align: center;
                    border: 1px solid #e2e8f0;
                    border-radius: 16px;
                    background: #ffffff;
                }

                .contest-workspace-loading {
                    gap: 8px;
                    color: #64748b;
                }

                .contest-workspace-loading strong {
                    color: #0f172a;
                    font-size: 14px;
                }

                .contest-workspace-loading span {
                    font-size: 11px;
                }

                .workspace-spinner {
                    width: 35px;
                    height: 35px;
                    margin-bottom: 6px;
                    border: 3px solid #dbeafe;
                    border-top-color: #2563eb;
                    border-radius: 50%;
                    animation: contestWorkspaceSpin 0.8s linear infinite;
                }

                @keyframes contestWorkspaceSpin {
                    to {
                        transform: rotate(360deg);
                    }
                }

                .contest-workspace-error {
                    padding: 30px;
                    box-sizing: border-box;
                }

                .error-icon {
                    width: 48px;
                    height: 48px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    margin-bottom: 12px;
                    border-radius: 14px;
                    background: #fef2f2;
                    color: #dc2626;
                    font-size: 20px;
                    font-weight: 900;
                }

                .contest-workspace-error h2 {
                    margin: 0 0 7px;
                    color: #0f172a;
                    font-size: 19px;
                }

                .contest-workspace-error p {
                    max-width: 500px;
                    margin: 0 0 17px;
                    color: #64748b;
                    font-size: 11px;
                    line-height: 1.7;
                }

                .contest-workspace-error button {
                    min-height: 35px;
                    padding: 0 13px;
                    border: 1px solid #dbe4ef;
                    border-radius: 8px;
                    background: #ffffff;
                    color: #475569;
                    cursor: pointer;
                    font-size: 10px;
                    font-weight: 800;
                }

                .contest-workspace-error button:hover {
                    border-color: #bfdbfe;
                    color: #2563eb;
                }

                @media (max-width: 1050px) {

                    .contest-workspace-grid {
                        grid-template-columns: 1fr;
                        height: auto;
                        min-height: 0;
                    }

                    .contest-problem-panel {
                        height: 500px;
                    }

                    .contest-editor-panel {
                        height: 750px;
                    }

                }

                @media (max-width: 650px) {

                    .contest-workspace {
                        padding: 10px;
                    }

                    .contest-workspace-header {
                        flex-direction: column;
                        align-items: stretch;
                    }

                    .workspace-header-right {
                        justify-content: space-between;
                    }

                    .contest-editor-panel {
                        height: 700px;
                    }

                    .editor-bottom-bar {
                        flex-direction: column;
                        align-items: stretch;
                    }

                    .submission-buttons {
                        justify-content: stretch;
                    }

                    .run-button,
                    .submit-button {
                        flex: 1;
                    }

                    .workspace-footer {
                        flex-direction: column;
                        align-items: flex-start;
                    }

                }

                @media (prefers-reduced-motion: reduce) {

                    .workspace-spinner {
                        animation: none;
                    }

                }

                `}
            </style>

        </div>
    );
}


// =========================================================
// STATUS BADGE
// =========================================================

function StatusBadge({
    status,
}) {

    const normalized =
        String(
            status || ""
        )
            .trim()
            .toUpperCase();


    const meta =
        statusMeta[
            normalized
        ] || {
            label: normalized ||
                "Unknown",
            className: "",
        };


    return (

        <span
            className={
                `result-status ${meta.className}`
            }
        >
            {meta.label}
        </span>
    );
}


// =========================================================
// SUBMISSION RESULT
// =========================================================

function SubmissionResult({
    result,
}) {

    const passed =
        Number(
            result?.passedTestCases ??
            result?.passed ??
            0
        );


    const total =
        Number(
            result?.totalTestCases ??
            result?.total ??
            0
        );


    return (

        <div>

            <div className="result-metrics">

                <div className="result-metric">

                    <span>
                        Status
                    </span>

                    <StatusBadge
                        status={
                            result?.status
                        }
                    />

                </div>


                <div className="result-metric">

                    <span>
                        Passed
                    </span>

                    <strong>
                        {passed}
                        {total > 0
                            ? ` / ${total}`
                            : ""}
                    </strong>

                </div>


                <div className="result-metric">

                    <span>
                        Runtime
                    </span>

                    <strong>
                        {result?.executionTime ??
                            0}{" "}
                        ms
                    </strong>

                </div>

            </div>


            {result?.memoryUsed !==
                undefined && (

                <div className="result-metrics">

                    <div className="result-metric">

                        <span>
                            Memory
                        </span>

                        <strong>
                            {result.memoryUsed}
                            {" "}
                            KB
                        </strong>

                    </div>

                </div>
            )}


            {result?.errorMessage && (

                <pre className="result-message">
                    {result.errorMessage}
                </pre>
            )}


            {result?.message && (

                <pre className="result-message">
                    {result.message}
                </pre>
            )}

        </div>
    );
}


// =========================================================
// SAMPLE RESULT
// =========================================================

function SampleResult({
    result,
}) {

    const passed =
        Number(
            result?.passedTestCases ??
            result?.passed ??
            0
        );


    const total =
        Number(
            result?.totalTestCases ??
            result?.total ??
            0
        );


    const tests =
        Array.isArray(
            result?.testResults
        )
            ? result.testResults
            : Array.isArray(
                result?.results
            )
                ? result.results
                : [];


    return (

        <div>

            <div className="result-metrics">

                <div className="result-metric">

                    <span>
                        Passed
                    </span>

                    <strong>
                        {passed}
                        {" / "}
                        {total}
                    </strong>

                </div>


                <div className="result-metric">

                    <span>
                        Status
                    </span>

                    <strong>
                        {String(
                            result?.status ||
                            ""
                        ).toUpperCase() ===
                        "ACCEPTED"
                            ? "Passed"
                            : "Review tests"}
                    </strong>

                </div>


                <div className="result-metric">

                    <span>
                        Runtime
                    </span>

                    <strong>
                        {result?.executionTime ??
                            0}{" "}
                        ms
                    </strong>

                </div>

            </div>


            {tests.length > 0 ? (

                <div className="sample-test-list">

                    {tests.map(
                        (
                            test,
                            index
                        ) => {

                            const passedTest =
                                test?.passed ??
                                test?.accepted ??
                                (
                                    String(
                                        test?.status ||
                                        ""
                                    ).toUpperCase() ===
                                    "ACCEPTED"
                                );


                            return (

                                <div
                                    key={
                                        test?.id ??
                                        index
                                    }
                                    className="sample-test-item"
                                >

                                    <strong>
                                        Test Case {index + 1}
                                        {" "}
                                        {passedTest
                                            ? "✓"
                                            : "✗"}
                                    </strong>


                                    {test?.input && (

                                        <pre>
                                            Input:
                                            {"\n"}
                                            {test.input}
                                        </pre>
                                    )}


                                    {test?.expectedOutput && (

                                        <pre>
                                            Expected:
                                            {"\n"}
                                            {test.expectedOutput}
                                        </pre>
                                    )}


                                    {test?.actualOutput && (

                                        <pre>
                                            Output:
                                            {"\n"}
                                            {test.actualOutput}
                                        </pre>
                                    )}

                                </div>
                            );
                        }
                    )}

                </div>

            ) : (

                <pre className="result-message">
                    {result?.message ||
                        "Sample execution completed."}
                </pre>
            )}

        </div>
    );
}