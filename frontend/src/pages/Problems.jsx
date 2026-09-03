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
  difficultyClass,
  getTopics,
} from "../utils/uiUtils";


// =========================================================
// CONSTANTS
// =========================================================

const PAGE_SIZE = 10;


// =========================================================
// NORMALIZE ARRAY RESPONSE
// =========================================================

const normalizeProblemsResponse = (
  response
) => {

  const data =
    response?.data;


  // -------------------------------------------------------
  // Normal array response
  // -------------------------------------------------------

  if (
    Array.isArray(
      data
    )
  ) {

    return data;

  }


  // -------------------------------------------------------
  // Paginated response
  // -------------------------------------------------------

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
// NORMALIZE TOPIC VALUE
// =========================================================

const normalizeTopicValue = (
  value
) => {

  return String(
    value || ""
  )
    .trim()
    .toLowerCase();

};


// =========================================================
// CHECK SOLVED STATUS
// =========================================================

const isProblemSolved = (
  problem
) => {

  // -------------------------------------------------------
  // Preferred backend field
  // -------------------------------------------------------

  if (
    typeof problem?.solved ===
    "boolean"
  ) {

    return problem.solved;

  }


  // -------------------------------------------------------
  // Fallback field
  // -------------------------------------------------------

  if (
    typeof problem?.isSolved ===
    "boolean"
  ) {

    return problem.isSolved;

  }


  // -------------------------------------------------------
  // Legacy status fallback
  // -------------------------------------------------------

  const status =
    String(
      problem?.status || ""
    )
      .trim()
      .toUpperCase();


  return (
    status ===
    "SOLVED"
  );

};


// =========================================================
// ACCEPTANCE RATE
// =========================================================

const getAcceptanceRate = (
  problem
) => {

  const rate =
    Number(
      problem?.acceptanceRate
    );


  if (
    Number.isFinite(
      rate
    )
  ) {

    return `${rate.toFixed(1)}%`;

  }


  return "0.0%";

};


// =========================================================
// OLDEST -> NEWEST
// =========================================================
//
// Older problems remain at the top.
// Newly added problems appear at the bottom.
//
// createdAt is preferred when available.
// Problem id is used as fallback.
// =========================================================

const sortOldestFirst = (
  first,
  second
) => {

  // -------------------------------------------------------
  // createdAt comparison
  // -------------------------------------------------------

  if (
    first?.createdAt &&
    second?.createdAt
  ) {

    const firstTime =
      new Date(
        first.createdAt
      ).getTime();

    const secondTime =
      new Date(
        second.createdAt
      ).getTime();


    if (
      Number.isFinite(
        firstTime
      ) &&
      Number.isFinite(
        secondTime
      ) &&
      firstTime !==
        secondTime
    ) {

      return (
        firstTime -
        secondTime
      );

    }

  }


  // -------------------------------------------------------
  // id fallback
  // -------------------------------------------------------

  const firstId =
    Number(
      first?.id || 0
    );

  const secondId =
    Number(
      second?.id || 0
    );


  return (
    firstId -
    secondId
  );

};


// =========================================================
// COMPONENT
// =========================================================

export default function Problems() {

  // =======================================================
  // DATA
  // =======================================================

  const [
    allProblems,
    setAllProblems,
  ] = useState([]);


  const [
    loading,
    setLoading,
  ] = useState(true);


  const [
    error,
    setError,
  ] = useState("");


  // =======================================================
  // FILTERS
  // =======================================================

  const [
    search,
    setSearch,
  ] = useState("");


  const [
    difficulty,
    setDifficulty,
  ] = useState("ALL");


  const [
    topic,
    setTopic,
  ] = useState("ALL");


  const [
    status,
    setStatus,
  ] = useState("ALL");


  // =======================================================
  // PAGINATION
  // =======================================================

  const [
    page,
    setPage,
  ] = useState(0);


  // =======================================================
  // LOAD ALL PROBLEMS
  // =======================================================

  useEffect(() => {

    let active =
      true;


    const loadProblems =
      async () => {

        try {

          setLoading(
            true
          );

          setError(
            ""
          );


          const response =
            await getAllProblems();


          if (
            !active
          ) {

            return;

          }


          const problems =
            normalizeProblemsResponse(
              response
            );


          setAllProblems(
            problems
          );

        } catch (
          err
        ) {

          console.error(
            "Unable to load problems:",
            err
          );


          if (
            active
          ) {

            setAllProblems(
              []
            );


            setError(
              err?.response?.data?.message ||
              "Unable to load problems."
            );

          }

        } finally {

          if (
            active
          ) {

            setLoading(
              false
            );

          }

        }

      };


    loadProblems();


    return () => {

      active =
        false;

    };

  }, []);


  // =======================================================
  // SORT PROBLEMS
  // =======================================================

  const sortedProblems =
    useMemo(() => {

      return [
        ...allProblems,
      ].sort(
        sortOldestFirst
      );

    }, [
      allProblems,
    ]);


  // =======================================================
  // TOPICS / TAGS
  // =======================================================

  const topics =
    useMemo(() => {

      const values =
        sortedProblems.flatMap(
          (
            problem
          ) =>
            getTopics(
              problem
            )
        );


      const normalized =
        values
          .map(
            (
              value
            ) =>
              String(
                value
              ).trim()
          )
          .filter(
            Boolean
          );


      const unique =
        [
          ...new Set(
            normalized.map(
              (
                value
              ) =>
                normalizeTopicValue(
                  value
                )
            )
          ),
        ];


      return unique.sort(
        (
          first,
          second
        ) =>
          first.localeCompare(
            second
          )
      );

    }, [
      sortedProblems,
    ]);


  // =======================================================
  // FILTERED PROBLEMS
  // =======================================================

  const filteredProblems =
    useMemo(() => {

      // -----------------------------------------------------
      // IMPORTANT:
      //
      // Search is TITLE ONLY.
      //
      // Example:
      //
      // Search = "sum"
      //
      // Matches:
      // "Two Sum"
      // "3Sum"
      // "Combination Sum"
      //
      // Does NOT match:
      // "Majority Element"
      //
      // even if its description contains:
      // "assume..."
      // -----------------------------------------------------

      const query =
        search
          .trim()
          .toLowerCase();


      return sortedProblems.filter(
        (
          problem
        ) => {

          // -------------------------------------------------
          // TITLE-ONLY SEARCH
          // -------------------------------------------------

          const title =
            String(
              problem?.title || ""
            )
              .trim()
              .toLowerCase();


          const matchesSearch =
            !query ||
            title.includes(
              query
            );


          if (
            !matchesSearch
          ) {

            return false;

          }


          // -------------------------------------------------
          // DIFFICULTY
          // -------------------------------------------------

          const problemDifficulty =
            String(
              problem?.difficulty ||
              ""
            )
              .trim()
              .toUpperCase();


          const matchesDifficulty =
            difficulty ===
              "ALL" ||
            problemDifficulty ===
              difficulty;


          if (
            !matchesDifficulty
          ) {

            return false;

          }


          // -------------------------------------------------
          // SOLVED / UNSOLVED
          // -------------------------------------------------

          const solved =
            isProblemSolved(
              problem
            );


          const matchesStatus =
            status ===
              "ALL" ||
            (
              status ===
                "SOLVED" &&
              solved
            ) ||
            (
              status ===
                "UNSOLVED" &&
              !solved
            );


          if (
            !matchesStatus
          ) {

            return false;

          }


          // -------------------------------------------------
          // TOPIC / TAG
          // -------------------------------------------------

          if (
            topic !==
            "ALL"
          ) {

            const problemTopics =
              getTopics(
                problem
              )
                .map(
                  (
                    value
                  ) =>
                    normalizeTopicValue(
                      value
                    )
                );


            const selectedTopic =
              normalizeTopicValue(
                topic
              );


            const matchesTopic =
              problemTopics.includes(
                selectedTopic
              );


            if (
              !matchesTopic
            ) {

              return false;

            }

          }


          return true;

        }
      );

    }, [
      sortedProblems,
      search,
      difficulty,
      topic,
      status,
    ]);


  // =======================================================
  // TOTAL RESULTS
  // =======================================================

  const totalElements =
    filteredProblems.length;


  // =======================================================
  // TOTAL PAGES
  // =======================================================

  const totalPages =
    Math.max(
      1,
      Math.ceil(
        totalElements /
        PAGE_SIZE
      )
    );


  // =======================================================
  // KEEP PAGE VALID
  // =======================================================

  useEffect(() => {

    if (
      page >=
      totalPages
    ) {

      setPage(
        Math.max(
          0,
          totalPages - 1
        )
      );

    }

  }, [
    page,
    totalPages,
  ]);


  // =======================================================
  // CURRENT PAGE
  // =======================================================

  const problems =
    useMemo(() => {

      const start =
        page *
        PAGE_SIZE;


      const end =
        start +
        PAGE_SIZE;


      return filteredProblems.slice(
        start,
        end
      );

    }, [
      filteredProblems,
      page,
    ]);


  // =======================================================
  // PAGINATION FLAGS
  // =======================================================

  const first =
    page ===
    0;


  const last =
    page >=
    totalPages - 1;


  // =======================================================
  // FILTER CHANGE
  // =======================================================

  const changeFilter =
    (
      setter,
      value
    ) => {

      setter(
        value
      );


      setPage(
        0
      );

    };


  // =======================================================
  // CLEAR FILTERS
  // =======================================================

  const clearFilters =
    () => {

      setSearch(
        ""
      );

      setDifficulty(
        "ALL"
      );

      setTopic(
        "ALL"
      );

      setStatus(
        "ALL"
      );

      setPage(
        0
      );

    };


  // =======================================================
  // HAS FILTERS
  // =======================================================

  const hasFilters =
    search.trim() !== "" ||
    difficulty !== "ALL" ||
    topic !== "ALL" ||
    status !== "ALL";


  // =======================================================
  // RENDER
  // =======================================================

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
            className="page-heading"
          >

            <div>

              <span
                className="eyebrow"
              >
                PROBLEM LIBRARY
              </span>


              <h1>
                Practice problems
              </h1>


              <p>
                Explore coding challenges by
                difficulty, topic and completion
                status.
              </p>

            </div>


            <div
              className="library-counter"
            >

              <strong>
                {
                  totalElements
                }
              </strong>


              <span>
                challenges
              </span>

            </div>

          </div>


          {/* =================================================
              FILTER PANEL
          ================================================= */}

          <div
            className="filter-panel"
          >

            {/* SEARCH */}

            <div
              className="search-field"
            >

              <span>
                ⌕
              </span>


              <input
                value={
                  search
                }
                onChange={
                  (
                    event
                  ) =>
                    changeFilter(
                      setSearch,
                      event.target.value
                    )
                }
                placeholder="Search problems..."
              />

            </div>


            {/* STATUS */}

            <select
              value={
                status
              }
              onChange={
                (
                  event
                ) =>
                  changeFilter(
                    setStatus,
                    event.target.value
                  )
              }
            >

              <option
                value="ALL"
              >
                All status
              </option>


              <option
                value="SOLVED"
              >
                Solved
              </option>


              <option
                value="UNSOLVED"
              >
                Unsolved
              </option>

            </select>


            {/* DIFFICULTY */}

            <select
              value={
                difficulty
              }
              onChange={
                (
                  event
                ) =>
                  changeFilter(
                    setDifficulty,
                    event.target.value
                  )
              }
            >

              <option
                value="ALL"
              >
                All difficulty
              </option>


              <option
                value="EASY"
              >
                Easy
              </option>


              <option
                value="MEDIUM"
              >
                Medium
              </option>


              <option
                value="HARD"
              >
                Hard
              </option>

            </select>


            {/* TOPIC */}

            <select
              value={
                topic
              }
              onChange={
                (
                  event
                ) =>
                  changeFilter(
                    setTopic,
                    event.target.value
                  )
              }
            >

              <option
                value="ALL"
              >
                All topics
              </option>


              {
                topics.map(
                  (
                    item
                  ) => (

                    <option
                      key={
                        item
                      }
                      value={
                        item
                      }
                    >
                      {
                        item
                      }
                    </option>

                  )
                )
              }

            </select>


            {/* CLEAR */}

            {
              hasFilters && (

                <button
                  type="button"
                  className="secondary-button"
                  onClick={
                    clearFilters
                  }
                >
                  Clear
                </button>

              )
            }

          </div>


          {/* =================================================
              RESULTS SUMMARY
          ================================================= */}

          {
            !loading && (

              <div
                className="results-summary"
              >

                <span>

                  Showing{" "}

                  <strong>
                    {
                      problems.length
                    }
                  </strong>

                  {" "}of{" "}

                  <strong>
                    {
                      totalElements
                    }
                  </strong>

                  {" "}problems

                </span>


                {
                  hasFilters && (

                    <span
                      className="filter-active"
                    >
                      Filters active
                    </span>

                  )
                }

              </div>

            )
          }


          {/* =================================================
              ERROR
          ================================================= */}

          {
            error && (

              <div
                className="alert error"
              >
                {
                  error
                }
              </div>

            )
          }


          {/* =================================================
              LOADING / CONTENT
          ================================================= */}

          {
            loading ? (

              <div
                className="loading-box large"
              >
                Loading problem library...
              </div>

            ) : problems.length ===
              0 ? (

              <div
                className="empty-state"
              >

                <div>
                  ⌕
                </div>


                <h2>
                  No matching problems
                </h2>


                <p>
                  No problems match the selected
                  filters.
                </p>


                {
                  hasFilters && (

                    <button
                      type="button"
                      className="secondary-button"
                      onClick={
                        clearFilters
                      }
                    >
                      Clear filters
                    </button>

                  )
                }

              </div>

            ) : (

              <>

                {/* =================================================
                    PROBLEM TABLE
                ================================================= */}

                <div
                  className="problems-table"
                >

                  {/* HEADER */}

                  <div
                    className="problem-grid-header"
                    style={{
                      gridTemplateColumns:
                        "70px minmax(220px, 1.8fr) 120px minmax(160px, 1fr) 140px 100px",
                      columnGap:
                        "24px",
                    }}
                  >

                    <span>
                      Status
                    </span>


                    <span>
                      Problem
                    </span>


                    <span>
                      Difficulty
                    </span>


                    <span>
                      Topic
                    </span>


                    <span>
                      Acceptance
                    </span>


                    <span>
                      Action
                    </span>

                  </div>


                  {/* ROWS */}

                  {
                    problems.map(
                      (
                        problem
                      ) => {

                        const solved =
                          isProblemSolved(
                            problem
                          );


                        const acceptanceRate =
                          getAcceptanceRate(
                            problem
                          );


                        return (

                          <Link
                            key={
                              problem.id
                            }
                            to={`/problems/${problem.id}`}
                            className="problem-grid-row"
                            style={{
                              gridTemplateColumns:
                                "70px minmax(220px, 1.8fr) 120px minmax(160px, 1fr) 140px 100px",
                              columnGap:
                                "24px",
                            }}
                          >

                            {/* STATUS */}

                            <span
                              className={`problem-state ${
                                solved
                                  ? "solved"
                                  : "pending"
                              }`}
                              title={
                                solved
                                  ? "Solved"
                                  : "Unsolved"
                              }
                            >

                              {
                                solved
                                  ? "✅"
                                  : "⏳"
                              }

                            </span>


                            {/* TITLE */}

                            <span
                              className="problem-title-cell"
                            >

                              <strong>
                                {
                                  problem.title
                                }
                              </strong>

                            </span>


                            {/* DIFFICULTY */}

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


                            {/* TOPIC */}

                            <span
                              className="tag-text"
                            >

                              {
                                getTopics(
                                  problem
                                )
                                  .slice(
                                    0,
                                    2
                                  )
                                  .join(
                                    " · "
                                  ) ||
                                "Not tagged"
                              }

                            </span>


                            {/* ACCEPTANCE */}

                            <span
                              className="acceptance-rate"
                            >

                              {
                                acceptanceRate
                              }

                            </span>


                            {/* ACTION */}

                            <span
                              className="row-action"
                            >

                              Open →

                            </span>

                          </Link>

                        );

                      }
                    )
                  }

                </div>


                {/* =================================================
                    PAGINATION
                ================================================= */}

                {
                  totalElements >
                    0 && (

                    <div
                      className="pagination"
                      style={{
                        display:
                          "flex",
                        alignItems:
                          "center",
                        justifyContent:
                          "space-between",
                        gap:
                          "20px",
                        flexWrap:
                          "nowrap",
                        width:
                          "100%",
                      }}
                    >

                      {/* PREVIOUS */}

                      <button
                        type="button"
                        className="secondary-button"
                        disabled={
                          first
                        }
                        onClick={() =>
                          setPage(
                            (
                              previousPage
                            ) =>
                              Math.max(
                                0,
                                previousPage -
                                  1
                              )
                          )
                        }
                      >
                        ← Previous
                      </button>


                      {/* PAGE INFO */}

                      <div
                        className="page-info"
                        style={{
                          whiteSpace:
                            "nowrap",
                          textAlign:
                            "center",
                        }}
                      >

                        Page{" "}

                        <strong>
                          {
                            page + 1
                          }
                        </strong>

                        {" "}of{" "}

                        <strong>
                          {
                            totalPages
                          }
                        </strong>

                      </div>


                      {/* NEXT */}

                      <button
                        type="button"
                        className="secondary-button"
                        disabled={
                          last
                        }
                        onClick={() =>
                          setPage(
                            (
                              nextPage
                            ) =>
                              Math.min(
                                totalPages -
                                  1,
                                nextPage +
                                  1
                              )
                          )
                        }
                      >
                        Next →
                      </button>

                    </div>

                  )
                }

              </>

            )
          }

        </div>

      </main>

    </div>

  );

}