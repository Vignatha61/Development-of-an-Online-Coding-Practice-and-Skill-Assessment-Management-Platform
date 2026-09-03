import { useEffect, useMemo, useRef, useState } from "react";
import {
  Link,
  useNavigate,
  useParams,
} from "react-router-dom";

import Editor from "@monaco-editor/react";

import Navbar from "../components/Navbar";
import SubmissionResultPanel from "../components/SubmissionResultPanel";

import { getProblemById } from "../services/problemService";

import {
  createSubmission,
  getProblemSubmissions,
  runSampleTests,
} from "../services/submissionService";

import { getCurrentUser } from "../services/userService";

import {
  estimateComplexity,
  formatCode,
  difficultyClass,
  statusMeta,
  getApproaches,
  getTopics,
} from "../utils/uiUtils";

import { recordReward } from "../utils/progressUtils";

import "./SubmitSolution.css";

/* =========================================================
   DEFAULT FALLBACK STARTER CODE
========================================================= */

const starterCode = {
  Java: `import java.util.Scanner;

public class Solution {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);

        // Write your solution here

        sc.close();
    }
}`,

  Python: `def main():
    # Write your solution here
    pass


if __name__ == "__main__":
    main()`,

  "C++": `#include <bits/stdc++.h>
using namespace std;

int main() {
    // Write your solution here

    return 0;
}`,

  JavaScript: `function main() {
    // Write your solution here
}

main();`,
};

/* =========================================================
   MONACO LANGUAGE MAPPING
========================================================= */

const monacoLanguageMap = {
  Java: "java",
  Python: "python",
  "C++": "cpp",
  JavaScript: "javascript",
};

/* =========================================================
   BACKEND LANGUAGE MAPPING
========================================================= */

const backendLanguageMap = {
  Java: "java",
  Python: "python",
  "C++": "cpp",
  JavaScript: "javascript",
};

/* =========================================================
   TERMINAL SUBMISSION STATUSES
========================================================= */

const TERMINAL_STATUSES = [
  "ACCEPTED",
  "WRONG_ANSWER",
  "TIME_LIMIT_EXCEEDED",
  "MEMORY_LIMIT_EXCEEDED",
  "RUNTIME_ERROR",
  "COMPILATION_ERROR",
];

/* =========================================================
   RESULT PANEL RESIZE LIMITS
========================================================= */

const DEFAULT_RESULT_PANEL_HEIGHT = 260;
const MIN_RESULT_PANEL_HEIGHT = 120;
const MAX_RESULT_PANEL_HEIGHT = 650;

/* =========================================================
   NAVIGATION AFTER ACCEPTED SUBMISSION
========================================================= */

const ACCEPTED_REDIRECT_DELAY = 1800;

/* =========================================================
   GET PROBLEM STARTER CODE
========================================================= */

function getProblemStarterCode(problem, language) {
  if (!problem) {
    return "";
  }

  const directMap = {
    Java: [
      "javaStarterCode",
      "javaStarter",
      "starterCodeJava",
      "javaCode",
    ],

    Python: [
      "pythonStarterCode",
      "pythonStarter",
      "starterCodePython",
      "pythonCode",
    ],

    "C++": [
      "cppStarterCode",
      "cPlusPlusStarterCode",
      "cppStarter",
      "starterCodeCpp",
      "c++StarterCode",
      "cPlusPlusCode",
    ],

    JavaScript: [
      "javascriptStarterCode",
      "javascriptStarter",
      "jsStarterCode",
      "jsStarter",
      "starterCodeJavaScript",
      "starterCodeJavascript",
      "starterCodeJS",
      "javascriptCode",
      "jsCode",
    ],
  };

  const possibleFields = directMap[language] || [];

  for (const field of possibleFields) {
    const value = problem[field];

    if (
      typeof value === "string" &&
      value.trim().length > 0
    ) {
      return value;
    }
  }

  const starterObjects = [
    problem.starterCode,
    problem.starterCodes,
    problem.languageStarterCode,
    problem.languageStarterCodes,
    problem.starters,
  ];

  const objectKeys = {
    Java: [
      "Java",
      "JAVA",
      "java",
    ],

    Python: [
      "Python",
      "PYTHON",
      "python",
    ],

    "C++": [
      "C++",
      "CPP",
      "cpp",
      "c++",
      "C_PLUS_PLUS",
      "cPlusPlus",
    ],

    JavaScript: [
      "JavaScript",
      "JAVASCRIPT",
      "javascript",
      "Javascript",
      "JS",
      "js",
    ],
  };

  for (const starterObject of starterObjects) {
    if (
      starterObject &&
      typeof starterObject === "object" &&
      !Array.isArray(starterObject)
    ) {
      const keys = objectKeys[language] || [];

      for (const key of keys) {
        const value = starterObject[key];

        if (
          typeof value === "string" &&
          value.trim().length > 0
        ) {
          return value;
        }
      }
    }
  }

  return "";
}

/* =========================================================
   GET EFFECTIVE STARTER CODE
========================================================= */

function getEffectiveStarterCode(problem, language) {
  const problemStarter = getProblemStarterCode(
    problem,
    language
  );

  if (
    typeof problemStarter === "string" &&
    problemStarter.trim().length > 0
  ) {
    return problemStarter;
  }

  return starterCode[language] || "";
}

/* =========================================================
   NORMALIZE RUN TEST CASES
========================================================= */

function getRunTestCases(data) {
  if (!data) {
    return [];
  }

  if (Array.isArray(data.testCases)) {
    return data.testCases;
  }

  if (
    data.data &&
    Array.isArray(data.data.testCases)
  ) {
    return data.data.testCases;
  }

  if (
    data.result &&
    Array.isArray(data.result.testCases)
  ) {
    return data.result.testCases;
  }

  return [];
}

/* =========================================================
   NORMALIZE RUN RESULT
========================================================= */

function normalizeRunResult(data) {
  if (!data) {
    return null;
  }

  if (
    data.data &&
    typeof data.data === "object"
  ) {
    return data.data;
  }

  if (
    data.result &&
    typeof data.result === "object"
  ) {
    return data.result;
  }

  return data;
}

/* =========================================================
   SAMPLE TEST STATUS
========================================================= */

function getSampleTestStatus(testCase) {
  const status = String(
    testCase?.status ||
      testCase?.result ||
      ""
  ).toUpperCase();

  if (
    status === "ACCEPTED" ||
    status === "PASSED" ||
    status === "PASS"
  ) {
    return "PASSED";
  }

  if (
    status === "WRONG_ANSWER" ||
    status === "FAILED" ||
    status === "FAIL"
  ) {
    return "FAILED";
  }

  if (
    status === "TIME_LIMIT_EXCEEDED" ||
    status === "TIMEOUT"
  ) {
    return "TIME_LIMIT_EXCEEDED";
  }

  if (
    status === "MEMORY_LIMIT_EXCEEDED"
  ) {
    return "MEMORY_LIMIT_EXCEEDED";
  }

  if (
    status === "RUNTIME_ERROR"
  ) {
    return "RUNTIME_ERROR";
  }

  if (
    status === "COMPILATION_ERROR"
  ) {
    return "COMPILATION_ERROR";
  }

  if (
    testCase?.passed === true ||
    testCase?.success === true
  ) {
    return "PASSED";
  }

  if (
    testCase?.passed === false ||
    testCase?.success === false
  ) {
    return "FAILED";
  }

  return status || "UNKNOWN";
}

