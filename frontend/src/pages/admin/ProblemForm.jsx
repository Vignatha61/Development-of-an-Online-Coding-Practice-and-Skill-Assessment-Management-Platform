import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import Navbar from "../../components/Navbar";

import {
  createProblem,
  getProblemById,
  updateProblem,
} from "../../services/problemService";

import {
  createTestCase,
  getAllTestCasesByProblem,
  updateTestCase,
  deleteTestCase,
} from "../../services/testCaseService";

// =========================================================
// CONSTANTS
// =========================================================

const LANGUAGES = [
  "JAVA",
  "PYTHON",
  "CPP",
  "JAVASCRIPT",
];

const DIFFICULTIES = [
  "EASY",
  "MEDIUM",
  "HARD",
];

// =========================================================
// EMPTY TEST CASE
// =========================================================

const emptyTestCase = (index = 1) => ({
  id: null,
  input: "",
  expectedOutput: "",
  hidden: false,
  timeLimit: 5000,
  memoryLimit: 512,
  explanation: "",
  orderIndex: index,
});

// =========================================================
// INITIAL FORM
// =========================================================

const initialForm = {
  title: "",
  description: "",
  difficulty: "EASY",
  topic: "",
  tags: [],
  tagInput: "",
  approach: "",
  inputFormat: "",
  outputFormat: "",
  constraints: "",
  sampleInput: "",
  sampleOutput: "",

  starterCode: {
    JAVA: "",
    PYTHON: "",
    CPP: "",
    JAVASCRIPT: "",
  },

  hints: "",
  editorial: "",
  editorialUnlockAttempts: 3,

  testCases: [
    emptyTestCase(1),
  ],
};

// =========================================================
// NORMALIZE TAGS
// =========================================================

function normalizeTags(problem) {
  if (Array.isArray(problem?.tags)) {
    return problem.tags;
  }

  if (typeof problem?.tags === "string") {
    return problem.tags
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);
  }

  if (Array.isArray(problem?.topicTags)) {
    return problem.topicTags;
  }

  return [];
}

// =========================================================
// NORMALIZE STARTER CODE
// =========================================================

function normalizeStarterCode(problem) {
  return {
    JAVA:
      problem?.javaStarterCode ||
      problem?.starterCode?.JAVA ||
      problem?.starterCode?.java ||
      "",

    PYTHON:
      problem?.pythonStarterCode ||
      problem?.starterCode?.PYTHON ||
      problem?.starterCode?.python ||
      "",

    CPP:
      problem?.cppStarterCode ||
      problem?.starterCode?.CPP ||
      problem?.starterCode?.cpp ||
      problem?.starterCode?.["C++"] ||
      "",

    JAVASCRIPT:
      problem?.javascriptStarterCode ||
      problem?.starterCode?.JAVASCRIPT ||
      problem?.starterCode?.javascript ||
      problem?.starterCode?.js ||
      "",
  };
}

// =========================================================
// NORMALIZE TEST CASE
// =========================================================

function normalizeTestCase(testCase, index) {
  return {
    id: testCase?.id ?? null,

    input:
      testCase?.input ??
      "",

    expectedOutput:
      testCase?.expectedOutput ??
      testCase?.expected_output ??
      "",

    hidden:
      testCase?.hidden ??
      testCase?.isHidden ??
      false,

    timeLimit:
      testCase?.timeLimit ??
      5000,

    memoryLimit:
      testCase?.memoryLimit ??
      512,

    explanation:
      testCase?.explanation ??
      "",

    orderIndex:
      testCase?.orderIndex ??
      index + 1,
  };
}

// =========================================================
// NORMALIZE TEST CASES
// =========================================================

function normalizeTestCases(problem) {
  const cases =
    problem?.testCases ||
    problem?.test_cases ||
    [];

  if (
    !Array.isArray(cases) ||
    cases.length === 0
  ) {
    return [
      emptyTestCase(1),
    ];
  }

  return cases
    .slice()
    .sort(
      (a, b) =>
        Number(a?.orderIndex ?? 0) -
        Number(b?.orderIndex ?? 0)
    )
    .map(
      (testCase, index) =>
        normalizeTestCase(
          testCase,
          index
        )
    );
}

// =========================================================
// BUILD FORM FROM BACKEND PROBLEM
// =========================================================

