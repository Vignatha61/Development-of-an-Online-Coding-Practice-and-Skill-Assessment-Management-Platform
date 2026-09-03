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
  getProblemById,
} from "../services/problemService";

import {
  getProblemSubmissions,
} from "../services/submissionService";

import {
  getMyXP,
  getProblemUnlocks,
  unlockHint,
  unlockEditorial,
} from "../services/xpService";

import {
  difficultyClass,
  getApproaches,
  getTopics,
  statusMeta,
} from "../utils/uiUtils";


// =========================================================
// CONSTANTS
// =========================================================

const HINT_XP = 2;
const EDITORIAL_XP = 10;


// =========================================================
// COMPONENT
// =========================================================

export default function ProblemDetails() {
  const { id } = useParams();
  const navigate = useNavigate();

  // =========================================================
  // PROBLEM STATE
  // =========================================================

  const [problem, setProblem] =
    useState(null);

  const [submissions, setSubmissions] =
    useState([]);

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState("");


  // =========================================================
  // XP STATE
  // =========================================================

  const [currentXP, setCurrentXP] =
    useState(null);


  // =========================================================
  // HINT / EDITORIAL STATE
  // =========================================================

  const [unlockedHints, setUnlockedHints] =
    useState([]);

  const [editorialUnlocked, setEditorialUnlocked] =
    useState(false);

  const [
    unlockingHintIndex,
    setUnlockingHintIndex,
  ] = useState(null);

  const [
    editorialUnlocking,
    setEditorialUnlocking,
  ] = useState(false);

  const [rewardMessage, setRewardMessage] =
    useState("");

  const [rewardType, setRewardType] =
    useState("success");


  // =========================================================
  // NORMALIZE UNLOCK INDEX
  // =========================================================

  const normalizeIndex = (value) => {
    const number = Number(value);

    return Number.isInteger(number)
      ? number
      : null;
  };


  // =========================================================
  // LOAD PROBLEM
  // LOAD SUBMISSIONS
  // LOAD UNLOCKS
  // LOAD XP
  // =========================================================

  useEffect(() => {
    let active = true;

    const loadProblem = async () => {
      try {
        setLoading(true);
        setError("");
        setRewardMessage("");

        const [
          problemResponse,
          submissionResponse,
          unlockResponse,
          xpResponse,
        ] = await Promise.all([
          getProblemById(id),
          getProblemSubmissions(id),
          getProblemUnlocks(id),
          getMyXP(),
        ]);

        if (!active) {
          return;
        }


        // =====================================================
        // PROBLEM
        // =====================================================

        setProblem(
          problemResponse?.data || {}
        );


        // =====================================================
        // SUBMISSIONS
        // =====================================================

        setSubmissions(
          Array.isArray(
            submissionResponse?.data
          )
            ? submissionResponse.data
            : []
        );


        // =====================================================
        // XP
        // =====================================================

        const xpValue =
          xpResponse?.data?.xp ??
          xpResponse?.data?.balance ??
          xpResponse?.data?.currentXp ??
          null;

        setCurrentXP(
          xpValue !== null
            ? Number(xpValue)
            : null
        );


        // =====================================================
        // UNLOCKS
        // =====================================================

        const unlocks =
          Array.isArray(
            unlockResponse?.data
          )
            ? unlockResponse.data
            : [];


        // =====================================================
        // RESTORE HINT UNLOCKS
        // =====================================================

        const hintIndexes =
          unlocks
            .filter(
              (unlock) =>
                String(
                  unlock?.contentType || ""
                )
                  .trim()
                  .toUpperCase() ===
                "HINT"
            )
            .map(
              (unlock) =>
                normalizeIndex(
                  unlock?.contentIndex
                )
            )
            .filter(
              (index) =>
                index !== null
            );


        setUnlockedHints(
          [...new Set(hintIndexes)]
            .sort(
              (a, b) =>
                a - b
            )
        );


        // =====================================================
        // RESTORE EDITORIAL UNLOCK
        // =====================================================

        const hasEditorialUnlock =
          unlocks.some(
            (unlock) =>
              String(
                unlock?.contentType || ""
              )
                .trim()
                .toUpperCase() ===
              "EDITORIAL"
          );

        setEditorialUnlocked(
          hasEditorialUnlock
        );

      } catch (err) {
        console.error(
          "Unable to load problem details:",
          err
        );

        if (active) {
          setError(
            err?.response?.data?.message ||
            "Unable to load this problem."
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    loadProblem();

    return () => {
      active = false;
    };
  }, [id]);


  // =========================================================
  // LISTEN FOR XP UPDATES
  // =========================================================

  useEffect(() => {
    const refreshXP = async () => {
      try {
        const response =
          await getMyXP();

        const xpValue =
          response?.data?.xp ??
          response?.data?.balance ??
          response?.data?.currentXp ??
          null;

        if (xpValue !== null) {
          setCurrentXP(
            Number(xpValue)
          );
        }
      } catch (err) {
        console.error(
          "Unable to refresh XP:",
          err
        );
      }
    };

    window.addEventListener(
      "xp-updated",
      refreshXP
    );

    return () => {
      window.removeEventListener(
        "xp-updated",
        refreshXP
      );
    };
  }, []);


  // =========================================================
  // LATEST SUBMISSIONS
  // =========================================================

  const latest = useMemo(() => {
    return submissions
      .slice()
      .sort(
        (a, b) =>
          new Date(
            b?.submittedAt || 0
          ) -
          new Date(
            a?.submittedAt || 0
          )
      )
      .slice(0, 6);
  }, [submissions]);


  // =========================================================
  // NORMALIZE HINTS
  // =========================================================

  const hints = useMemo(() => {
    const rawHints =
      problem?.hints ??
      problem?.hint ??
      "";

    if (Array.isArray(rawHints)) {
      return rawHints
        .map((hint) =>
          String(hint).trim()
        )
        .filter(Boolean);
    }

    if (
      typeof rawHints ===
      "string"
    ) {
      return rawHints
        .split(/\r?\n+/)
        .map((hint) =>
          hint
            .replace(/^[-*]\s*/, "")
            .trim()
        )
        .filter(Boolean);
    }

    return [];
  }, [problem]);


  // =========================================================
  // EDITORIAL
  // =========================================================

  const editorial = useMemo(() => {
    return String(
      problem?.editorial || ""
    ).trim();
  }, [problem]);


  // =========================================================
  // CONTENT AVAILABILITY
  // =========================================================

  const hasHints =
    hints.length > 0;

  const hasEditorial =
    editorial.length > 0;


  // =========================================================
  // EDITORIAL ATTEMPT REQUIREMENT
  // =========================================================

  const editorialUnlockAttempts =
    Number(
      problem?.editorialUnlockAttempts ??
      3
    );


  // =========================================================
  // CHECK HINT UNLOCKED
  // =========================================================

  const isHintUnlocked = (
    hintIndex
  ) => {
    return unlockedHints.includes(
      hintIndex
    );
  };


  // =========================================================
  // CHECK ENOUGH XP
  // =========================================================

  const hasEnoughXP = (
    cost
  ) => {
    if (
      currentXP === null ||
      Number.isNaN(currentXP)
    ) {
      return true;
    }

    return currentXP >= cost;
  };


  // =========================================================
  // DISPLAY SUCCESS
  // =========================================================

  const showSuccess = (
    message
  ) => {
    setRewardType(
      "success"
    );

    setRewardMessage(
      message
    );
  };


  // =========================================================
  // DISPLAY ERROR
  // =========================================================

  const showError = (
    message
  ) => {
    setRewardType(
      "error"
    );

    setRewardMessage(
      message
    );
  };


  // =========================================================
  // UNLOCK ONE HINT
  // =========================================================

  const handleUnlockHint =
    async (hintIndex) => {

      // -------------------------------------------------------
      // BASIC VALIDATION
      // -------------------------------------------------------

      if (
        !hasHints ||
        hintIndex < 0 ||
        hintIndex >= hints.length
      ) {
        return;
      }


      // -------------------------------------------------------
      // ALREADY UNLOCKED
      // -------------------------------------------------------

      if (
        isHintUnlocked(
          hintIndex
        )
      ) {
        return;
      }


      // -------------------------------------------------------
      // ANOTHER HINT IS BEING UNLOCKED
      // -------------------------------------------------------

      if (
        unlockingHintIndex !== null
      ) {
        return;
      }


      // -------------------------------------------------------
      // LOCAL XP CHECK
      // -------------------------------------------------------

      if (
        !hasEnoughXP(
          HINT_XP
        )
      ) {
        showError(
          `Not enough XP. You need ${HINT_XP} XP to unlock this hint.`
        );

        return;
      }


      try {
        setUnlockingHintIndex(
          hintIndex
        );

        setRewardMessage("");


        // -----------------------------------------------------
        // BACKEND UNLOCK
        // -----------------------------------------------------

        const response =
          await unlockHint(
            problem.id,
            hintIndex
          );


        // -----------------------------------------------------
        // UPDATE UNLOCKED HINTS
        // -----------------------------------------------------

        setUnlockedHints(
          (previous) => {

            if (
              previous.includes(
                hintIndex
              )
            ) {
              return previous;
            }

            return [
              ...previous,
              hintIndex,
            ].sort(
              (a, b) =>
                a - b
            );
          }
        );


        // -----------------------------------------------------
        // UPDATE XP FROM BACKEND
        // -----------------------------------------------------

        const responseXP =
          response?.data?.xp ??
          response?.data?.currentXp ??
          response?.data?.balance;

        if (
          responseXP !== undefined &&
          responseXP !== null
        ) {
          setCurrentXP(
            Number(responseXP)
          );
        } else {
          try {
            const xpResponse =
              await getMyXP();

            const latestXP =
              xpResponse?.data?.xp ??
              xpResponse?.data?.balance ??
              xpResponse?.data?.currentXp;

            if (
              latestXP !== undefined &&
              latestXP !== null
            ) {
              setCurrentXP(
                Number(latestXP)
              );
            }
          } catch (xpError) {
            console.error(
              "Unable to refresh XP:",
              xpError
            );
          }
        }


        // -----------------------------------------------------
        // SUCCESS MESSAGE
        // -----------------------------------------------------

        showSuccess(
          `-${HINT_XP} XP · Hint ${
            hintIndex + 1
          } unlocked permanently.`
        );


        // -----------------------------------------------------
        // REFRESH NAVBAR XP
        // -----------------------------------------------------

        window.dispatchEvent(
          new Event(
            "xp-updated"
          )
        );

      } catch (err) {
        console.error(
          "Unable to unlock hint:",
          err
        );

        const message =
          err?.response?.data
            ?.message ||
          err?.response?.data
            ?.error ||
          "Unable to unlock this hint.";

        showError(
          message
        );

      } finally {
        setUnlockingHintIndex(
          null
        );
      }
    };


  // =========================================================
  // UNLOCK EDITORIAL
  // =========================================================

  const handleUnlockEditorial =
    async () => {

      // -------------------------------------------------------
      // BASIC VALIDATION
      // -------------------------------------------------------

      if (
        !hasEditorial ||
        editorialUnlocked ||
        editorialUnlocking
      ) {
        return;
      }


      // -------------------------------------------------------
      // LOCAL XP CHECK
      // -------------------------------------------------------

      if (
        !hasEnoughXP(
          EDITORIAL_XP
        )
      ) {
        showError(
          `Not enough XP. You need ${EDITORIAL_XP} XP to unlock the editorial.`
        );

        return;
      }


      try {
        setEditorialUnlocking(
          true
        );

        setRewardMessage("");


        // -----------------------------------------------------
        // BACKEND UNLOCK
        // -----------------------------------------------------

        const response =
          await unlockEditorial(
            problem.id
          );


        // -----------------------------------------------------
        // PERMANENT UNLOCK
        // -----------------------------------------------------

        setEditorialUnlocked(
          true
        );


        // -----------------------------------------------------
        // UPDATE XP
        // -----------------------------------------------------

        const responseXP =
          response?.data?.xp ??
          response?.data?.currentXp ??
          response?.data?.balance;

        if (
          responseXP !== undefined &&
          responseXP !== null
        ) {
          setCurrentXP(
            Number(responseXP)
          );
        } else {
          try {
            const xpResponse =
              await getMyXP();

            const latestXP =
              xpResponse?.data?.xp ??
              xpResponse?.data?.balance ??
              xpResponse?.data?.currentXp;

            if (
              latestXP !== undefined &&
              latestXP !== null
            ) {
              setCurrentXP(
                Number(latestXP)
              );
            }
          } catch (xpError) {
            console.error(
              "Unable to refresh XP:",
              xpError
            );
          }
        }


        // -----------------------------------------------------
        // SUCCESS
        // -----------------------------------------------------

        showSuccess(
          `-${EDITORIAL_XP} XP · Editorial unlocked permanently.`
        );


        // -----------------------------------------------------
        // REFRESH NAVBAR XP
        // -----------------------------------------------------

        window.dispatchEvent(
          new Event(
            "xp-updated"
          )
        );

      } catch (err) {
        console.error(
          "Unable to unlock editorial:",
          err
        );

        const message =
          err?.response?.data
            ?.message ||
          err?.response?.data
            ?.error ||
          "Unable to unlock the editorial.";

        showError(
          message
        );

      } finally {
        setEditorialUnlocking(
          false
        );
      }
    };


  // =========================================================
  // LOADING
  // =========================================================

  if (loading) {
    return (
      <div className="app-shell">

        <Navbar />

        <main className="main-content">

          <div className="content-container">

            <div className="loading-box large">
              Loading problem...
            </div>

          </div>

        </main>

      </div>
    );
  }


  // =========================================================
  // ERROR
  // =========================================================

  if (
    error ||
    !problem
  ) {
    return (
      <div className="app-shell">

        <Navbar />

        <main className="main-content">

          <div className="content-container">

            <div className="empty-state">

              <h2>
                {error ||
                  "Problem not found"}
              </h2>

              <button
                className="secondary-button"
                onClick={() =>
                  navigate(
                    "/problems"
                  )
                }
              >
                Back to problems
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

        <div className="content-container">

          {/* =================================================
              BREADCRUMBS
          ================================================= */}

          <div className="breadcrumbs">

            <Link to="/problems">
              Problems
            </Link>

            <span>/</span>

            <span>
              {problem.title}
            </span>

          </div>


          {/* =================================================
              DETAIL LAYOUT
          ================================================= */}

          <div className="detail-layout problem-detail-layout">

            {/* =================================================
                MAIN CONTENT
            ================================================= */}

            <article className="detail-card">

              {/* =================================================
                  TITLE
              ================================================= */}

              <div className="detail-title-row">

                <div>

                  <span className="eyebrow">
                    CODING CHALLENGE #
                    {problem.id}
                  </span>

                  <h1>
                    {problem.title}
                  </h1>

                </div>

                <span
                  className={difficultyClass(
                    problem.difficulty
                  )}
                >
                  {problem.difficulty}
                </span>

              </div>


              {/* =================================================
                  TAGS
              ================================================= */}

              <div className="tag-row">

                {getTopics(problem).map(
                  (topic) => (
                    <span
                      className="tag"
                      key={`t-${topic}`}
                    >
                      {topic}
                    </span>
                  )
                )}

                {getApproaches(problem).map(
                  (approach) => (
                    <span
                      className="tag muted"
                      key={`a-${approach}`}
                    >
                      {approach}
                    </span>
                  )
                )}

              </div>


              {/* =================================================
                  DESCRIPTION
              ================================================= */}

              <DetailSection
                title="Description"
              >
                <p>
                  {problem.description ||
                    "No description available."}
                </p>
              </DetailSection>


              {/* =================================================
                  INPUT / OUTPUT
              ================================================= */}

              <div className="two-detail">

                <DetailSection title="Input">

                  <p>
                    {problem.inputFormat ||
                      "Use the input format specified by the challenge."}
                  </p>

                </DetailSection>

                <DetailSection title="Output">

                  <p>
                    {problem.outputFormat ||
                      "Print the required result."}
                  </p>

                </DetailSection>

              </div>


              {/* =================================================
                  CONSTRAINTS
              ================================================= */}

              {problem.constraints && (
                <DetailSection title="Constraints">

                  <pre className="code-block">
                    {problem.constraints}
                  </pre>

                </DetailSection>
              )}


              {/* =================================================
                  EXAMPLES
              ================================================= */}

              <div className="example-grid">

                <div>

                  <h3>
                    Example input
                  </h3>

                  <pre className="code-block">
                    {problem.sampleInput ||
                      "—"}
                  </pre>

                </div>

                <div>

                  <h3>
                    Example output
                  </h3>

                  <pre className="code-block">
                    {problem.sampleOutput ||
                      "—"}
                  </pre>

                </div>

              </div>


              {/* =================================================
                  XP BALANCE
              ================================================= */}

              <section className="detail-section">

                <div className="xp-balance-card">

                  <div>

                    <span className="eyebrow">
                      YOUR XP
                    </span>

                    <h3>
                      {currentXP !== null
                        ? currentXP
                        : "—"}{" "}
                      XP
                    </h3>

                  </div>

                  <div className="xp-cost-info">

                    <span>
                      💡 Hint:{" "}
                      {HINT_XP} XP
                    </span>

                    <span>
                      📖 Editorial:{" "}
                      {EDITORIAL_XP} XP
                    </span>

                  </div>

                </div>

              </section>


              {/* =================================================
                  HINTS
              ================================================= */}

              <section className="detail-section">

                <div className="section-heading">

                  <div>

                    <span className="eyebrow">
                      OPTIONAL HELP
                    </span>

                    <h2>
                      💡 Hints
                    </h2>

                  </div>

                  {hasHints && (
                    <span className="count-chip">
                      {
                        unlockedHints.length
                      }{" "}
                      / {hints.length} unlocked
                    </span>
                  )}

                </div>


                {!hasHints ? (

                  <div className="empty-box">
                    No hints are available
                    for this problem.
                  </div>

                ) : (

                  <div className="hints-list">

                    {hints.map(
                      (
                        hint,
                        index
                      ) => {

                        const unlocked =
                          isHintUnlocked(
                            index
                          );

                        const unlocking =
                          unlockingHintIndex ===
                          index;

                        return (
                          <div
                            className={
                              unlocked
                                ? "hint-item hint-unlocked"
                                : "hint-item hint-locked"
                            }
                            key={`hint-${index}`}
                          >

                            {/* NUMBER */}

                            <span className="hint-number">
                              {index + 1}
                            </span>


                            {/* CONTENT */}

                            <div className="hint-main">

                              <strong>
                                Hint{" "}
                                {index + 1}
                              </strong>

                              {unlocked ? (

                                <p className="hint-visible-text">
                                  {hint}
                                </p>

                              ) : (

                                <p className="hint-hidden-text">
                                  🔒 This hint is
                                  locked. Unlock
                                  it only when you
                                  need additional
                                  help.
                                </p>

                              )}

                            </div>


                            {/* ACTION */}

                            <div className="hint-action">

                              {unlocked ? (

                                <span className="unlock-status">
                                  ✓ Unlocked
                                </span>

                              ) : (

                                <button
                                  type="button"
                                  className="secondary-button unlock-button"
                                  disabled={
                                    unlockingHintIndex !==
                                    null
                                  }
                                  onClick={() =>
                                    handleUnlockHint(
                                      index
                                    )
                                  }
                                >

                                  {unlocking ? (
                                    <>
                                      <span className="unlock-spinner" />
                                      Unlocking...
                                    </>
                                  ) : (
                                    <>
                                      💡 Unlock ·{" "}
                                      {HINT_XP} XP
                                    </>
                                  )}

                                </button>

                              )}

                            </div>

                          </div>
                        );
                      }
                    )}

                  </div>

                )}

              </section>


              {/* =================================================
                  EDITORIAL
              ================================================= */}

              <section className="detail-section">

                <div className="section-heading">

                  <div>

                    <span className="eyebrow">
                      OPTIONAL SOLUTION
                    </span>

                    <h2>
                      📖 Editorial
                    </h2>

                  </div>

                </div>


                {!hasEditorial ? (

                  <div className="empty-box">
                    No editorial is available
                    for this problem yet.
                  </div>

                ) : editorialUnlocked ? (

                  <div className="revealed-content editorial-reveal">

                    <div className="reward-banner">

                      <span>
                        ✓
                      </span>

                      <strong>
                        Editorial unlocked
                      </strong>

                      <span>
                        Permanently available
                      </span>

                    </div>

                    <div className="editorial-text">

                      {editorial
                        .split(/\r?\n/)
                        .map(
                          (
                            line,
                            index
                          ) => (
                            <p
                              key={`editorial-${index}`}
                            >
                              {line ||
                                "\u00A0"}
                            </p>
                          )
                        )}

                    </div>

                  </div>

                ) : (

                  <div className="unlock-card editorial-unlock-card">

                    <div className="unlock-icon editorial-icon">
                      🔒
                    </div>

                    <div className="unlock-content">

                      <h3>
                        Editorial is hidden
                      </h3>

                      <p>
                        Try solving the
                        problem first. The
                        complete solution can
                        be unlocked when you
                        need it.
                      </p>

                      <span className="unlock-cost">
                        Unlock after{" "}
                        {editorialUnlockAttempts}{" "}
                        failed attempts ·{" "}
                        {EDITORIAL_XP} XP
                      </span>

                    </div>

                    <button
                      type="button"
                      className="secondary-button unlock-button"
                      disabled={
                        editorialUnlocking
                      }
                      onClick={
                        handleUnlockEditorial
                      }
                    >

                      {editorialUnlocking ? (
                        <>
                          <span className="unlock-spinner" />
                          Unlocking...
                        </>
                      ) : (
                        <>
                          📖 Unlock ·{" "}
                          {EDITORIAL_XP} XP
                        </>
                      )}

                    </button>

                  </div>

                )}

              </section>


              {/* =================================================
                  REWARD MESSAGE
              ================================================= */}

              {rewardMessage && (
                <div
                  className={`reward-message ${
                    rewardType ===
                    "error"
                      ? "reward-error"
                      : ""
                  }`}
                >
                  {rewardType ===
                  "error"
                    ? "⚠️"
                    : "✨"}{" "}
                  {rewardMessage}
                </div>
              )}


              {/* =================================================
                  SUBMISSION HISTORY
              ================================================= */}

              <section className="detail-section">

                <div className="section-heading">

                  <div>

                    <span className="eyebrow">
                      PROBLEM HISTORY
                    </span>

                    <h2>
                      Submissions for this
                      problem
                    </h2>

                  </div>

                  <span className="count-chip">
                    {submissions.length}{" "}
                    attempts
                  </span>

                </div>


                {latest.length ? (

                  <div className="mini-submissions">

                    {latest.map(
                      (submission) => {

                        const [
                          cls,
                          icon,
                          label,
                        ] =
                          statusMeta(
                            submission.status
                          );

                        return (
                          <div
                            className="mini-submission"
                            key={
                              submission.id
                            }
                          >

                            <span
                              className={cls}
                            >
                              {icon}{" "}
                              {label}
                            </span>

                            <span>
                              {
                                submission.language ||
                                "—"
                              }
                            </span>

                            <span>
                              {
                                submission.executionTime ??
                                0
                              }{" "}
                              ms
                            </span>

                            <span>
                              {submission.submittedAt
                                ? new Date(
                                    submission.submittedAt
                                  ).toLocaleString()
                                : "—"}
                            </span>

                          </div>
                        );
                      }
                    )}

                  </div>

                ) : (

                  <div className="empty-box">
                    No submissions for this
                    problem yet.
                  </div>

                )}

              </section>


              {/* =================================================
                  WORKSPACE
              ================================================= */}

              <Link
                to={`/problems/${problem.id}/submit`}
                className="primary-button"
              >
                Open coding workspace →
              </Link>

            </article>


            {/* =================================================
                SIDEBAR
            ================================================= */}

            <aside className="detail-sidebar">

              <div className="side-card sticky-card">

                <span className="eyebrow">
                  READY TO SOLVE?
                </span>

                <h3>
                  Open the workspace
                </h3>

                <p>
                  The problem stays visible
                  while your editor, timer,
                  testcase panel and
                  evaluation results remain
                  available.
                </p>

                <Link
                  to={`/problems/${problem.id}/submit`}
                  className="primary-button wide"
                >
                  Start solving
                </Link>

                <div className="side-stat">

                  <span>
                    Difficulty
                  </span>

                  <strong>
                    {problem.difficulty ||
                      "—"}
                  </strong>

                </div>

                <div className="side-stat">

                  <span>
                    Attempts
                  </span>

                  <strong>
                    {submissions.length}
                  </strong>

                </div>

                <div className="side-stat">

                  <span>
                    Your XP
                  </span>

                  <strong>
                    {currentXP !== null
                      ? currentXP
                      : "—"}
                  </strong>

                </div>

              </div>


              <div className="side-card">

                <h3>
                  Practice strategy
                </h3>

                <p>
                  Read constraints first.
                  Choose an approach, test
                  edge cases, then optimize
                  only when the correct
                  solution is stable.
                </p>

              </div>


              {/* =================================================
                  HINT / EDITORIAL STATUS
              ================================================= */}

              <div className="side-card">

                <h3>
                  Help status
                </h3>

                <div className="side-stat">

                  <span>
                    Hints
                  </span>

                  <strong>
                    {hasHints
                      ? `${unlockedHints.length}/${hints.length}`
                      : "None"}
                  </strong>

                </div>

                <div className="side-stat">

                  <span>
                    Editorial
                  </span>

                  <strong>
                    {!hasEditorial
                      ? "None"
                      : editorialUnlocked
                        ? "Unlocked"
                        : "Locked"}
                  </strong>

                </div>

              </div>

            </aside>

          </div>

        </div>

      </main>


      {/* =======================================================
          HINT / EDITORIAL STYLES
      ======================================================= */}

      <style>
        {`

          /* =====================================================
             XP BALANCE
          ===================================================== */

          .xp-balance-card {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 20px;
            padding: 18px 20px;
            border: 1px solid var(--border, #d9dee7);
            border-radius: 14px;
            background: var(--surface, #ffffff);
          }

          .xp-balance-card h3 {
            margin: 4px 0 0;
            font-size: 22px;
            font-weight: 800;
          }

          .xp-cost-info {
            display: flex;
            flex-direction: column;
            gap: 6px;
            font-size: 13px;
            font-weight: 700;
            opacity: 0.8;
          }


          /* =====================================================
             HINT LIST
          ===================================================== */

          .hints-list {
            display: flex;
            flex-direction: column;
            gap: 12px;
          }


          .hint-item {
            display: grid;
            grid-template-columns: auto 1fr auto;
            align-items: center;
            gap: 14px;
            padding: 16px;
            border-radius: 12px;
            border: 1px solid var(--border, #d9dee7);
            background: var(--surface, #ffffff);
            transition:
              transform 0.2s ease,
              box-shadow 0.2s ease,
              border-color 0.2s ease;
          }


          .hint-item:hover {
            transform: translateY(-1px);
            box-shadow:
              0 8px 24px rgba(0, 0, 0, 0.06);
          }


          .hint-locked {
            opacity: 0.9;
          }


          .hint-unlocked {
            border-color:
              rgba(34, 197, 94, 0.3);
          }


          .hint-number {
            min-width: 30px;
            width: 30px;
            height: 30px;
            display: flex;
            align-items: center;
            justify-content: center;
            border-radius: 50%;
            font-size: 13px;
            font-weight: 800;
            background:
              rgba(255, 193, 7, 0.14);
          }


          .hint-unlocked .hint-number {
            background:
              rgba(34, 197, 94, 0.14);
          }


          .hint-main {
            min-width: 0;
          }


          .hint-main strong {
            display: block;
            margin-bottom: 5px;
          }


          .hint-main p {
            margin: 0;
            line-height: 1.6;
          }


          .hint-hidden-text {
            opacity: 0.65;
          }


          .hint-visible-text {
            animation:
              hintReveal 0.45s ease;
          }


          .hint-action {
            display: flex;
            align-items: center;
            justify-content: flex-end;
          }


          .unlock-status {
            display: inline-flex;
            align-items: center;
            white-space: nowrap;
            padding: 8px 12px;
            border-radius: 999px;
            font-size: 12px;
            font-weight: 800;
            background:
              rgba(34, 197, 94, 0.1);
          }


          /* =====================================================
             EDITORIAL UNLOCK CARD
          ===================================================== */

          .unlock-card {
            position: relative;
            display: grid;
            grid-template-columns: auto 1fr auto;
            align-items: center;
            gap: 18px;
            padding: 22px;
            border: 1px solid var(--border, #d9dee7);
            border-radius: 16px;
            background: var(--surface, #ffffff);
            overflow: hidden;
          }


          .unlock-icon {
            width: 52px;
            height: 52px;
            display: flex;
            align-items: center;
            justify-content: center;
            border-radius: 14px;
            background:
              rgba(255, 193, 7, 0.12);
            font-size: 25px;
          }


          .editorial-icon {
            background:
              rgba(99, 102, 241, 0.1);
          }


          .unlock-content h3 {
            margin: 0 0 6px;
          }


          .unlock-content p {
            margin: 0 0 8px;
            line-height: 1.6;
          }


          .unlock-cost {
            display: inline-flex;
            font-size: 13px;
            font-weight: 700;
            opacity: 0.75;
          }


          .unlock-button {
            white-space: nowrap;
          }


          .unlock-button:disabled {
            cursor: wait;
            opacity: 0.75;
          }


          .unlock-spinner {
            width: 14px;
            height: 14px;
            display: inline-block;
            margin-right: 8px;
            border: 2px solid currentColor;
            border-right-color: transparent;
            border-radius: 50%;
            vertical-align: -2px;
            animation:
              unlockSpin 0.65s linear infinite;
          }


          /* =====================================================
             REVEALED EDITORIAL
          ===================================================== */

          .revealed-content {
            animation:
              revealContent 0.5s ease;
          }


          .reward-banner {
            display: flex;
            align-items: center;
            gap: 8px;
            margin-bottom: 18px;
            padding: 11px 15px;
            border-radius: 10px;
            background:
              rgba(34, 197, 94, 0.1);
            border:
              1px solid rgba(34, 197, 94, 0.2);
          }


          .reward-banner strong {
            font-weight: 800;
          }


          .editorial-text {
            line-height: 1.8;
          }


          .editorial-text p {
            margin: 0 0 14px;
          }


          /* =====================================================
             REWARD MESSAGE
          ===================================================== */

          .reward-message {
            margin: 14px 0;
            padding: 10px 14px;
            border-radius: 10px;
            font-size: 13px;
            font-weight: 700;
            background:
              rgba(34, 197, 94, 0.08);
            border:
              1px solid rgba(34, 197, 94, 0.16);
          }


          .reward-message.reward-error {
            background:
              rgba(239, 68, 68, 0.08);
            border-color:
              rgba(239, 68, 68, 0.18);
          }


          /* =====================================================
             ANIMATIONS
          ===================================================== */

          @keyframes unlockSpin {
            to {
              transform: rotate(360deg);
            }
          }


          @keyframes hintReveal {
            from {
              opacity: 0;
              transform: translateY(6px);
            }

            to {
              opacity: 1;
              transform: translateY(0);
            }
          }


          @keyframes revealContent {
            from {
              opacity: 0;
              transform: translateY(10px);
            }

            to {
              opacity: 1;
              transform: translateY(0);
            }
          }


          /* =====================================================
             MOBILE
          ===================================================== */

          @media (max-width: 760px) {

            .xp-balance-card {
              flex-direction: column;
              align-items: flex-start;
            }


            .xp-cost-info {
              width: 100%;
            }


            .hint-item {
              grid-template-columns:
                auto 1fr;
            }


            .hint-action {
              grid-column: 1 / -1;
              justify-content: stretch;
            }


            .hint-action button {
              width: 100%;
            }


            .unlock-card {
              grid-template-columns:
                auto 1fr;
            }


            .unlock-button {
              grid-column: 1 / -1;
              width: 100%;
            }

          }


          /* =====================================================
             REDUCED MOTION
          ===================================================== */

          @media (prefers-reduced-motion: reduce) {

            .hint-visible-text,
            .revealed-content {
              animation: none !important;
            }


            .hint-item {
              transition: none !important;
            }

          }

        `}
      </style>

    </div>
  );
}


// =========================================================
// DETAIL SECTION
// =========================================================

function DetailSection({
  title,
  children,
}) {
  return (
    <section className="detail-section">

      <h2>
        {title}
      </h2>

      {children}

    </section>
  );
}