/* =========================================================
   MAIN COMPONENT
========================================================= */

export default function SubmitSolution() {
  const { id } = useParams();

  const navigate = useNavigate();

  /* =======================================================
     PROBLEM / USER / SUBMISSIONS
  ======================================================= */

  const [problem, setProblem] = useState(null);

  const [submissions, setSubmissions] = useState([]);

  const [user, setUser] = useState(null);

  /* =======================================================
     EDITOR
  ======================================================= */

  const [language, setLanguage] = useState("Java");

  const [sourceCode, setSourceCode] =
    useState(starterCode.Java);

  const [editorTheme, setEditorTheme] =
    useState(
      localStorage.getItem(
        "CodeVignexa-editor-theme"
      ) || "light"
    );

  const editorRef = useRef(null);

  const monacoRef = useRef(null);

  /* =======================================================
     TIMER
  ======================================================= */

  const [timer, setTimer] = useState(0);

  const [running, setRunning] = useState(false);

  /* =======================================================
     SUBMISSION
  ======================================================= */

  const [submitting, setSubmitting] =
    useState(false);

  const [message, setMessage] = useState("");

  const [error, setError] = useState("");

  const [result, setResult] = useState(null);

  /* =======================================================
     SAMPLE RUN RESULT
  ======================================================= */

  const [sampleRunResult, setSampleRunResult] =
    useState(null);

  const [runningSamples, setRunningSamples] =
    useState(false);

  /* =======================================================
     UI
  ======================================================= */

  const [problemTab, setProblemTab] =
    useState("description");

  const [resultTab, setResultTab] =
    useState("tests");

  const [leftWidth, setLeftWidth] =
    useState(43);

  /* =======================================================
     RESULT PANEL VERTICAL RESIZE
  ======================================================= */

  const [resultPanelHeight, setResultPanelHeight] =
    useState(DEFAULT_RESULT_PANEL_HEIGHT);

  const resultResizeRef = useRef({
    active: false,
    startY: 0,
    startHeight: DEFAULT_RESULT_PANEL_HEIGHT,
  });

  /* =======================================================
     RIGHT EDITOR PANEL REF
  ======================================================= */

  const editorPanelRef = useRef(null);

  /* =======================================================
     ACCEPTED NAVIGATION REF
  ======================================================= */

  const acceptedRedirectTimerRef =
    useRef(null);

  /* =======================================================
     LOCAL STORAGE KEY
  ======================================================= */

  const saveKey =
    `CodeVignexa-code-${id}-${language}`;

  /* =======================================================
     CLEANUP REDIRECT TIMER
  ======================================================= */

  useEffect(() => {
    return () => {
      if (
        acceptedRedirectTimerRef.current
      ) {
        window.clearTimeout(
          acceptedRedirectTimerRef.current
        );
      }
    };
  }, []);

  /* =======================================================
     LOAD WORKSPACE
  ======================================================= */

  useEffect(() => {
    let mounted = true;

    const loadWorkspace = async () => {
      try {
        setError("");

        const [
          problemResponse,
          submissionsResponse,
          userResponse,
        ] = await Promise.all([
          getProblemById(id),
          getProblemSubmissions(id),
          getCurrentUser(),
        ]);

        if (!mounted) {
          return;
        }

        const loadedProblem =
          problemResponse?.data || null;

        setProblem(loadedProblem);

        setSubmissions(
          Array.isArray(
            submissionsResponse?.data
          )
            ? submissionsResponse.data
            : []
        );

        setUser(
          userResponse?.data || null
        );

        const currentSaveKey =
          `CodeVignexa-code-${id}-${language}`;

        const savedCode =
          localStorage.getItem(
            currentSaveKey
          );

        if (savedCode !== null) {
          setSourceCode(savedCode);
        } else {
          setSourceCode(
            getEffectiveStarterCode(
              loadedProblem,
              language
            )
          );
        }
      } catch (err) {
        console.error(
          "Unable to load coding workspace:",
          err
        );

        if (mounted) {
          setError(
            err?.response?.data?.message ||
              "Unable to load the coding workspace."
          );
        }
      }
    };

    loadWorkspace();

    return () => {
      mounted = false;
    };
  }, [id]);

  /* =======================================================
     LOAD STARTER / SAVED CODE WHEN LANGUAGE CHANGES
  ======================================================= */

  useEffect(() => {
    if (!problem) {
      return;
    }

    const savedCode =
      localStorage.getItem(saveKey);

    if (savedCode !== null) {
      setSourceCode(savedCode);

      if (editorRef.current) {
        editorRef.current.setValue(
          savedCode
        );
      }

      return;
    }

    const template =
      getEffectiveStarterCode(
        problem,
        language
      );

    setSourceCode(template);

    if (editorRef.current) {
      editorRef.current.setValue(
        template
      );
    }
  }, [
    problem,
    language,
    saveKey,
  ]);

  /* =======================================================
     TIMER
  ======================================================= */

  useEffect(() => {
    if (!running) {
      return;
    }

    const timerId =
      window.setInterval(() => {
        setTimer(
          (value) => value + 1
        );
      }, 1000);

    return () => {
      window.clearInterval(timerId);
    };
  }, [running]);

  /* =======================================================
     COMPLEXITY
  ======================================================= */

  const complexity = useMemo(() => {
    const status =
      String(
        result?.status || ""
      ).toUpperCase();

    if (status !== "ACCEPTED") {
      return null;
    }

    return estimateComplexity(
      sourceCode,
      language
    );
  }, [
    result,
    sourceCode,
    language,
  ]);

  /* =======================================================
     TIMER FORMAT
  ======================================================= */

  const formatTimer = () => {
    const minutes =
      Math.floor(timer / 60);

    const seconds =
      timer % 60;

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

  /* =======================================================
     SAVE CODE
  ======================================================= */

  const saveCode = () => {
    const currentCode =
      editorRef.current
        ? editorRef.current.getValue()
        : sourceCode;

    localStorage.setItem(
      saveKey,
      currentCode
    );

    setSourceCode(currentCode);

    setMessage(
      "Draft saved locally."
    );

    setError("");
  };

  /* =======================================================
     VERTICAL RESULT PANEL RESIZE
  ======================================================= */

  const resizeResultPanelStart = (
    event
  ) => {
    event.preventDefault();
    event.stopPropagation();

    const panel =
      editorPanelRef.current;

    if (!panel) {
      return;
    }

    resultResizeRef.current = {
      active: true,
      startY: event.clientY,
      startHeight: resultPanelHeight,
    };

    document.body.style.cursor =
      "row-resize";

    document.body.style.userSelect =
      "none";

    const move = (moveEvent) => {
      if (
        !resultResizeRef.current.active
      ) {
        return;
      }

      const {
        startY,
        startHeight,
      } = resultResizeRef.current;

      const delta =
        startY - moveEvent.clientY;

      const panelHeight =
        panel.clientHeight;

      const maxAllowed =
        Math.min(
          MAX_RESULT_PANEL_HEIGHT,
          Math.max(
            MIN_RESULT_PANEL_HEIGHT,
            panelHeight - 180
          )
        );

      const nextHeight =
        Math.min(
          maxAllowed,
          Math.max(
            MIN_RESULT_PANEL_HEIGHT,
            startHeight + delta
          )
        );

      setResultPanelHeight(
        nextHeight
      );
    };

    const up = () => {
      resultResizeRef.current.active =
        false;

      document.body.style.cursor =
        "";

      document.body.style.userSelect =
        "";

      window.removeEventListener(
        "mousemove",
        move
      );

      window.removeEventListener(
        "mouseup",
        up
      );
    };

    window.addEventListener(
      "mousemove",
      move
    );

    window.addEventListener(
      "mouseup",
      up
    );
  };

  /* =======================================================
     RESET RESULT PANEL HEIGHT
  ======================================================= */

  const resetResultPanelHeight = () => {
    setResultPanelHeight(
      DEFAULT_RESULT_PANEL_HEIGHT
    );
  };

  /* =======================================================
     RUN SAMPLE TEST CASES
  ======================================================= */

  const compileRun = async () => {
    const currentCode =
      editorRef.current
        ? editorRef.current.getValue()
        : sourceCode;

    if (!currentCode.trim()) {
      setError(
        "Enter a solution before running the sample test cases."
      );

      setMessage("");

      return;
    }

    if (
      submitting ||
      runningSamples
    ) {
      return;
    }

    try {
      setRunningSamples(true);

      setError("");
      setMessage("");

      setSampleRunResult(null);

      setResultTab("tests");

      setSourceCode(currentCode);

      localStorage.setItem(
        saveKey,
        currentCode
      );

      const backendLanguage =
        backendLanguageMap[language] ||
        language.toLowerCase();

      console.log(
        "Running sample tests:",
        {
          problemId: Number(id),
          language: backendLanguage,
        }
      );

      const response =
        await runSampleTests({
          problemId: Number(id),
          sourceCode: currentCode,
          language: backendLanguage,
        });

      console.log(
        "Sample test response:",
        response?.data
      );

      const data =
        normalizeRunResult(
          response?.data
        );

      setSampleRunResult(data);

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
            getRunTestCases(data)
              .length
        );

      if (
        String(
          data?.status || ""
        ).toUpperCase() ===
        "ACCEPTED"
      ) {
        setMessage(
          `${passed} / ${total} sample test cases passed.`
        );
      } else {
        setMessage(
          `Sample test execution completed: ${passed} / ${total} passed.`
        );
      }
    } catch (err) {
      console.error(
        "Sample test execution failed:",
        err
      );

      const responseStatus =
        err?.response?.status;

      if (
        responseStatus === 429
      ) {
        setError(
          "Submission limit reached. Please wait and try again."
        );
      } else if (
        responseStatus === 400
      ) {
        setError(
          err?.response?.data?.message ||
            "Invalid sample test execution request."
        );
      } else if (
        responseStatus === 401
      ) {
        setError(
          "Your session has expired. Please log in again."
        );
      } else if (
        responseStatus === 403
      ) {
        setError(
          "You are not authorized to run this solution."
        );
      } else {
        setError(
          err?.response?.data?.message ||
            "Unable to run sample test cases."
        );
      }

      setMessage("");
    } finally {
      setRunningSamples(false);
    }
  };

  /* =======================================================
     ACCEPTED HANDLER
  ======================================================= */

  const handleAccepted = (
    submission
  ) => {
    const awarded =
      recordReward(
        user?.id,
        id,
        problem?.title
      );

    /*
     * Notify Navbar and other components
     * that XP has changed.
     */
    window.dispatchEvent(
      new Event("xp-updated")
    );

    setError("");

    setMessage(
      awarded
        ? "Problem solved — +10 XP reward unlocked."
        : "Accepted. This problem was already rewarded."
    );

    /*
     * IMPORTANT:
     *
     * Do NOT navigate immediately.
     *
     * First allow the accepted result to
     * render, then redirect to My Submissions.
     */
    if (
      acceptedRedirectTimerRef.current
    ) {
      window.clearTimeout(
        acceptedRedirectTimerRef.current
      );
    }

    acceptedRedirectTimerRef.current =
      window.setTimeout(() => {
        navigate(
          "/submissions",
          {
            replace: false,
            state: {
              fromProblem: true,
              problemId: Number(id),
              problemTitle:
                problem?.title || "",
              submissionId:
                submission?.id || null,
              status: "ACCEPTED",
              message:
                awarded
                  ? "Solution accepted. +10 XP awarded."
                  : "Solution accepted.",
            },
          }
        );
      }, ACCEPTED_REDIRECT_DELAY);
  };

  /* =======================================================
     SUBMIT
  ======================================================= */

  const submit = async () => {
    const currentCode =
      editorRef.current
        ? editorRef.current.getValue()
        : sourceCode;

    if (!currentCode.trim()) {
      setError(
        "Enter a solution before submitting."
      );

      setMessage("");

      return;
    }

    if (
      submitting ||
      runningSamples
    ) {
      return;
    }

    try {
      setSubmitting(true);

      setError("");
      setMessage("");
      setResult(null);

      setSourceCode(currentCode);

      localStorage.setItem(
        saveKey,
        currentCode
      );

      const backendLanguage =
        backendLanguageMap[language] ||
        language.toLowerCase();

      console.log(
        "Submitting language:",
        backendLanguage
      );

      const response =
        await createSubmission({
          problemId: Number(id),
          sourceCode: currentCode,
          language: backendLanguage,
        });

      const data =
        response?.data || {};

      console.log(
        "Submission created:",
        data
      );

      setResult(data);

      setSampleRunResult(null);

      setSubmissions(
        (previous) => [
          data,
          ...previous,
        ]
      );

      setResultTab("tests");

      const status =
        String(
          data.status || ""
        ).toUpperCase();

      /*
       * If backend immediately returns a
       * terminal status, handle it now.
       */
      if (
        TERMINAL_STATUSES.includes(
          status
        )
      ) {
        if (
          status === "ACCEPTED"
        ) {
          handleAccepted(data);
        } else {
          setMessage(
            "Submission evaluated. Review the result below."
          );
        }

        return;
      }

      /*
       * For PENDING / RUNNING submissions,
       * SubmissionResultPanel will poll the
       * backend and call handleSubmissionComplete().
       */
      setMessage(
        "Submission received. Evaluating your code..."
      );
    } catch (err) {
      console.error(
        "Submission failed:",
        err
      );

      const responseStatus =
        err?.response?.status;

      if (
        responseStatus === 429
      ) {
        setError(
          "Submission limit reached. You can submit a maximum of 5 times per problem per minute. Please wait and try again."
        );
      } else if (
        responseStatus === 400
      ) {
        setError(
          err?.response?.data?.message ||
            "Invalid submission."
        );
      } else if (
        responseStatus === 401
      ) {
        setError(
          "Your session has expired. Please log in again."
        );
      } else if (
        responseStatus === 403
      ) {
        setError(
          "You are not authorized to submit this solution."
        );
      } else {
        setError(
          err?.response?.data?.message ||
            "Unable to submit the solution."
        );
      }

      setMessage("");
    } finally {
      setSubmitting(false);
    }
  };

  /* =======================================================
     FINAL SUBMISSION CALLBACK
  ======================================================= */

  const handleSubmissionComplete = (
    finalSubmission
  ) => {
    if (!finalSubmission) {
      return;
    }

    console.log(
      "Final submission received:",
      finalSubmission
    );

    setResult(finalSubmission);

    setSampleRunResult(null);

    setSubmissions(
      (previous) => {
        const exists =
          previous.some(
            (item) =>
              item.id ===
              finalSubmission.id
          );

        if (!exists) {
          return [
            finalSubmission,
            ...previous,
          ];
        }

        return previous.map(
          (item) =>
            item.id ===
            finalSubmission.id
              ? finalSubmission
              : item
        );
      }
    );

    const finalStatus =
      String(
        finalSubmission.status ||
          ""
      ).toUpperCase();

    console.log(
      "Final submission status:",
      finalStatus
    );

    /*
     * ACCEPTED
     *
     * Reward user and navigate to
     * My Submissions.
     */
    if (
      finalStatus ===
      "ACCEPTED"
    ) {
      handleAccepted(
        finalSubmission
      );

      return;
    }

    /*
     * Other terminal statuses:
     *
     * Stay on current page so the user
     * can inspect the failed test cases.
     */
    setMessage(
      "Submission evaluated. Review the result below."
    );

    setError("");

    setResultTab("tests");
  };

  /* =======================================================
     EDITOR MOUNT
  ======================================================= */

  const handleEditorMount = (
    editor,
    monaco
  ) => {
    editorRef.current =
      editor;

    monacoRef.current =
      monaco;

    editor.focus();

    editor.addAction({
      id: "CodeVignexa-save-code",

      label: "Save Code",

      keybindings: [
        monaco.KeyMod.CtrlCmd |
          monaco.KeyCode.KeyS,
      ],

      run: () => {
        const currentCode =
          editor.getValue();

        localStorage.setItem(
          saveKey,
          currentCode
        );

        setSourceCode(
          currentCode
        );

        setMessage(
          "Draft saved locally."
        );

        setError("");
      },
    });

    editor.addAction({
      id: "CodeVignexa-submit-code",

      label: "Submit Solution",

      keybindings: [
        monaco.KeyMod.CtrlCmd |
          monaco.KeyCode.Enter,
      ],

      run: () => {
        submit();
      },
    });

    editor.addAction({
      id: "CodeVignexa-format-code",

      label: "Format Code",

      keybindings: [
        monaco.KeyMod.Shift |
          monaco.KeyMod.Alt |
          monaco.KeyCode.KeyF,
      ],

      run: () => {
        doFormat();
      },
    });
  };

  /* =======================================================
     EDITOR CHANGE
  ======================================================= */

  const handleEditorChange = (
    value
  ) => {
    const nextCode =
      value ?? "";

    setSourceCode(nextCode);

    localStorage.setItem(
      saveKey,
      nextCode
    );
  };

  /* =======================================================
     LANGUAGE CHANGE
  ======================================================= */

  const changeLanguage = (
    event
  ) => {
    const nextLanguage =
      event.target.value;

    const currentCode =
      editorRef.current
        ? editorRef.current.getValue()
        : sourceCode;

    localStorage.setItem(
      saveKey,
      currentCode
    );

    setLanguage(nextLanguage);

    setResult(null);

    setSampleRunResult(null);

    setMessage("");

    setError("");

    setResultTab("tests");
  };

  /* =======================================================
     RESET TIMER
  ======================================================= */

  const resetTimer = () => {
    setTimer(0);

    setRunning(false);

    setMessage(
      "Timer reset to 00:00."
    );

    setError("");
  };

  /* =======================================================
     RESET CODE
  ======================================================= */

  const resetCode = () => {
    const template =
      getEffectiveStarterCode(
        problem,
        language
      );

    setSourceCode(template);

    localStorage.setItem(
      saveKey,
      template
    );

    if (editorRef.current) {
      editorRef.current.setValue(
        template
      );
    }

    setSampleRunResult(null);

    setResult(null);

    setMessage(
      `Editor reset to the ${language} starter template.`
    );

    setError("");
  };

  /* =======================================================
     FORMAT
  ======================================================= */

  const doFormat = () => {
    try {
      const currentCode =
        editorRef.current
          ? editorRef.current.getValue()
          : sourceCode;

      const formatted =
        formatCode(
          currentCode,
          language
        );

      setSourceCode(formatted);

      localStorage.setItem(
        saveKey,
        formatted
      );

      if (editorRef.current) {
        editorRef.current.setValue(
          formatted
        );
      }

      setMessage(
        "Code formatted."
      );

      setError("");
    } catch (err) {
      console.error(
        "Code formatting failed:",
        err
      );

      setError(
        "Unable to format the code."
      );
    }
  };

  /* =======================================================
     HORIZONTAL RESIZE
  ======================================================= */

  const resizeStart = (
    event
  ) => {
    event.preventDefault();

    const move = (
      moveEvent
    ) => {
      const shell =
        document.querySelector(
          ".solve-layout"
        );

      if (!shell) {
        return;
      }

      const rect =
        shell.getBoundingClientRect();

      const next =
        Math.min(
          65,
          Math.max(
            30,
            (
              (moveEvent.clientX -
                rect.left) /
              rect.width
            ) * 100
          )
        );

      setLeftWidth(next);
    };

    const up = () => {
      window.removeEventListener(
        "mousemove",
        move
      );

      window.removeEventListener(
        "mouseup",
        up
      );

      document.body.style.cursor =
        "";

      document.body.style.userSelect =
        "";
    };

    window.addEventListener(
      "mousemove",
      move
    );

    window.addEventListener(
      "mouseup",
      up
    );

    document.body.style.cursor =
      "col-resize";

    document.body.style.userSelect =
      "none";
  };

  /* =======================================================
     LATEST SUBMISSIONS
  ======================================================= */

  const latest =
    submissions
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
      .slice(0, 8);

  /* =======================================================
     LANGUAGE EXTENSION
  ======================================================= */

  const extension =
    language === "Java"
      ? "java"
      : language === "Python"
        ? "py"
        : language === "C++"
          ? "cpp"
          : "js";

  /* =======================================================
     MONACO LANGUAGE
  ======================================================= */

  const monacoLanguage =
    monacoLanguageMap[language] ||
    "plaintext";

  /* =======================================================
     SAMPLE TEST CASES
  ======================================================= */

  const sampleTestCases =
    getRunTestCases(
      sampleRunResult
    );

  const samplePassed =
    Number(
      sampleRunResult?.passedTestCases ??
        sampleRunResult?.passed ??
        sampleTestCases.filter(
          (testCase) =>
            getSampleTestStatus(
              testCase
            ) === "PASSED"
        ).length
    );

  const sampleTotal =
    Number(
      sampleRunResult?.totalTestCases ??
        sampleRunResult?.total ??
        sampleTestCases.length
    );

  const sampleFailed =
    Number(
      sampleRunResult?.failedTestCases ??
        Math.max(
          0,
          sampleTotal -
            samplePassed
        )
    );

  /* =======================================================
     RENDER
  ======================================================= */

  return (
    <div
      className={`workspace-shell editor-${editorTheme}`}
    >
      <Navbar />

      <main className="workspace-main">

        {/* =================================================
            HEADER
        ================================================= */}

        <header className="workspace-top">

          <div className="workspace-title">

            <div className="breadcrumbs">

              <Link to="/problems">
                Problems
              </Link>

              <span>/</span>

              <span>
                {problem?.title ||
                  `Problem #${id}`}
              </span>

            </div>

            <div className="workspace-title-line">

              <span className="problem-state">
                {String(
                  result?.status ||
                    sampleRunResult?.status ||
                    ""
                ).toUpperCase() ===
                "ACCEPTED"
                  ? "✓"
                  : "⌛"}
              </span>

              <h1>
                {problem?.title ||
                  "Coding workspace"}
              </h1>

              <span
                className={difficultyClass(
                  problem?.difficulty
                )}
              >
                {problem?.difficulty ||
                  "—"}
              </span>

            </div>

            <div className="workspace-meta">

              {getTopics(
                problem
              )
                .slice(0, 3)
                .map(
                  (topic) => (
                    <span
                      key={`topic-${topic}`}
                    >
                      {topic}
                    </span>
                  )
                )}

              {getApproaches(
                problem
              )
                .slice(0, 2)
                .map(
                  (approach) => (
                    <span
                      key={`approach-${approach}`}
                      className="approach-meta"
                    >
                      {approach}
                    </span>
                  )
                )}

            </div>

          </div>

          <div className="workspace-top-actions">

            <div className="timer-control">

              <span>
                TIME
              </span>

              <strong>
                ⏱{" "}
                {formatTimer()}
              </strong>

            </div>

            <button
              className="secondary-button"
              onClick={() =>
                setRunning(
                  (value) =>
                    !value
                )
              }
            >
              {running
                ? "Pause"
                : "Start timer"}
            </button>

            <button
              className="timer-reset"
              onClick={
                resetTimer
              }
              title="Reset timer"
            >
              ↺
            </button>

            <button
              className="primary-button"
              disabled={
                submitting ||
                runningSamples
              }
              onClick={
                submit
              }
            >
              {submitting
                ? "Evaluating..."
                : "Submit"}
            </button>

          </div>

        </header>

        {/* =================================================
            ALERTS
        ================================================= */}

        {error && (
          <div className="workspace-alert alert-error">

            <span>!</span>

            {error}

          </div>
        )}

        {message && (
          <div className="workspace-alert alert-info">

            <span>✓</span>

            {message}

          </div>
        )}

        {/* =================================================
            WORKSPACE CONTROLS
        ================================================= */}

        <div className="workspace-layout-controls">

          <div className="workspace-control-title">
            Workspace
          </div>

          <button
            onClick={() =>
              setLeftWidth(35)
            }
          >
            Focus editor
          </button>

          <button
            onClick={() =>
              setLeftWidth(43)
            }
          >
            Balanced
          </button>

          <button
            onClick={() =>
              setLeftWidth(65)
            }
          >
            Focus problem
          </button>

          <span className="layout-hint">
            Drag the divider to resize
          </span>

        </div>

        {/* =================================================
            MAIN WORKSPACE
        ================================================= */}

        <div
          className="solve-layout"
          style={{
            gridTemplateColumns:
              `minmax(300px, ${leftWidth}fr) 5px minmax(480px, ${100 - leftWidth}fr)`,
          }}
        >

          {/* =================================================
              LEFT PROBLEM PANEL
          ================================================= */}

          <section className="problem-panel">

            <div className="panel-scroll">

              <div className="problem-panel-head">

                <div>

                  <span className="eyebrow">
                    PROBLEM
                  </span>

                  <h2>
                    {problem?.title ||
                      "Problem"}
                  </h2>

                </div>

                <Link
                  to={`/problems/${id}`}
                  className="ghost-link"
                >
                  Details ↗
                </Link>

              </div>

              <div className="workspace-tabs">

                <button
                  className={
                    problemTab ===
                    "description"
                      ? "active"
                      : ""
                  }
                  onClick={() =>
                    setProblemTab(
                      "description"
                    )
                  }
                >
                  Description
                </button>

                <button
                  className={
                    problemTab ===
                    "submissions"
                      ? "active"
                      : ""
                  }
                  onClick={() =>
                    setProblemTab(
                      "submissions"
                    )
                  }
                >
                  Submissions

                  <span className="tab-count">
                    {
                      submissions.length
                    }
                  </span>

                </button>

              </div>

              {problemTab ===
              "description" ? (
                <>

                  <Detail
                    title="Description"
                  >
                    <p>
                      {problem?.description ||
                        "No description available."}
                    </p>
                  </Detail>

                  <div className="two-detail">

                    <Detail title="Input">
                      <p>
                        {problem?.inputFormat ||
                          "—"}
                      </p>
                    </Detail>

                    <Detail title="Output">
                      <p>
                        {problem?.outputFormat ||
                          "—"}
                      </p>
                    </Detail>

                  </div>

                  <Detail title="Constraints">

                    <pre className="code-block">
                      {problem?.constraints ||
                        "—"}
                    </pre>

                  </Detail>

                  <Detail title="Examples">

                    <div className="testcase-box">

                      <div>

                        <span>
                          Input
                        </span>

                        <pre>
                          {problem?.sampleInput ||
                            "—"}
                        </pre>

                      </div>

                      <div>

                        <span>
                          Output
                        </span>

                        <pre>
                          {problem?.sampleOutput ||
                            "—"}
                        </pre>

                      </div>

                    </div>

                  </Detail>

                  <Detail
                    title="Topics & approach"
                  >

                    <div className="tag-row">

                      {getTopics(
                        problem
                      ).map(
                        (topic) => (
                          <span
                            className="tag"
                            key={`topic-${topic}`}
                          >
                            {topic}
                          </span>
                        )
                      )}

                      {getApproaches(
                        problem
                      ).map(
                        (approach) => (
                          <span
                            className="tag muted"
                            key={`approach-${approach}`}
                          >
                            {approach}
                          </span>
                        )
                      )}

                    </div>

                  </Detail>

                </>
              ) : (

                <div className="workspace-submissions">

                  {latest.length >
                  0 ? (

                    latest.map(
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
                          <div
                            className="workspace-submission"
                            key={
                              submission.id
                            }
                          >

                            <div>

                              <span
                                className={`submission-status-text ${cls}`}
                              >
                                {icon}{" "}
                                {label}
                              </span>

                              <strong>
                                {submission.language ||
                                  "—"}
                              </strong>

                            </div>

                            <div className="submission-history-right">

                              <span>
                                {submission.executionTime ??
                                  0}{" "}
                                ms
                              </span>

                              <small>
                                {submission.submittedAt
                                  ? new Date(
                                      submission.submittedAt
                                    ).toLocaleString()
                                  : "—"}
                              </small>

                            </div>

                          </div>
                        );
                      }
                    )

                  ) : (

                    <div className="empty-box">
                      No submissions for this problem yet.
                    </div>

                  )}

                </div>
              )}

            </div>

          </section>

          {/* =================================================
              HORIZONTAL DIVIDER
          ================================================= */}

          <button
            className="workspace-divider"
            onMouseDown={
              resizeStart
            }
            aria-label="Resize workspace panels"
          >
            <span />
          </button>

          {/* =================================================
              RIGHT EDITOR
          ================================================= */}

          <section
            className="editor-panel-main"
            ref={editorPanelRef}
            style={{
              minHeight: 0,
              display: "flex",
              flexDirection: "column",
              overflow: "hidden",
            }}
          >

            {/* =================================================
                EDITOR TOOLBAR
            ================================================= */}

            <div
              className="editor-toolbar-main"
              style={{
                flex: "0 0 auto",
              }}
            >

              <div className="toolbar-group">

                <span className="code-label">
                  CODE
                </span>

                <select
                  value={
                    language
                  }
                  onChange={
                    changeLanguage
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

                <span className="editor-live">

                  <span className="live-dot" />

                  Monaco Ready

                </span>

              </div>

              <div className="toolbar-group">

                <button
                  className={
                    editorTheme ===
                    "light"
                      ? "toolbar-selected"
                      : ""
                  }
                  onClick={() => {
                    setEditorTheme(
                      "light"
                    );

                    localStorage.setItem(
                      "CodeVignexa-editor-theme",
                      "light"
                    );
                  }}
                >
                  ☼ Light
                </button>

                <button
                  className={
                    editorTheme ===
                    "dark"
                      ? "toolbar-selected"
                      : ""
                  }
                  onClick={() => {
                    setEditorTheme(
                      "dark"
                    );

                    localStorage.setItem(
                      "CodeVignexa-editor-theme",
                      "dark"
                    );
                  }}
                >
                  ◐ Dark
                </button>

                <button
                  onClick={
                    doFormat
                  }
                >
                  Format
                </button>

              </div>

            </div>

            {/* =================================================
                EDITOR SUB TOOLBAR
            ================================================= */}

            <div
              className="editor-subtoolbar"
              style={{
                flex: "0 0 auto",
              }}
            >

              <span>

                <strong>
                  Solution.
                  {extension}
                </strong>

                <small>
                  Autosave ready · Monaco Editor
                </small>

              </span>

              <div>

                <button
                  onClick={
                    saveCode
                  }
                >
                  Save
                </button>

                <button
                  onClick={
                    resetCode
                  }
                >
                  Reset
                </button>

              </div>

            </div>

            {/* =================================================
                MONACO EDITOR
            ================================================= */}

            <div
              className="monaco-editor-container"
              style={{
                flex: "1 1 auto",
                minHeight: 0,
                height: "auto",
                overflow: "hidden",
              }}
            >

              <Editor
                height="100%"
                width="100%"
                language={
                  monacoLanguage
                }
                theme={
                  editorTheme ===
                  "dark"
                    ? "vs-dark"
                    : "vs"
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
                options={{
                  automaticLayout:
                    true,

                  minimap: {
                    enabled:
                      true,
                  },

                  fontSize:
                    14,

                  lineHeight:
                    22,

                  fontFamily:
                    "Consolas, 'Courier New', monospace",

                  fontLigatures:
                    true,

                  tabSize:
                    4,

                  insertSpaces:
                    true,

                  detectIndentation:
                    true,

                  autoIndent:
                    "full",

                  formatOnPaste:
                    true,

                  formatOnType:
                    true,

                  wordWrap:
                    "off",

                  scrollBeyondLastLine:
                    false,

                  smoothScrolling:
                    true,

                  cursorBlinking:
                    "smooth",

                  cursorSmoothCaretAnimation:
                    "on",

                  renderWhitespace:
                    "selection",

                  renderLineHighlight:
                    "all",

                  bracketPairColorization:
                    {
                      enabled:
                        true,
                    },

                  guides: {
                    bracketPairs:
                      true,

                    indentation:
                      true,
                  },

                  folding:
                    true,

                  foldingStrategy:
                    "indentation",

                  showFoldingControls:
                    "always",

                  suggestOnTriggerCharacters:
                    true,

                  quickSuggestions:
                    true,

                  parameterHints:
                    {
                      enabled:
                        true,
                    },

                  hover: {
                    enabled:
                      true,
                  },

                  contextmenu:
                    true,

                  mouseWheelZoom:
                    true,

                  multiCursorModifier:
                    "ctrlCmd",

                  selectionHighlight:
                    true,

                  occurrencesHighlight:
                    "singleFile",

                  renderControlCharacters:
                    false,

                  links:
                    true,

                  colorDecorators:
                    true,

                  accessibilitySupport:
                    "auto",

                  padding: {
                    top: 12,
                    bottom: 12,
                  },

                  scrollbar: {
                    vertical:
                      "auto",

                    horizontal:
                      "auto",

                    verticalScrollbarSize:
                      10,

                    horizontalScrollbarSize:
                      10,
                  },

                  overviewRulerBorder:
                    false,

                  hideCursorInOverviewRuler:
                    false,

                  stickyScroll: {
                    enabled:
                      true,
                  },

                  unicodeHighlight: {
                    ambiguousCharacters:
                      false,
                  },
                }}
              />

            </div>

            {/* =================================================
                EDITOR SHORTCUTS
            ================================================= */}

            <div
              className="editor-shortcuts-bar"
              style={{
                flex: "0 0 auto",
              }}
            >

              <span>

                <kbd>
                  Ctrl
                </kbd>

                <span>
                  +
                </span>

                <kbd>
                  S
                </kbd>

                Save

              </span>

              <span>

                <kbd>
                  Ctrl
                </kbd>

                <span>
                  +
                </span>

                <kbd>
                  Enter
                </kbd>

                Submit

              </span>

              <span>

                <kbd>
                  Shift
                </kbd>

                <span>
                  +
                </span>

                <kbd>
                  Alt
                </kbd>

                <span>
                  +
                </span>

                <kbd>
                  F
                </kbd>

                Format

              </span>

              <span className="shortcut-spacer" />

              <span>
                {monacoLanguage}
              </span>

            </div>

            {/* =================================================
                EDITOR BOTTOM
            ================================================= */}

            <div
              className="editor-bottom"
              style={{
                flex: "0 0 auto",
              }}
            >

              <span className="muted-text">

                {
                  sourceCode.length
                }{" "}
                chars

                {" · "}

                {
                  sourceCode.split(
                    "\n"
                  ).length
                }{" "}
                lines

                {" · "}

                {language}

              </span>

              <div className="editor-bottom-actions">

                <button
                  className="secondary-button"
                  onClick={
                    compileRun
                  }
                  disabled={
                    submitting ||
                    runningSamples
                  }
                >
                  {runningSamples
                    ? "Running..."
                    : "Run"}
                </button>

                <button
                  className="primary-button"
                  disabled={
                    submitting ||
                    runningSamples
                  }
                  onClick={
                    submit
                  }
                >
                  {submitting
                    ? "Evaluating..."
                    : "Submit solution"}
                </button>

              </div>

            </div>

            {/* =================================================
                VERTICAL RESULT RESIZE HANDLE
            ================================================= */}

            <button
              type="button"
              className="result-panel-resize-handle"
              onMouseDown={
                resizeResultPanelStart
              }
              onDoubleClick={
                resetResultPanelHeight
              }
              aria-label="Resize result panel vertically"
              title="Drag up/down to resize results. Double-click to reset."
              style={{
                flex: "0 0 10px",
                height: "10px",
                minHeight: "10px",
                width: "100%",
                padding: 0,
                margin: 0,
                border: "none",
                borderTop:
                  "1px solid rgba(120, 130, 150, 0.25)",
                borderBottom:
                  "1px solid rgba(120, 130, 150, 0.25)",
                background:
                  "rgba(120, 130, 150, 0.08)",
                cursor: "row-resize",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                position: "relative",
                zIndex: 20,
              }}
            >
              <span
                style={{
                  display: "block",
                  width: "52px",
                  height: "4px",
                  borderRadius: "999px",
                  background:
                    "currentColor",
                  opacity: 0.45,
                  pointerEvents: "none",
                }}
              />
            </button>

            {/* =================================================
                RESULT PANEL
            ================================================= */}

            <div
              className="result-panel"
              style={{
                flex: `0 0 ${resultPanelHeight}px`,
                height: `${resultPanelHeight}px`,
                minHeight: `${MIN_RESULT_PANEL_HEIGHT}px`,
                maxHeight: `${MAX_RESULT_PANEL_HEIGHT}px`,
                overflow: "hidden",
                display: "flex",
                flexDirection: "column",
              }}
            >

              {/* =================================================
                  RESULT TABS
              ================================================= */}

              <div
                className="result-tabs"
                style={{
                  flex: "0 0 auto",
                }}
              >

                <button
                  className={
                    resultTab ===
                    "tests"
                      ? "active"
                      : ""
                  }
                  onClick={() =>
                    setResultTab(
                      "tests"
                    )
                  }
                >
                  <span>
                    ✓
                  </span>

                  Test Results

                </button>

                <button
                  className={
                    resultTab ===
                    "output"
                      ? "active"
                      : ""
                  }
                  onClick={() =>
                    setResultTab(
                      "output"
                    )
                  }
                >
                  <span>
                    &gt;_
                  </span>

                  Output

                </button>

                <button
                  className={
                    resultTab ===
                    "complexity"
                      ? "active"
                      : ""
                  }
                  onClick={() =>
                    setResultTab(
                      "complexity"
                    )
                  }
                >
                  <span>
                    ◈
                  </span>

                  Complexity

                </button>

              </div>

              {/* =================================================
                  RESULT CONTENT
              ================================================= */}

              <div
                style={{
                  flex: "1 1 auto",
                  minHeight: 0,
                  overflowY: "auto",
                  overflowX: "hidden",
                }}
              >

                {/* =================================================
                    TEST RESULTS
                ================================================= */}

                {resultTab ===
                  "tests" && (

                  <div className="result-body">

                    {sampleRunResult ? (

                      <SampleRunResults
                        result={
                          sampleRunResult
                        }
                        testCases={
                          sampleTestCases
                        }
                        passed={
                          samplePassed
                        }
                        total={
                          sampleTotal
                        }
                        failed={
                          sampleFailed
                        }
                      />

                    ) : result?.id ? (

                      <SubmissionResultPanel
                        submissionId={
                          result.id
                        }
                        onComplete={
                          handleSubmissionComplete
                        }
                      />

                    ) : (

                      <div className="submission-result-empty">

                        <div className="empty-result-icon">
                          ✓
                        </div>

                        <strong>
                          No submission yet
                        </strong>

                        <span>
                          Click Run to execute the sample
                          test cases, or Submit solution
                          for full evaluation.
                        </span>

                      </div>

                    )}

                  </div>
                )}

                {/* =================================================
                    OUTPUT
                ================================================= */}

                {resultTab ===
                  "output" && (

                  <div className="result-body">

                    {sampleRunResult ? (

                      <SampleOutputSummary
                        result={
                          sampleRunResult
                        }
                      />

                    ) : result ? (

                      <div className="submission-output-summary">

                        <ResultStatus
                          status={
                            result.status
                          }
                        />

                        <div className="result-metrics">

                          <div>

                            <span>
                              Runtime
                            </span>

                            <strong>
                              {result.executionTime ??
                                0}{" "}
                              ms
                            </strong>

                          </div>

                          <div>

                            <span>
                              Memory
                            </span>

                            <strong>
                              {result.memoryUsed ??
                                0}{" "}
                              KB
                            </strong>

                          </div>

                          <div>

                            <span>
                              Passed
                            </span>

                            <strong>

                              {result.passedTestCases ??
                                0}

                              {result.totalTestCases !=
                                null &&
                                ` / ${result.totalTestCases}`}

                            </strong>

                          </div>

                        </div>

                        {result.message && (
                          <pre className="result-message">
                            {result.message}
                          </pre>
                        )}

                        <div className="output-status-message">

                          {String(
                            result.status ||
                              ""
                          ).toUpperCase() ===
                          "ACCEPTED"
                            ? "All evaluated test cases passed."
                            : "Review the Test Results tab for detailed testcase information."}

                        </div>

                      </div>

                    ) : (

                      <div className="submission-result-empty">

                        Server evaluation output will appear here after submission.

                      </div>

                    )}

                  </div>
                )}

                {/* =================================================
                    COMPLEXITY
                ================================================= */}

                {resultTab ===
                  "complexity" && (

                  <div className="result-body">

                    {complexity ? (

                      <div className="complexity-grid">

                        <div className="complexity-card">

                          <span>
                            Time complexity
                          </span>

                          <strong>
                            {
                              complexity.time
                            }
                          </strong>

                        </div>

                        <div className="complexity-card">

                          <span>
                            Space complexity
                          </span>

                          <strong>
                            {
                              complexity.space
                            }
                          </strong>

                        </div>

                        <p>
                          {
                            complexity.explanation
                          }
                        </p>

                      </div>

                    ) : (

                      <div className="submission-result-empty">

                        Complexity analysis is shown
                        after an accepted submission.

                      </div>

                    )}

                  </div>
                )}

              </div>

            </div>

          </section>

        </div>

      </main>

    </div>
  );
}