function buildFormFromProblem(
  problem,
  testCases = []
) {
  const backendCases =
    testCases.length > 0
      ? testCases
      : normalizeTestCases(problem);

  return {
    title:
      problem?.title ??
      "",

    description:
      problem?.description ??
      "",

    difficulty:
      String(
        problem?.difficulty ??
          "EASY"
      ).toUpperCase(),

    topic:
      problem?.topic ??
      "",

    tags:
      normalizeTags(problem),

    tagInput: "",

    approach:
      problem?.approach ??
      "",

    inputFormat:
      problem?.inputFormat ??
      "",

    outputFormat:
      problem?.outputFormat ??
      "",

    constraints:
      problem?.constraints ??
      "",

    sampleInput:
      problem?.sampleInput ??
      "",

    sampleOutput:
      problem?.sampleOutput ??
      "",

    starterCode:
      normalizeStarterCode(problem),

    hints:
      problem?.hints ??
      "",

    editorial:
      problem?.editorial ??
      "",

    editorialUnlockAttempts:
      problem?.editorialUnlockAttempts ??
      3,

    testCases:
      backendCases
        .slice()
        .sort(
          (a, b) =>
            Number(a?.orderIndex ?? 0) -
            Number(b?.orderIndex ?? 0)
        )
        .map(
          (testCase, index) =>
            normalizeTestCase(
              testCase,
              index
            )
        ),
  };
}

// =========================================================
// COMPONENT
// =========================================================

export default function ProblemForm() {
  const navigate = useNavigate();

  const { id } = useParams();

  const isEditMode = Boolean(id);

  // =========================================================
  // STATE
  // =========================================================

  const [
    form,
    setForm,
  ] = useState(initialForm);

  const [
    activeLanguage,
    setActiveLanguage,
  ] = useState("JAVA");

  const [
    loading,
    setLoading,
  ] = useState(isEditMode);

  const [
    saving,
    setSaving,
  ] = useState(false);

  const [
    error,
    setError,
  ] = useState("");

  const [
    success,
    setSuccess,
  ] = useState("");

  // =========================================================
  // LOAD EXISTING PROBLEM
  // =========================================================

  useEffect(() => {
    if (!isEditMode) {
      setForm(initialForm);
      setLoading(false);
      return;
    }

    let active = true;

    const loadProblem = async () => {
      try {
        setLoading(true);
        setError("");

        // ---------------------------------------------------
        // LOAD PROBLEM
        // ---------------------------------------------------

        const problemResponse =
          await getProblemById(id);

        if (!active) {
          return;
        }

        const problem =
          problemResponse?.data;

        // ---------------------------------------------------
        // LOAD ALL TEST CASES
        //
        // IMPORTANT:
        // Admin must use /all so hidden test cases
        // are also loaded.
        // ---------------------------------------------------

        let testCases = [];

        try {
          const testCaseResponse =
            await getAllTestCasesByProblem(
              id
            );

          if (
            Array.isArray(
              testCaseResponse?.data
            )
          ) {
            testCases =
              testCaseResponse.data;
          }
        } catch (testCaseError) {
          console.error(
            "Unable to load test cases:",
            testCaseError
          );

          handleApiError(
            testCaseError,
            "Unable to load the problem test cases."
          );

          return;
        }

        if (!active) {
          return;
        }

        // ---------------------------------------------------
        // BUILD FORM
        // ---------------------------------------------------

        setForm(
          buildFormFromProblem(
            problem,
            testCases
          )
        );
      } catch (err) {
        console.error(
          "Unable to load problem:",
          err
        );

        if (!active) {
          return;
        }

        handleApiError(
          err,
          "Unable to load the problem."
        );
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
  }, [id, isEditMode]);

  // =========================================================
  // API ERROR HANDLER
  // =========================================================

  const handleApiError = (
    err,
    fallbackMessage
  ) => {
    if (
      err?.response?.status === 401
    ) {
      setError(
        "Your session has expired. Please sign in again."
      );
      return;
    }

    if (
      err?.response?.status === 403
    ) {
      setError(
        "You do not have permission to perform this action."
      );
      return;
    }

    if (
      err?.response?.status === 404
    ) {
      setError(
        "The requested problem or test case was not found."
      );
      return;
    }

    if (
      err?.response?.status === 400
    ) {
      setError(
        err?.response?.data?.message ||
          err?.response?.data?.error ||
          "The submitted data is invalid."
      );
      return;
    }

    if (
      err?.response?.data?.message
    ) {
      setError(
        err.response.data.message
      );
      return;
    }

    if (err?.message) {
      setError(err.message);
      return;
    }

    setError(fallbackMessage);
  };

  // =========================================================
  // UPDATE NORMAL FIELD
  // =========================================================

  const updateField = (
    field,
    value
  ) => {
    setForm((current) => ({
      ...current,
      [field]: value,
    }));
  };

  // =========================================================
  // UPDATE STARTER CODE
  // =========================================================

  const updateStarterCode = (
    language,
    value
  ) => {
    setForm((current) => ({
      ...current,

      starterCode: {
        ...current.starterCode,
        [language]: value,
      },
    }));
  };

  // =========================================================
  // UPDATE TEST CASE
  // =========================================================

  const updateTestCase = (
    index,
    field,
    value
  ) => {
    setForm((current) => ({
      ...current,

      testCases:
        current.testCases.map(
          (
            testCase,
            testCaseIndex
          ) =>
            testCaseIndex === index
              ? {
                  ...testCase,
                  [field]: value,
                }
              : testCase
        ),
    }));
  };

  // =========================================================
  // ADD TEST CASE
  // =========================================================

  const addTestCase = () => {
    setForm((current) => {
      const maxOrderIndex =
        current.testCases.reduce(
          (max, testCase) =>
            Math.max(
              max,
              Number(
                testCase?.orderIndex ?? 0
              )
            ),
          0
        );

      return {
        ...current,

        testCases: [
          ...current.testCases,

          emptyTestCase(
            maxOrderIndex + 1
          ),
        ],
      };
    });
  };

  // =========================================================
  // REMOVE TEST CASE
  // =========================================================

  const removeTestCase = (
    index
  ) => {
    setForm((current) => {
      if (
        current.testCases.length === 1
      ) {
        return current;
      }

      const remaining =
        current.testCases.filter(
          (
            _,
            testCaseIndex
          ) =>
            testCaseIndex !== index
        );

      return {
        ...current,

        testCases:
          remaining.map(
            (
              testCase,
              testCaseIndex
            ) => ({
              ...testCase,
              orderIndex:
                testCaseIndex + 1,
            })
          ),
      };
    });
  };

  // =========================================================
  // ADD TAG
  // =========================================================

  const addTag = () => {
    const tag =
      form.tagInput.trim();

    if (!tag) {
      return;
    }

    const exists =
      form.tags.some(
        (item) =>
          item.toLowerCase() ===
          tag.toLowerCase()
      );

    if (exists) {
      setForm((current) => ({
        ...current,
        tagInput: "",
      }));

      return;
    }

    setForm((current) => ({
      ...current,

      tags: [
        ...current.tags,
        tag,
      ],

      tagInput: "",
    }));
  };

  // =========================================================
  // REMOVE TAG
  // =========================================================

  const removeTag = (tag) => {
    setForm((current) => ({
      ...current,

      tags:
        current.tags.filter(
          (item) =>
            item !== tag
        ),
    }));
  };

  // =========================================================
  // TAG KEYBOARD
  // =========================================================

  const handleTagKeyDown = (
    event
  ) => {
    if (
      event.key === "Enter" ||
      event.key === ","
    ) {
      event.preventDefault();
      addTag();
    }
  };

  // =========================================================
  // VALIDATION
  // =========================================================

  const validate = () => {
    if (!form.title.trim()) {
      return "Problem title is required.";
    }

    if (!form.description.trim()) {
      return "Problem description is required.";
    }

    if (!form.difficulty) {
      return "Difficulty is required.";
    }

    if (!form.topic.trim()) {
      return "Topic is required.";
    }

    if (!form.tags.length) {
      return "At least one tag is required.";
    }

    if (!form.approach.trim()) {
      return "Approach is required.";
    }

    if (!form.inputFormat.trim()) {
      return "Input format is required.";
    }

    if (!form.outputFormat.trim()) {
      return "Output format is required.";
    }

    if (!form.constraints.trim()) {
      return "Constraints are required.";
    }

    if (!form.sampleInput.trim()) {
      return "Sample input is required.";
    }

    if (!form.sampleOutput.trim()) {
      return "Sample output is required.";
    }

    if (
      !form.editorialUnlockAttempts ||
      Number(
        form.editorialUnlockAttempts
      ) < 1
    ) {
      return "Editorial unlock attempts must be at least 1.";
    }

    if (!form.testCases.length) {
      return "At least one test case is required.";
    }

    // -------------------------------------------------------
    // DUPLICATE ORDER INDEX
    // -------------------------------------------------------

    const orderIndexes =
      new Set();

    // -------------------------------------------------------
    // DUPLICATE INPUT + OUTPUT
    // -------------------------------------------------------

    const duplicateKeys =
      new Set();

    // -------------------------------------------------------
    // TEST CASE VALIDATION
    // -------------------------------------------------------

    for (
      let index = 0;
      index < form.testCases.length;
      index += 1
    ) {
      const testCase =
        form.testCases[index];

      const number =
        index + 1;

      if (
        !testCase.input.trim()
      ) {
        return `Input is required for test case ${number}.`;
      }

      if (
        !testCase.expectedOutput.trim()
      ) {
        return `Expected output is required for test case ${number}.`;
      }

      if (
        !testCase.timeLimit ||
        Number(testCase.timeLimit) < 1
      ) {
        return `Time limit must be at least 1 ms for test case ${number}.`;
      }

      if (
        !testCase.memoryLimit ||
        Number(testCase.memoryLimit) < 1
      ) {
        return `Memory limit must be at least 1 MB for test case ${number}.`;
      }

      const orderIndex =
        index + 1;

      if (
        orderIndexes.has(
          orderIndex
        )
      ) {
        return `Duplicate order index found for test case ${number}.`;
      }

      orderIndexes.add(
        orderIndex
      );

      const duplicateKey =
        `${testCase.input.trim()}|||${testCase.expectedOutput.trim()}`;

      if (
        duplicateKeys.has(
          duplicateKey
        )
      ) {
        return (
          `Duplicate test case found at test case ${number}. ` +
          "Each test case must have a unique input and expected output."
        );
      }

      duplicateKeys.add(
        duplicateKey
      );
    }

    return "";
  };

  // =========================================================
  // BUILD TEST CASE PAYLOAD
  // =========================================================

  const buildTestCasePayload = (
    testCase,
    index
  ) => ({
    input:
      testCase.input.trim(),

    expectedOutput:
      testCase.expectedOutput.trim(),

    hidden:
      Boolean(testCase.hidden),

    timeLimit:
      Number(testCase.timeLimit),

    memoryLimit:
      Number(testCase.memoryLimit),

    explanation:
      testCase.explanation?.trim() ||
      "",

    orderIndex:
      index + 1,
  });

  // =========================================================
  // BUILD PROBLEM PAYLOAD
  // =========================================================

  const buildProblemPayload = () => ({
    title:
      form.title.trim(),

    description:
      form.description,

    difficulty:
      form.difficulty,

    topic:
      form.topic.trim(),

    tags:
      form.tags.join(", "),

    approach:
      form.approach,

    inputFormat:
      form.inputFormat,

    outputFormat:
      form.outputFormat,

    constraints:
      form.constraints,

    sampleInput:
      form.sampleInput,

    sampleOutput:
      form.sampleOutput,

    javaStarterCode:
      form.starterCode.JAVA,

    pythonStarterCode:
      form.starterCode.PYTHON,

    cppStarterCode:
      form.starterCode.CPP,

    javascriptStarterCode:
      form.starterCode.JAVASCRIPT,

    hints:
      form.hints,

    editorial:
      form.editorial,

    editorialUnlockAttempts:
      Number(
        form.editorialUnlockAttempts
      ),

    testCases:
      form.testCases.map(
        (
          testCase,
          index
        ) =>
          buildTestCasePayload(
            testCase,
            index
          )
      ),
  });

  // =========================================================
  // SAVE TEST CASES
  // =========================================================

  const saveTestCases = async (
    problemId,
    testCases
  ) => {
    // -------------------------------------------------------
    // GET ALL CURRENT DATABASE TEST CASES
    //
    // IMPORTANT:
    // We MUST use the ADMIN /all endpoint here.
    //
    // Otherwise hidden cases would look deleted.
    // -------------------------------------------------------

    const response =
      await getAllTestCasesByProblem(
        problemId
      );

    const originalCases =
      Array.isArray(
        response?.data
      )
        ? response.data
        : [];

    // -------------------------------------------------------
    // CURRENT IDS
    // -------------------------------------------------------

    const submittedIds =
      testCases
        .map(
          (testCase) =>
            testCase.id
        )
        .filter(
          (value) =>
            value !== null &&
            value !== undefined
        );

    // -------------------------------------------------------
    // DELETE REMOVED CASES
    //
    // Since originalCases contains BOTH visible and hidden
    // test cases, hidden cases will no longer be accidentally
    // deleted.
    // -------------------------------------------------------

    for (
      const originalCase of
        originalCases
    ) {
      if (
        originalCase?.id &&
        !submittedIds.includes(
          originalCase.id
        )
      ) {
        await deleteTestCase(
          originalCase.id
        );
      }
    }

    // -------------------------------------------------------
    // UPDATE / CREATE
    // -------------------------------------------------------

    for (
      let index = 0;
      index < testCases.length;
      index += 1
    ) {
      const testCase =
        testCases[index];

      const payload =
        buildTestCasePayload(
          testCase,
          index
        );

      if (
        testCase.id
      ) {
        await updateTestCase(
          testCase.id,
          payload
        );
      } else {
        await createTestCase(
          problemId,
          payload
        );
      }
    }

    // -------------------------------------------------------
    // RELOAD ALL TEST CASES
    // -------------------------------------------------------

    const finalResponse =
      await getAllTestCasesByProblem(
        problemId
      );

    if (
      Array.isArray(
        finalResponse?.data
      )
    ) {
      return finalResponse.data;
    }

    return [];
  };

  // =========================================================
  // CREATE TEST CASES AFTER CREATE
  // =========================================================

  const createInitialTestCases =
    async (
      problemId,
      testCases
    ) => {
      for (
        let index = 0;
        index < testCases.length;
        index += 1
      ) {
        const testCase =
          testCases[index];

        const payload =
          buildTestCasePayload(
            testCase,
            index
          );

        await createTestCase(
          problemId,
          payload
        );
      }
    };

  // =========================================================
  // SUBMIT
  // =========================================================

  const handleSubmit =
    async (event) => {
      event.preventDefault();

      if (saving) {
        return;
      }

      setError("");
      setSuccess("");

      // -----------------------------------------------------
      // VALIDATE
      // -----------------------------------------------------

      const validationError =
        validate();

      if (validationError) {
        setError(
          validationError
        );

        window.scrollTo({
          top: 0,
          behavior: "smooth",
        });

        return;
      }

      try {
        setSaving(true);

        // ---------------------------------------------------
        // PAYLOAD
        // ---------------------------------------------------

        const problemPayload =
          buildProblemPayload();

        // ===================================================
        // CREATE
        // ===================================================

        if (!isEditMode) {
          const response =
            await createProblem(
              problemPayload
            );

          const problemId =
            response?.data?.id;

          if (!problemId) {
            throw new Error(
              "Problem was created but no problem ID was returned."
            );
          }

          // -------------------------------------------------
          // CHECK WHETHER BACKEND ALREADY CREATED TEST CASES
          //
          // IMPORTANT:
          // Use /all here because an admin must see all cases.
          // -------------------------------------------------

          let existingTestCases =
            [];

          try {
            const testCaseResponse =
              await getAllTestCasesByProblem(
                problemId
              );

            if (
              Array.isArray(
                testCaseResponse?.data
              )
            ) {
              existingTestCases =
                testCaseResponse.data;
            }
          } catch (testCaseError) {
            console.warn(
              "Unable to check created test cases:",
              testCaseError
            );
          }

          // -------------------------------------------------
          // CREATE SEPARATELY ONLY IF NONE EXIST
          // -------------------------------------------------

          if (
            existingTestCases.length === 0
          ) {
            await createInitialTestCases(
              problemId,
              form.testCases
            );
          }

          setSuccess(
            "Problem and test cases created successfully."
          );

          // -------------------------------------------------
          // GO TO EDIT PAGE
          // -------------------------------------------------

          navigate(
            `/admin/problems/${problemId}/edit`,
            {
              replace: true,
              state: {
                created: true,
              },
            }
          );

          return;
        }

        // ===================================================
        // UPDATE PROBLEM
        // ===================================================

        await updateProblem(
          id,
          problemPayload
        );

        // ===================================================
        // UPDATE TEST CASES
        // ===================================================

        await saveTestCases(
          id,
          form.testCases
        );

        // ===================================================
        // SUCCESS
        // ===================================================

        setSuccess(
          "Problem and test cases updated successfully."
        );

        window.scrollTo({
          top: 0,
          behavior: "smooth",
        });
      } catch (err) {
        console.error(
          "Unable to save problem:",
          err
        );

        handleApiError(
          err,
          "Unable to save the problem. Please try again."
        );

        window.scrollTo({
          top: 0,
          behavior: "smooth",
        });
      } finally {
        setSaving(false);
      }
    };

  // =========================================================
  // LOADING
  // =========================================================

  if (loading) {
    return (
      <>
        <Navbar />

        <main className="main-content">
          <div className="content-container">
            <div className="loading-box large">
              Loading problem...
            </div>
          </div>
        </main>
      </>
    );
  }

  // =========================================================
  // RENDER
  // =========================================================

  return (
    <>
      <Navbar />

      <main className="main-content">
        <div className="content-container">

          {/* =================================================
              HEADER
              ================================================= */}

          <div className="page-heading">

            <div>

              <button
                type="button"
                className="back-button"
                onClick={() =>
                  navigate(
                    "/admin/problems"
                  )
                }
              >
                ← Back to Problems
              </button>

              <span className="eyebrow">
                ADMINISTRATION
              </span>

              <h1>
                {isEditMode
                  ? "Edit problem"
                  : "Create problem"}
              </h1>

              <p>
                Configure the problem,
                starter code, evaluation
                test cases, hints and
                editorial.
              </p>

            </div>

          </div>

          {/* =================================================
              ALERTS
              ================================================= */}

          {error && (
            <div className="alert error">

              <strong>
                Unable to save
              </strong>

              <span>
                {error}
              </span>

            </div>
          )}

          {success && (
            <div className="alert success">

              <strong>
                Success
              </strong>

              <span>
                {success}
              </span>

            </div>
          )}

          {/* =================================================
              FORM
              ================================================= */}

          <form
            onSubmit={handleSubmit}
            className="admin-problem-form"
          >

            {/* =================================================
                01 BASIC INFORMATION
                ================================================= */}

            <section className="admin-form-card">

              <div className="form-card-heading">

                <div>

                  <span className="eyebrow">
                    01
                  </span>

                  <h2>
                    Basic information
                  </h2>

                  <p>
                    Define the core
                    problem information.
                  </p>

                </div>

              </div>

              {/* TITLE */}

              <div className="form-group">

                <label>
                  Problem title
                  <span>*</span>
                </label>

                <input
                  type="text"
                  value={form.title}
                  onChange={(event) =>
                    updateField(
                      "title",
                      event.target.value
                    )
                  }
                  placeholder="e.g. Two Sum"
                  maxLength={200}
                />

              </div>

              {/* DIFFICULTY / TOPIC */}

              <div className="form-row">

                <div className="form-group">

                  <label>
                    Difficulty
                    <span>*</span>
                  </label>

                  <select
                    value={
                      form.difficulty
                    }
                    onChange={(event) =>
                      updateField(
                        "difficulty",
                        event.target.value
                      )
                    }
                  >

                    {DIFFICULTIES.map(
                      (difficulty) => (
                        <option
                          key={difficulty}
                          value={
                            difficulty
                          }
                        >
                          {difficulty}
                        </option>
                      )
                    )}

                  </select>

                </div>

                <div className="form-group">

                  <label>
                    Topic
                    <span>*</span>
                  </label>

                  <input
                    type="text"
                    value={form.topic}
                    onChange={(event) =>
                      updateField(
                        "topic",
                        event.target.value
                      )
                    }
                    placeholder="e.g. Arrays"
                  />

                </div>

              </div>

              {/* TAGS */}

              <div className="form-group">

                <label>
                  Tags
                  <span>*</span>
                </label>

                <div className="tag-input">

                  {form.tags.map(
                    (tag) => (
                      <span
                        className="tag-chip"
                        key={tag}
                      >

                        {tag}

                        <button
                          type="button"
                          onClick={() =>
                            removeTag(tag)
                          }
                        >
                          ×
                        </button>

                      </span>
                    )
                  )}

                  <input
                    type="text"
                    value={
                      form.tagInput
                    }
                    onChange={(event) =>
                      updateField(
                        "tagInput",
                        event.target.value
                      )
                    }
                    onKeyDown={
                      handleTagKeyDown
                    }
                    onBlur={addTag}
                    placeholder="e.g. arrays"
                  />

                </div>

                <small>
                  Press Enter or comma
                  to add a tag.
                </small>

              </div>

              {/* DESCRIPTION */}

              <div className="form-group">

                <label>
                  Description
                  <span>*</span>
                </label>

                <textarea
                  className="markdown-textarea"
                  value={
                    form.description
                  }
                  onChange={(event) =>
                    updateField(
                      "description",
                      event.target.value
                    )
                  }
                  placeholder="Write the problem description in Markdown..."
                  rows={12}
                />

                <small>
                  Markdown is supported.
                </small>

              </div>

            </section>

            {/* =================================================
                02 PROBLEM SPECIFICATION
                ================================================= */}

            <section className="admin-form-card">

              <div className="form-card-heading">

                <div>

                  <span className="eyebrow">
                    02
                  </span>

                  <h2>
                    Problem specification
                  </h2>

                  <p>
                    Define the approach,
                    input, output and
                    constraints.
                  </p>

                </div>

              </div>

              {/* APPROACH */}

              <div className="form-group">

                <label>
                  Approach
                  <span>*</span>
                </label>

                <textarea
                  value={
                    form.approach
                  }
                  onChange={(event) =>
                    updateField(
                      "approach",
                      event.target.value
                    )
                  }
                  placeholder="Explain the recommended approach..."
                  rows={6}
                />

              </div>

              {/* INPUT / OUTPUT */}

              <div className="form-row two">

                <div className="form-group">

                  <label>
                    Input format
                    <span>*</span>
                  </label>

                  <textarea
                    value={
                      form.inputFormat
                    }
                    onChange={(event) =>
                      updateField(
                        "inputFormat",
                        event.target.value
                      )
                    }
                    placeholder="Describe the input format..."
                    rows={6}
                  />

                </div>

                <div className="form-group">

                  <label>
                    Output format
                    <span>*</span>
                  </label>

                  <textarea
                    value={
                      form.outputFormat
                    }
                    onChange={(event) =>
                      updateField(
                        "outputFormat",
                        event.target.value
                      )
                    }
                    placeholder="Describe the output format..."
                    rows={6}
                  />

                </div>

              </div>

              {/* CONSTRAINTS */}

              <div className="form-group">

                <label>
                  Constraints
                  <span>*</span>
                </label>

                <textarea
                  value={
                    form.constraints
                  }
                  onChange={(event) =>
                    updateField(
                      "constraints",
                      event.target.value
                    )
                  }
                  placeholder="e.g. 1 <= n <= 100000"
                  rows={5}
                />

              </div>

              {/* SAMPLE */}

              <div className="form-row two">

                <div className="form-group">

                  <label>
                    Sample input
                    <span>*</span>
                  </label>

                  <textarea
                    value={
                      form.sampleInput
                    }
                    onChange={(event) =>
                      updateField(
                        "sampleInput",
                        event.target.value
                      )
                    }
                    placeholder="Example input..."
                    rows={6}
                    spellCheck="false"
                  />

                </div>

                <div className="form-group">

                  <label>
                    Sample output
                    <span>*</span>
                  </label>

                  <textarea
                    value={
                      form.sampleOutput
                    }
                    onChange={(event) =>
                      updateField(
                        "sampleOutput",
                        event.target.value
                      )
                    }
                    placeholder="Example output..."
                    rows={6}
                    spellCheck="false"
                  />

                </div>

              </div>

            </section>

            {/* =================================================
                03 STARTER CODE
                ================================================= */}

            <section className="admin-form-card">

              <div className="form-card-heading">

                <div>

                  <span className="eyebrow">
                    03
                  </span>

                  <h2>
                    Starter code
                  </h2>

                  <p>
                    Provide starter code
                    for each language.
                  </p>

                </div>

              </div>

              {/* LANGUAGE TABS */}

              <div className="language-tabs">

                {LANGUAGES.map(
                  (language) => (
                    <button
                      key={language}
                      type="button"
                      className={
                        activeLanguage ===
                        language
                          ? "active"
                          : ""
                      }
                      onClick={() =>
                        setActiveLanguage(
                          language
                        )
                      }
                    >

                      {language ===
                      "CPP"
                        ? "C++"
                        : language ===
                          "JAVASCRIPT"
                        ? "JavaScript"
                        : language
                            .charAt(0)
                            .toUpperCase() +
                          language
                            .slice(1)
                            .toLowerCase()}

                    </button>
                  )
                )}

              </div>

              {/* CODE */}

              <div className="code-editor-wrapper">

                <textarea
                  className="starter-code-editor"
                  spellCheck="false"
                  value={
                    form.starterCode[
                      activeLanguage
                    ]
                  }
                  onChange={(event) =>
                    updateStarterCode(
                      activeLanguage,
                      event.target.value
                    )
                  }
                  placeholder={`Enter ${activeLanguage} starter code...`}
                />

              </div>

            </section>

            {/* =================================================
                04 TEST CASES
                ================================================= */}

            <section className="admin-form-card">

              <div className="form-card-heading form-heading-with-action">

                <div>

                  <span className="eyebrow">
                    04
                  </span>

                  <h2>
                    Test cases
                  </h2>

                  <p>
                    Configure visible and
                    hidden evaluation cases.
                  </p>

                </div>

                <button
                  type="button"
                  className="secondary-button"
                  onClick={
                    addTestCase
                  }
                  disabled={saving}
                >
                  + Add Test Case
                </button>

              </div>

              <div className="test-case-list">

                {form.testCases.map(
                  (
                    testCase,
                    index
                  ) => (

                    <div
                      className="admin-test-case"
                      key={
                        testCase.id ??
                        `new-${index}`
                      }
                    >

                      {/* TEST CASE HEADER */}

                      <div className="test-case-heading">

                        <div>

                          <strong>
                            Test Case{" "}
                            {index + 1}
                          </strong>

                          <span>
                            {testCase.hidden
                              ? "Hidden"
                              : "Visible"}
                          </span>

                        </div>

                        {form.testCases
                          .length > 1 && (
                          <button
                            type="button"
                            className="danger-button"
                            disabled={
                              saving
                            }
                            onClick={() =>
                              removeTestCase(
                                index
                              )
                            }
                          >
                            Remove
                          </button>
                        )}

                      </div>

                      {/* INPUT / OUTPUT */}

                      <div className="form-row two">

                        <div className="form-group">

                          <label>
                            Input
                            <span>*</span>
                          </label>

                          <textarea
                            rows={7}
                            value={
                              testCase.input
                            }
                            onChange={(
                              event
                            ) =>
                              updateTestCase(
                                index,
                                "input",
                                event.target
                                  .value
                              )
                            }
                            placeholder="Test input..."
                            spellCheck="false"
                          />

                        </div>

                        <div className="form-group">

                          <label>
                            Expected output
                            <span>*</span>
                          </label>

                          <textarea
                            rows={7}
                            value={
                              testCase.expectedOutput
                            }
                            onChange={(
                              event
                            ) =>
                              updateTestCase(
                                index,
                                "expectedOutput",
                                event.target
                                  .value
                              )
                            }
                            placeholder="Expected program output..."
                            spellCheck="false"
                          />

                        </div>

                      </div>

                      {/* LIMITS */}

                      <div className="form-row">

                        <div className="form-group">

                          <label>
                            Time limit
                            <span>*</span>
                          </label>

                          <div className="input-with-unit">

                            <input
                              type="number"
                              min="1"
                              value={
                                testCase.timeLimit
                              }
                              onChange={(
                                event
                              ) =>
                                updateTestCase(
                                  index,
                                  "timeLimit",
                                  event.target
                                    .value
                                )
                              }
                            />

                            <span>
                              ms
                            </span>

                          </div>

                        </div>

                        <div className="form-group">

                          <label>
                            Memory limit
                            <span>*</span>
                          </label>

                          <div className="input-with-unit">

                            <input
                              type="number"
                              min="1"
                              value={
                                testCase.memoryLimit
                              }
                              onChange={(
                                event
                              ) =>
                                updateTestCase(
                                  index,
                                  "memoryLimit",
                                  event.target
                                    .value
                                )
                              }
                            />

                            <span>
                              MB
                            </span>

                          </div>

                        </div>

                      </div>

                      {/* HIDDEN */}

                      <div className="test-case-options">

                        <label className="checkbox-label">

                          <input
                            type="checkbox"
                            checked={Boolean(
                              testCase.hidden
                            )}
                            onChange={(
                              event
                            ) =>
                              updateTestCase(
                                index,
                                "hidden",
                                event.target
                                  .checked
                              )
                            }
                          />

                          <span>
                            Hidden test case
                          </span>

                        </label>

                      </div>

                      {/* EXPLANATION */}

                      <div className="form-group">

                        <label>
                          Explanation
                        </label>

                        <textarea
                          rows={4}
                          value={
                            testCase.explanation
                          }
                          onChange={(
                            event
                          ) =>
                            updateTestCase(
                              index,
                              "explanation",
                              event.target
                                .value
                            )
                          }
                          placeholder="Optional explanation for this test case..."
                        />

                      </div>

                    </div>

                  )
                )}

              </div>

            </section>

            {/* =================================================
                05 HINTS / EDITORIAL
                ================================================= */}

            <section className="admin-form-card">

              <div className="form-card-heading">

                <div>

                  <span className="eyebrow">
                    05
                  </span>

                  <h2>
                    Hints & Editorial
                  </h2>

                  <p>
                    Configure learning support
                    and editorial unlocking.
                  </p>

                </div>

              </div>

              {/* HINTS */}

              <div className="form-group">

                <label>
                  Hints
                </label>

                <textarea
                  value={form.hints}
                  onChange={(event) =>
                    updateField(
                      "hints",
                      event.target.value
                    )
                  }
                  placeholder="Add hints for users..."
                  rows={6}
                />

              </div>

              {/* EDITORIAL */}

              <div className="form-group">

                <label>
                  Editorial
                </label>

                <textarea
                  value={form.editorial}
                  onChange={(event) =>
                    updateField(
                      "editorial",
                      event.target.value
                    )
                  }
                  placeholder="Write the complete editorial..."
                  rows={10}
                />

              </div>

              {/* UNLOCK ATTEMPTS */}

              <div className="form-group">

                <label>
                  Editorial unlock attempts
                  <span>*</span>
                </label>

                <input
                  type="number"
                  min="1"
                  value={
                    form.editorialUnlockAttempts
                  }
                  onChange={(event) =>
                    updateField(
                      "editorialUnlockAttempts",
                      event.target.value
                    )
                  }
                />

                <small>
                  Editorial will be unlocked
                  after this number of failed
                  attempts.
                </small>

              </div>

            </section>

            {/* =================================================
                ACTIONS
                ================================================= */}

            <div className="form-actions">

              <button
                type="button"
                className="secondary-button"
                disabled={saving}
                onClick={() =>
                  navigate(
                    "/admin/problems"
                  )
                }
              >
                Cancel
              </button>

              <button
                type="submit"
                className="primary-button"
                disabled={saving}
              >
                {saving
                  ? "Saving..."
                  : isEditMode
                  ? "Save Changes"
                  : "Create Problem"}
              </button>

            </div>

          </form>

        </div>
      </main>
    </>
  );
}