/* =========================================================
   DETAIL COMPONENT
========================================================= */

function Detail({
  title,
  children,
}) {
  return (
    <section className="detail-section">

      <h3>
        {title}
      </h3>

      {children}

    </section>
  );
}

/* =========================================================
   RESULT STATUS
========================================================= */

function ResultStatus({
  status,
}) {
  const [
    cls,
    icon,
    label,
  ] =
    statusMeta(status);

  const normalized =
    String(
      status || ""
    ).toUpperCase();

  return (
    <div
      className={`result-status-card ${cls}`}
    >

      <div className="result-status-icon">
        {icon}
      </div>

      <div className="result-status-content">

        <strong>
          {label}
        </strong>

        <span>
          {normalized ===
          "ACCEPTED"
            ? "All test cases passed"
            : "Submission evaluated"}
        </span>

      </div>

      {normalized ===
        "ACCEPTED" && (
        <span className="reward-pill">
          ★ +10 XP
        </span>
      )}

    </div>
  );
}

/* =========================================================
   SAMPLE RUN RESULTS
========================================================= */

function SampleRunResults({
  result,
  testCases,
  passed,
  total,
  failed,
}) {
  return (
    <div className="sample-run-results">

      <div className="sample-run-summary">

        <div className="sample-run-summary-title">

          <div>

            <span className="eyebrow">
              SAMPLE TESTS
            </span>

            <h3>
              {passed} / {total} Test Cases Passed
            </h3>

          </div>

          <div
            className={
              String(
                result?.status ||
                  ""
              ).toUpperCase() ===
              "ACCEPTED"
                ? "sample-run-success"
                : "sample-run-failed"
            }
          >
            {String(
              result?.status ||
                ""
            ).toUpperCase() ===
            "ACCEPTED"
              ? "✓ Passed"
              : `${failed} Failed`}
          </div>

        </div>

        <div className="result-metrics">

          <div>

            <span>
              Execution Time
            </span>

            <strong>
              {result?.executionTime ??
                0}{" "}
              ms
            </strong>

          </div>

          <div>

            <span>
              Memory
            </span>

            <strong>
              {result?.memoryUsed ??
                0}{" "}
              KB
            </strong>

          </div>

          <div>

            <span>
              Passed
            </span>

            <strong>
              {passed} / {total}
            </strong>

          </div>

        </div>

      </div>

      {testCases.length > 0 ? (

        <div className="sample-test-list">

          {testCases.map(
            (
              testCase,
              index
            ) => {

              const status =
                getSampleTestStatus(
                  testCase
                );

              const passedCase =
                status ===
                "PASSED";

              return (
                <div
                  className={`sample-test-item ${
                    passedCase
                      ? "sample-test-passed"
                      : "sample-test-failed"
                  }`}
                  key={
                    testCase?.testCaseId ||
                    testCase?.id ||
                    index
                  }
                >

                  <div className="sample-test-header">

                    <div>

                      <span className="sample-test-icon">

                        {passedCase
                          ? "✓"
                          : "✕"}

                      </span>

                      <strong>
                        Test Case{" "}
                        {testCase?.orderIndex ??
                          index + 1}
                      </strong>

                    </div>

                    <span className="sample-test-status">

                      {passedCase
                        ? "Passed"
                        : getSampleTestStatus(
                            testCase
                          )
                            .replaceAll(
                              "_",
                              " "
                            )}

                    </span>

                  </div>

                  <div className="sample-test-details">

                    <div>

                      <span>
                        Input
                      </span>

                      <pre>
                        {testCase?.input ??
                          "—"}
                      </pre>

                    </div>

                    <div>

                      <span>
                        Expected Output
                      </span>

                      <pre>
                        {testCase?.expectedOutput ??
                          "—"}
                      </pre>

                    </div>

                    {testCase?.actualOutput !=
                      null && (
                      <div>

                        <span>
                          Actual Output
                        </span>

                        <pre>
                          {testCase.actualOutput ||
                            "—"}
                        </pre>

                      </div>
                    )}

                  </div>

                  {testCase?.errorMessage && (
                    <pre className="sample-test-error">
                      {testCase.errorMessage}
                    </pre>
                  )}

                </div>
              );
            }
          )}

        </div>

      ) : (

        <div className="submission-result-empty">

          <strong>
            Sample execution completed
          </strong>

          <span>
            {passed} / {total} test cases passed.
          </span>

        </div>

      )}

    </div>
  );
}

/* =========================================================
   SAMPLE OUTPUT SUMMARY
========================================================= */

function SampleOutputSummary({
  result,
}) {
  const status =
    String(
      result?.status ||
        ""
    ).toUpperCase();

  const testCases =
    getRunTestCases(
      result
    );

  return (
    <div className="submission-output-summary">

      <div
        className={
          status ===
          "ACCEPTED"
            ? "result-status-card accepted"
            : "result-status-card"
        }
      >

        <div className="result-status-icon">

          {status ===
          "ACCEPTED"
            ? "✓"
            : "!"}

        </div>

        <div className="result-status-content">

          <strong>
            {status ===
            "ACCEPTED"
              ? "Sample Tests Passed"
              : "Sample Tests Completed"}
          </strong>

          <span>
            {result?.passedTestCases ??
              0}{" "}
            /{" "}
            {result?.totalTestCases ??
              testCases.length}{" "}
            test cases passed
          </span>

        </div>

      </div>

      <div className="result-metrics">

        <div>

          <span>
            Runtime
          </span>

          <strong>
            {result?.executionTime ??
              0}{" "}
            ms
          </strong>

        </div>

        <div>

          <span>
            Memory
          </span>

          <strong>
            {result?.memoryUsed ??
              0}{" "}
            KB
          </strong>

        </div>

        <div>

          <span>
            Passed
          </span>

          <strong>
            {result?.passedTestCases ??
              0}{" "}
            /{" "}
            {result?.totalTestCases ??
              testCases.length}
          </strong>

        </div>

      </div>

      {result?.errorMessage && (
        <pre className="result-message">
          {result.errorMessage}
        </pre>
      )}

      <div className="output-status-message">

        {status ===
        "ACCEPTED"
          ? "All sample test cases passed."
          : "Some sample test cases did not pass. Open Test Results for details."}

      </div>

    </div>
  );
}