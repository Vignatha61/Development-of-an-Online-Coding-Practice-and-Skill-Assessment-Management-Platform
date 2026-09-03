import {
    useEffect,
    useMemo,
    useState,
} from "react";

import Navbar from "../../components/Navbar";

import {
    createManagedContest,
    createManagedProblem,
    deleteManagedContest,
    getContestId,
    getManagedContests,
    getManagedProblems,
    updateManagedContest,
} from "../../services/contestManagementService";

import "./ContestManagement.css";


// =========================================================
// INITIAL NEW PROBLEM
// =========================================================

const EMPTY_PROBLEM = {
    title: "",
    description: "",
    difficulty: "EASY",
    topic: "",
    tags: "",
    approach: "",
    inputFormat: "",
    outputFormat: "",
    constraints: "",
    sampleInput: "",
    sampleOutput: "",
    javaStarterCode: "",
    pythonStarterCode: "",
    cppStarterCode: "",
    javascriptStarterCode: "",
    hints: "",
    editorial: "",
    editorialUnlockAttempts: 3,

    testCases: [
        {
            input: "",
            expectedOutput: "",
            hidden: false,
            timeLimit: 5,
            memoryLimit: 512,
            explanation: "",
            orderIndex: 1,
        },
    ],
};


// =========================================================
// INITIAL CONTEST
// =========================================================

const EMPTY_CONTEST = {
    title: "",
    description: "",
    startTime: "",
    endTime: "",
    problemIds: [],
};


// =========================================================
// NORMALIZE ID
// =========================================================

function normalizeId(value) {

    if (
        value === null ||
        value === undefined ||
        value === ""
    ) {
        return null;
    }

    const number =
        Number(value);

    if (
        !Number.isInteger(number) ||
        number <= 0
    ) {
        return null;
    }

    return number;
}


// =========================================================
// FORMAT DATE FOR DATETIME LOCAL
// =========================================================

function toDateTimeLocal(value) {

    if (!value) {
        return "";
    }

    const date =
        new Date(value);

    if (
        Number.isNaN(
            date.getTime()
        )
    ) {
        return String(value).slice(
            0,
            16
        );
    }

    const year =
        date.getFullYear();

    const month =
        String(
            date.getMonth() + 1
        ).padStart(
            2,
            "0"
        );

    const day =
        String(
            date.getDate()
        ).padStart(
            2,
            "0"
        );

    const hours =
        String(
            date.getHours()
        ).padStart(
            2,
            "0"
        );

    const minutes =
        String(
            date.getMinutes()
        ).padStart(
            2,
            "0"
        );

    return (
        `${year}-${month}-${day}T${hours}:${minutes}`
    );
}


// =========================================================
// MAIN COMPONENT
// =========================================================

export default function ContestManagement() {

    // =====================================================
    // CONTESTS
    // =====================================================

    const [
        contests,
        setContests,
    ] = useState([]);

    const [
        loading,
        setLoading,
    ] = useState(true);


    // =====================================================
    // PROBLEMS
    // =====================================================

    const [
        problems,
        setProblems,
    ] = useState([]);

    const [
        problemsLoading,
        setProblemsLoading,
    ] = useState(false);


    // =====================================================
    // CREATE / EDIT
    // =====================================================

    const [
        showContestForm,
        setShowContestForm,
    ] = useState(false);

    const [
        editingContestId,
        setEditingContestId,
    ] = useState(null);

    const [
        contest,
        setContest,
    ] = useState(
        EMPTY_CONTEST
    );


    // =====================================================
    // PROBLEM SELECTION
    // =====================================================

    const [
        problemSearch,
        setProblemSearch,
    ] = useState("");

    const [
        manualProblemId,
        setManualProblemId,
    ] = useState("");


    // =====================================================
    // NEW PROBLEM
    // =====================================================

    const [
        showNewProblemForm,
        setShowNewProblemForm,
    ] = useState(false);

    const [
        newProblem,
        setNewProblem,
    ] = useState(
        EMPTY_PROBLEM
    );

    const [
        creatingProblem,
        setCreatingProblem,
    ] = useState(false);


    // =====================================================
    // PAGE SEARCH
    // =====================================================

    const [
        search,
        setSearch,
    ] = useState("");


    // =====================================================
    // MESSAGES
    // =====================================================

    const [
        error,
        setError,
    ] = useState("");

    const [
        message,
        setMessage,
    ] = useState("");


    // =====================================================
    // LOAD CONTESTS
    // =====================================================

    const loadContests =
        async () => {

            try {

                setLoading(true);
                setError("");

                const response =
                    await getManagedContests();

                const responseData =
                    response?.data;

                let data = [];

                if (
                    Array.isArray(
                        responseData
                    )
                ) {

                    data =
                        responseData;

                } else if (
                    Array.isArray(
                        responseData?.content
                    )
                ) {

                    data =
                        responseData.content;

                } else if (
                    Array.isArray(
                        responseData?.data
                    )
                ) {

                    data =
                        responseData.data;
                }


                /*
                 * Normalize the list slightly so every contest
                 * has a usable identifier whenever the backend
                 * returns id / contestId / nested id.
                 */
                const normalizedData =
                    data.map(
                        (item) => {

                            const id =
                                getContestId(
                                    item
                                );

                            return {
                                ...item,
                                resolvedContestId:
                                    id,
                            };
                        }
                    );


                setContests(
                    normalizedData
                );

            } catch (err) {

                console.error(
                    "Unable to load contests:",
                    err
                );

                setContests([]);

                setError(
                    err?.response?.data?.message ||
                    err?.response?.data?.error ||
                    err?.message ||
                    "Unable to load contests."
                );

            } finally {

                setLoading(false);
            }
        };


    // =====================================================
    // LOAD PROBLEMS
    // =====================================================

    const loadProblems =
        async () => {

            try {

                setProblemsLoading(true);

                const response =
                    await getManagedProblems();

                const responseData =
                    response?.data;

                let data = [];

                if (
                    Array.isArray(
                        responseData
                    )
                ) {

                    data =
                        responseData;

                } else if (
                    Array.isArray(
                        responseData?.content
                    )
                ) {

                    data =
                        responseData.content;

                } else if (
                    Array.isArray(
                        responseData?.data
                    )
                ) {

                    data =
                        responseData.data;
                }


                setProblems(data);

            } catch (err) {

                console.error(
                    "Unable to load problems:",
                    err
                );

                setProblems([]);

                setError(
                    err?.response?.data?.message ||
                    err?.response?.data?.error ||
                    err?.message ||
                    "Unable to load problems."
                );

            } finally {

                setProblemsLoading(false);
            }
        };


    // =====================================================
    // INITIAL LOAD
    // =====================================================

    useEffect(
        () => {

            loadContests();
            loadProblems();

        },
        []
    );


    // =====================================================
    // FILTER PROBLEMS
    // =====================================================

    const filteredProblems =
        useMemo(
            () => {

                const query =
                    problemSearch
                        .trim()
                        .toLowerCase();

                if (!query) {
                    return problems;
                }

                return problems.filter(
                    (problem) => {

                        return (
                            String(
                                problem?.id || ""
                            )
                                .toLowerCase()
                                .includes(query) ||

                            String(
                                problem?.title || ""
                            )
                                .toLowerCase()
                                .includes(query) ||

                            String(
                                problem?.topic || ""
                            )
                                .toLowerCase()
                                .includes(query)
                        );
                    }
                );

            },
            [
                problems,
                problemSearch,
            ]
        );


    // =====================================================
    // SELECTED PROBLEMS
    // =====================================================

    const selectedProblems =
        useMemo(
            () => {

                if (
                    !Array.isArray(
                        contest.problemIds
                    )
                ) {
                    return [];
                }

                return contest.problemIds
                    .map(
                        (id) =>
                            problems.find(
                                (problem) =>
                                    Number(
                                        problem?.id
                                    ) ===
                                    Number(id)
                            )
                    )
                    .filter(Boolean);

            },
            [
                contest.problemIds,
                problems,
            ]
        );


    // =====================================================
    // PAGE FILTER
    // =====================================================

    const filteredContests =
        useMemo(
            () => {

                const query =
                    search
                        .trim()
                        .toLowerCase();

                if (!query) {
                    return contests;
                }

                return contests.filter(
                    (item) => {

                        return (
                            String(
                                item?.title || ""
                            )
                                .toLowerCase()
                                .includes(query) ||

                            String(
                                item?.description || ""
                            )
                                .toLowerCase()
                                .includes(query)
                        );
                    }
                );

            },
            [
                contests,
                search,
            ]
        );


    // =====================================================
    // OPEN CREATE FORM
    // =====================================================

    const openCreateForm =
        () => {

            setEditingContestId(
                null
            );

            setContest({
                ...EMPTY_CONTEST,
                problemIds: [],
            });

            setProblemSearch("");
            setManualProblemId("");

            setShowNewProblemForm(
                false
            );

            setNewProblem({
                ...EMPTY_PROBLEM,

                testCases: [
                    {
                        ...EMPTY_PROBLEM.testCases[0],
                    },
                ],
            });

            setError("");
            setMessage("");

            setShowContestForm(
                true
            );

            window.scrollTo({
                top: 0,
                behavior: "smooth",
            });
        };


    // =====================================================
    // OPEN EDIT FORM
    // =====================================================

    const openEditForm =
        (item) => {

            const contestId =
                getContestId(
                    item
                );


            if (
                contestId === null
            ) {

                setError(
                    "Unable to edit contest: contest ID was not found."
                );

                return;
            }


            let ids = [];


            if (
                Array.isArray(
                    item?.problems
                )
            ) {

                ids =
                    item.problems
                        .map(
                            (problem) =>
                                normalizeId(
                                    problem?.problemId ??
                                    problem?.id
                                )
                        )
                        .filter(Boolean);

            } else if (
                Array.isArray(
                    item?.problemIds
                )
            ) {

                ids =
                    item.problemIds
                        .map(
                            normalizeId
                        )
                        .filter(Boolean);
            }


            /*
             * Some backend responses may use
             * contestProblems / contestProblemIds.
             */
            if (
                ids.length === 0 &&
                Array.isArray(
                    item?.contestProblems
                )
            ) {

                ids =
                    item.contestProblems
                        .map(
                            (problem) =>
                                normalizeId(
                                    problem?.problemId ??
                                    problem?.id
                                )
                        )
                        .filter(Boolean);
            }


            setEditingContestId(
                contestId
            );

            setContest({

                title:
                    item?.title ||
                    "",

                description:
                    item?.description ||
                    "",

                startTime:
                    toDateTimeLocal(
                        item?.startTime
                    ),

                endTime:
                    toDateTimeLocal(
                        item?.endTime
                    ),

                problemIds:
                    ids,
            });

            setProblemSearch("");
            setManualProblemId("");

            setShowNewProblemForm(
                false
            );

            setError("");
            setMessage("");

            setShowContestForm(
                true
            );

            window.scrollTo({
                top: 0,
                behavior: "smooth",
            });
        };


    // =====================================================
    // CLOSE FORM
    // =====================================================

    const closeContestForm =
        () => {

            setShowContestForm(
                false
            );

            setEditingContestId(
                null
            );

            setContest({
                ...EMPTY_CONTEST,
                problemIds: [],
            });

            setProblemSearch("");
            setManualProblemId("");

            setShowNewProblemForm(
                false
            );

            setError("");
        };


    // =====================================================
    // CONTEST FIELD CHANGE
    // =====================================================

    const handleContestChange =
        (event) => {

            const {
                name,
                value,
            } = event.target;

            setContest(
                (previous) => ({
                    ...previous,
                    [name]: value,
                })
            );
        };


    // =====================================================
    // ADD EXISTING PROBLEM
    // =====================================================

    const addProblem =
        (problemId) => {

            const id =
                normalizeId(
                    problemId
                );

            if (!id) {
                return;
            }

            setContest(
                (previous) => {

                    const existingIds =
                        Array.isArray(
                            previous.problemIds
                        )
                            ? previous.problemIds
                            : [];


                    if (
                        existingIds.some(
                            (existingId) =>
                                Number(
                                    existingId
                                ) ===
                                Number(id)
                        )
                    ) {
                        return previous;
                    }


                    return {

                        ...previous,

                        problemIds: [
                            ...existingIds,
                            id,
                        ],
                    };
                }
            );
        };


    // =====================================================
    // ADD PROBLEM BY ID
    // =====================================================

    const addProblemById =
        () => {

            const id =
                normalizeId(
                    manualProblemId
                );


            if (!id) {

                setError(
                    "Enter a valid problem number."
                );

                return;
            }


            const exists =
                problems.some(
                    (problem) =>
                        Number(
                            problem?.id
                        ) ===
                        Number(id)
                );


            if (!exists) {

                setError(
                    `Problem #${id} was not found.`
                );

                return;
            }


            addProblem(id);

            setManualProblemId("");

            setError("");
            setMessage("");
        };


    // =====================================================
    // REMOVE PROBLEM
    // =====================================================

    const removeProblem =
        (problemId) => {

            const id =
                normalizeId(
                    problemId
                );


            setContest(
                (previous) => ({

                    ...previous,

                    problemIds:
                        Array.isArray(
                            previous.problemIds
                        )
                            ? previous.problemIds.filter(
                                (value) =>
                                    Number(value) !==
                                    Number(id)
                            )
                            : [],
                })
            );
        };


    // =====================================================
    // MOVE PROBLEM UP
    // =====================================================

    const moveProblemUp =
        (index) => {

            if (
                index <= 0
            ) {
                return;
            }


            setContest(
                (previous) => {

                    const ids = [
                        ...(previous.problemIds || []),
                    ];


                    if (
                        index >= ids.length
                    ) {
                        return previous;
                    }


                    [
                        ids[index - 1],
                        ids[index],
                    ] = [
                        ids[index],
                        ids[index - 1],
                    ];


                    return {

                        ...previous,

                        problemIds:
                            ids,
                    };
                }
            );
        };


    // =====================================================
    // MOVE PROBLEM DOWN
    // =====================================================

    const moveProblemDown =
        (index) => {

            setContest(
                (previous) => {

                    const ids = [
                        ...(previous.problemIds || []),
                    ];


                    if (
                        index < 0 ||
                        index >= ids.length - 1
                    ) {
                        return previous;
                    }


                    [
                        ids[index],
                        ids[index + 1],
                    ] = [
                        ids[index + 1],
                        ids[index],
                    ];


                    return {

                        ...previous,

                        problemIds:
                            ids,
                    };
                }
            );
        };


    // =====================================================
    // NEW PROBLEM FIELD
    // =====================================================

    const handleNewProblemChange =
        (event) => {

            const {
                name,
                value,
            } = event.target;

            setNewProblem(
                (previous) => ({
                    ...previous,
                    [name]: value,
                })
            );
        };


    // =====================================================
    // TEST CASE CHANGE
    // =====================================================

    const handleTestCaseChange =
        (
            index,
            field,
            value
        ) => {

            setNewProblem(
                (previous) => {

                    const testCases = [
                        ...(previous.testCases || []),
                    ];


                    if (
                        !testCases[index]
                    ) {
                        return previous;
                    }


                    testCases[index] = {

                        ...testCases[index],

                        [field]:
                            field === "hidden"
                                ? Boolean(value)

                                : field === "timeLimit" ||
                                  field === "memoryLimit"

                                    ? Number(value)

                                    : value,
                    };


                    return {

                        ...previous,

                        testCases,
                    };
                }
            );
        };


    // =====================================================
    // ADD TEST CASE
    // =====================================================

    const addTestCase =
        () => {

            setNewProblem(
                (previous) => {

                    const currentTestCases =
                        Array.isArray(
                            previous.testCases
                        )
                            ? previous.testCases
                            : [];


                    return {

                        ...previous,

                        testCases: [

                            ...currentTestCases,

                            {

                                input: "",

                                expectedOutput:
                                    "",

                                hidden:
                                    false,

                                timeLimit:
                                    5,

                                memoryLimit:
                                    512,

                                explanation:
                                    "",

                                orderIndex:
                                    currentTestCases.length + 1,
                            },
                        ],
                    };
                }
            );
        };


    // =====================================================
    // REMOVE TEST CASE
    // =====================================================

    const removeTestCase =
        (index) => {

            setNewProblem(
                (previous) => {

                    if (
                        !Array.isArray(
                            previous.testCases
                        ) ||
                        previous.testCases.length <= 1
                    ) {
                        return previous;
                    }


                    const testCases =
                        previous.testCases
                            .filter(
                                (_, itemIndex) =>
                                    itemIndex !== index
                            )
                            .map(
                                (
                                    testCase,
                                    itemIndex
                                ) => ({

                                    ...testCase,

                                    orderIndex:
                                        itemIndex + 1,
                                })
                            );


                    return {

                        ...previous,

                        testCases,
                    };
                }
            );
        };


    // =====================================================
    // RESET NEW PROBLEM
    // =====================================================

    const resetNewProblem =
        () => {

            setNewProblem({

                ...EMPTY_PROBLEM,

                testCases: [

                    {
                        ...EMPTY_PROBLEM.testCases[0],
                    },
                ],
            });
        };


    // =====================================================
    // CREATE NEW CODING PROBLEM
    // =====================================================

    const handleCreateNewProblem =
        async () => {

            setError("");
            setMessage("");


            // -------------------------------------------------
            // BASIC VALIDATION
            // -------------------------------------------------

            if (
                !String(
                    newProblem.title || ""
                ).trim()
            ) {

                setError(
                    "Problem title is required."
                );

                return;
            }


            if (
                !String(
                    newProblem.description || ""
                ).trim()
            ) {

                setError(
                    "Problem description is required."
                );

                return;
            }


            if (
                !String(
                    newProblem.topic || ""
                ).trim()
            ) {

                setError(
                    "Problem topic is required."
                );

                return;
            }


            if (
                !String(
                    newProblem.tags || ""
                ).trim()
            ) {

                setError(
                    "Problem tags are required."
                );

                return;
            }


            if (
                !String(
                    newProblem.approach || ""
                ).trim()
            ) {

                setError(
                    "Problem approach is required."
                );

                return;
            }


            if (
                !String(
                    newProblem.inputFormat || ""
                ).trim()
            ) {

                setError(
                    "Input format is required."
                );

                return;
            }


            if (
                !String(
                    newProblem.outputFormat || ""
                ).trim()
            ) {

                setError(
                    "Output format is required."
                );

                return;
            }


            if (
                !String(
                    newProblem.constraints || ""
                ).trim()
            ) {

                setError(
                    "Constraints are required."
                );

                return;
            }


            if (
                !String(
                    newProblem.sampleInput || ""
                ).trim()
            ) {

                setError(
                    "Sample input is required."
                );

                return;
            }


            if (
                !String(
                    newProblem.sampleOutput || ""
                ).trim()
            ) {

                setError(
                    "Sample output is required."
                );

                return;
            }


            // -------------------------------------------------
            // TEST CASE VALIDATION
            // -------------------------------------------------

            if (
                !Array.isArray(
                    newProblem.testCases
                ) ||
                newProblem.testCases.length === 0
            ) {

                setError(
                    "At least one test case is required."
                );

                return;
            }


            const duplicateTestCases =
                new Set();


            for (
                let index = 0;
                index <
                newProblem.testCases.length;
                index++
            ) {

                const testCase =
                    newProblem.testCases[index];


                if (
                    !String(
                        testCase?.input || ""
                    ).trim()
                ) {

                    setError(
                        `Test case ${index + 1}: input is required.`
                    );

                    return;
                }


                if (
                    !String(
                        testCase?.expectedOutput || ""
                    ).trim()
                ) {

                    setError(
                        `Test case ${index + 1}: expected output is required.`
                    );

                    return;
                }


                /*
                 * Prevent duplicate test cases from being sent.
                 */
                const duplicateKey =
                    `${String(testCase.input).trim()}|||${String(testCase.expectedOutput).trim()}`;


                if (
                    duplicateTestCases.has(
                        duplicateKey
                    )
                ) {

                    setError(
                        `Test case ${index + 1}: duplicate input and expected output.`
                    );

                    return;
                }


                duplicateTestCases.add(
                    duplicateKey
                );
            }


            // -------------------------------------------------
            // CREATE
            // -------------------------------------------------

            try {

                setCreatingProblem(
                    true
                );


                const payload = {

                    ...newProblem,

                    title:
                        String(
                            newProblem.title
                        ).trim(),

                    description:
                        newProblem.description,

                    topic:
                        String(
                            newProblem.topic
                        ).trim(),

                    tags:
                        String(
                            newProblem.tags
                        ).trim(),

                    approach:
                        newProblem.approach,

                    inputFormat:
                        newProblem.inputFormat,

                    outputFormat:
                        newProblem.outputFormat,

                    constraints:
                        newProblem.constraints,

                    sampleInput:
                        newProblem.sampleInput,

                    sampleOutput:
                        newProblem.sampleOutput,

                    editorialUnlockAttempts:
                        Number(
                            newProblem.editorialUnlockAttempts
                        ) || 3,

                    testCases:
                        newProblem.testCases.map(
                            (
                                testCase,
                                index
                            ) => ({

                                input:
                                    testCase.input,

                                expectedOutput:
                                    testCase.expectedOutput,

                                hidden:
                                    Boolean(
                                        testCase.hidden
                                    ),

                                timeLimit:
                                    Number(
                                        testCase.timeLimit
                                    ) || 5,

                                memoryLimit:
                                    Number(
                                        testCase.memoryLimit
                                    ) || 512,

                                explanation:
                                    testCase.explanation ||
                                    "",

                                orderIndex:
                                    index + 1,
                            })
                        ),
                };


                const response =
                    await createManagedProblem(
                        payload
                    );


                const createdProblem =
                    response?.data;


                const createdId =
                    normalizeId(
                        createdProblem?.id ??
                        createdProblem?.problemId ??
                        createdProblem?.data?.id ??
                        createdProblem?.data?.problemId
                    );


                if (
                    !createdId
                ) {

                    throw new Error(
                        "Problem was created but the server did not return its ID."
                    );
                }


                /*
                 * Refresh problem list first.
                 */
                await loadProblems();


                /*
                 * Add newly created problem to current
                 * contest.
                 */
                addProblem(
                    createdId
                );


                setShowNewProblemForm(
                    false
                );


                resetNewProblem();


                setMessage(
                    `Problem #${createdId} was created and added to this contest.`
                );

            } catch (err) {

                console.error(
                    "Unable to create problem:",
                    err
                );


                setError(
                    err?.response?.data?.message ||
                    err?.response?.data?.error ||
                    err?.message ||
                    "Unable to create the coding problem."
                );

            } finally {

                setCreatingProblem(
                    false
                );
            }
        };


    // =====================================================
    // VALIDATE CONTEST
    // =====================================================

    const validateContest =
        () => {

            if (
                !String(
                    contest.title || ""
                ).trim()
            ) {

                return "Contest title is required.";
            }


            if (
                !String(
                    contest.description || ""
                ).trim()
            ) {

                return "Contest description is required.";
            }


            if (
                !contest.startTime
            ) {

                return "Contest start time is required.";
            }


            if (
                !contest.endTime
            ) {

                return "Contest end time is required.";
            }


            const start =
                new Date(
                    contest.startTime
                );

            const end =
                new Date(
                    contest.endTime
                );


            if (
                Number.isNaN(
                    start.getTime()
                ) ||
                Number.isNaN(
                    end.getTime()
                )
            ) {

                return "Please enter valid contest dates.";
            }


            /*
             * Correct date validation.
             *
             * The previous code had:
             *
             * !end.getTime() > start.getTime()
             *
             * which is not the intended comparison.
             */
            if (
                end.getTime() <=
                start.getTime()
            ) {

                return "Contest end time must be after start time.";
            }


            if (
                !Array.isArray(
                    contest.problemIds
                ) ||
                contest.problemIds.length === 0
            ) {

                return "Add at least one problem to the contest.";
            }


            return null;
        };


    // =====================================================
    // SAVE CONTEST
    // =====================================================

    const handleSaveContest =
        async (
            event
        ) => {

            event.preventDefault();

            setError("");
            setMessage("");


            const validationError =
                validateContest();


            if (
                validationError
            ) {

                setError(
                    validationError
                );

                return;
            }


            const payload = {

                title:
                    String(
                        contest.title
                    ).trim(),

                description:
                    String(
                        contest.description
                    ).trim(),

                startTime:
                    contest.startTime,

                endTime:
                    contest.endTime,

                problemIds:
                    (
                        Array.isArray(
                            contest.problemIds
                        )
                            ? contest.problemIds
                            : []
                    )
                        .map(
                            normalizeId
                        )
                        .filter(Boolean),
            };


            try {

                if (
                    editingContestId !== null
                ) {

                    await updateManagedContest(
                        editingContestId,
                        payload
                    );

                    setMessage(
                        "Contest updated successfully."
                    );

                } else {

                    await createManagedContest(
                        payload
                    );

                    setMessage(
                        "Contest created successfully."
                    );
                }


                /*
                 * Close form after successful request.
                 */
                closeContestForm();


                /*
                 * Refresh contest list.
                 */
                await loadContests();

            } catch (err) {

                console.error(
                    "Unable to save contest:",
                    err
                );


                setError(
                    err?.response?.data?.message ||
                    err?.response?.data?.error ||
                    err?.message ||
                    "Unable to save contest."
                );
            }
        };


    // =====================================================
    // DELETE CONTEST
    // =====================================================

    const handleDelete =
        async (
            item
        ) => {

            /*
             * IMPORTANT:
             *
             * Do not use only item.id.
             *
             * The backend may return:
             *
             * id
             * contestId
             * contestID
             * contest_id
             * contest.id
             * contest.contestId
             *
             * getContestId() handles all of them.
             */
            const contestId =
                getContestId(
                    item
                );


            console.log(
                "Contest selected for deletion:",
                item
            );

            console.log(
                "Resolved contest ID:",
                contestId
            );


            if (
                contestId === null
            ) {

                setError(
                    "Unable to delete contest: contest ID was not found."
                );

                return;
            }


            const contestTitle =
                item?.title ||
                `Contest #${contestId}`;


            const confirmed =
                window.confirm(
                    `Are you sure you want to permanently delete "${contestTitle}"?`
                );


            if (
                !confirmed
            ) {
                return;
            }


            try {

                setError("");
                setMessage("");


                /*
                 * Pass the complete contest object.
                 *
                 * deleteManagedContest()
                 * resolves the actual ID itself.
                 */
                await deleteManagedContest(
                    item
                );


                setMessage(
                    `"${contestTitle}" was deleted successfully.`
                );


                /*
                 * Refresh the list from backend.
                 */
                await loadContests();

            } catch (err) {

                console.error(
                    "Unable to delete contest:",
                    err
                );


                setError(
                    err?.response?.data?.message ||
                    err?.response?.data?.error ||
                    err?.message ||
                    "Unable to delete contest."
                );
            }
        };


    // =====================================================
    // STATUS CLASS
    // =====================================================

    const getStatusClass =
        (status) => {

            const normalized =
                String(
                    status || ""
                )
                    .toUpperCase();


            if (
                normalized === "LIVE"
            ) {

                return "contest-status live";
            }


            if (
                normalized === "UPCOMING"
            ) {

                return "contest-status upcoming";
            }


            if (
                normalized === "COMPLETED"
            ) {

                return "contest-status completed";
            }


            return "contest-status";
        };


    // =====================================================
    // FORMAT DATE
    // =====================================================

    const formatDate =
        (value) => {

            if (!value) {
                return "—";
            }


            const date =
                new Date(value);


            if (
                Number.isNaN(
                    date.getTime()
                )
            ) {

                return String(value);
            }


            return date.toLocaleString();
        };


    // =====================================================
    // RENDER
    // =====================================================

    return (

        <div className="contest-management-page">

            <Navbar />


            <main className="contest-management-main">

                <div className="contest-management-container">


                    {/* =================================================
                        HEADER
                    ================================================= */}

                    <div className="contest-management-header">

                        <div>

                            <span className="contest-management-eyebrow">
                                ADMINISTRATION
                            </span>


                            <h1>
                                Contest Management
                            </h1>


                            <p>
                                Create contests, add coding problems,
                                and manage contest participation.
                            </p>

                        </div>


                        <div className="contest-management-header-actions">

                            <div className="contest-management-counter">

                                <strong>
                                    {contests.length}
                                </strong>

                                <span>
                                    contests
                                </span>

                            </div>


                            <button
                                type="button"
                                className="contest-primary-button"
                                onClick={
                                    openCreateForm
                                }
                            >
                                + Create Contest
                            </button>

                        </div>

                    </div>


                    {/* =================================================
                        CREATE / EDIT CONTEST
                    ================================================= */}

                    {showContestForm && (

                        <section className="contest-builder-card">

                            <div className="contest-builder-header">

                                <div>

                                    <span className="contest-builder-eyebrow">

                                        {
                                            editingContestId !== null
                                                ? "EDIT CONTEST"
                                                : "NEW CONTEST"
                                        }

                                    </span>


                                    <h2>

                                        {
                                            editingContestId !== null
                                                ? "Edit Contest"
                                                : "Create Contest"
                                        }

                                    </h2>


                                    <p>
                                        Add existing problems or create a
                                        completely new coding problem.
                                    </p>

                                </div>


                                <button
                                    type="button"
                                    className="contest-secondary-button"
                                    onClick={
                                        closeContestForm
                                    }
                                >
                                    Close
                                </button>

                            </div>


                            {/* =================================================
                                CONTEST DETAILS
                            ================================================= */}

                            <form
                                onSubmit={
                                    handleSaveContest
                                }
                            >

                                <div className="contest-form-section">

                                    <div className="contest-form-section-title">
                                        Contest Details
                                    </div>


                                    <div className="contest-form-grid">

                                        <label>

                                            <span>
                                                Contest Title *
                                            </span>


                                            <input
                                                type="text"
                                                name="title"
                                                value={
                                                    contest.title
                                                }
                                                onChange={
                                                    handleContestChange
                                                }
                                                placeholder="Enter contest title"
                                            />

                                        </label>


                                        <label className="contest-form-full">

                                            <span>
                                                Description *
                                            </span>


                                            <textarea
                                                name="description"
                                                value={
                                                    contest.description
                                                }
                                                onChange={
                                                    handleContestChange
                                                }
                                                rows="4"
                                                placeholder="Describe the contest..."
                                            />

                                        </label>


                                        <label>

                                            <span>
                                                Start Time *
                                            </span>


                                            <input
                                                type="datetime-local"
                                                name="startTime"
                                                value={
                                                    contest.startTime
                                                }
                                                onChange={
                                                    handleContestChange
                                                }
                                            />

                                        </label>


                                        <label>

                                            <span>
                                                End Time *
                                            </span>


                                            <input
                                                type="datetime-local"
                                                name="endTime"
                                                value={
                                                    contest.endTime
                                                }
                                                onChange={
                                                    handleContestChange
                                                }
                                            />

                                        </label>

                                    </div>

                                </div>


                                {/* =================================================
                                    EXISTING PROBLEMS
                                ================================================= */}

                                <div className="contest-form-section">

                                    <div className="contest-form-section-heading">

                                        <div>

                                            <div className="contest-form-section-title">
                                                Add Existing Problems
                                            </div>


                                            <p>
                                                Select problems already present
                                                in your problem database.
                                            </p>

                                        </div>


                                        <span className="problem-count-badge">

                                            {
                                                contest.problemIds?.length ||
                                                0
                                            }

                                            {" "}

                                            selected

                                        </span>

                                    </div>


                                    {/* MANUAL ID */}

                                    <div className="manual-problem-row">

                                        <input
                                            type="number"
                                            min="1"
                                            value={
                                                manualProblemId
                                            }
                                            onChange={(event) =>
                                                setManualProblemId(
                                                    event.target.value
                                                )
                                            }
                                            placeholder="Enter problem number, e.g. 12"
                                        />


                                        <button
                                            type="button"
                                            className="contest-secondary-button"
                                            onClick={
                                                addProblemById
                                            }
                                        >
                                            + Add Problem #
                                        </button>

                                    </div>


                                    {/* SEARCH */}

                                    <div className="problem-search-box">

                                        <span>
                                            ⌕
                                        </span>


                                        <input
                                            type="text"
                                            value={
                                                problemSearch
                                            }
                                            onChange={(event) =>
                                                setProblemSearch(
                                                    event.target.value
                                                )
                                            }
                                            placeholder="Search existing problems by number, title or topic..."
                                        />

                                    </div>


                                    {/* PROBLEM LIST */}

                                    {problemsLoading ? (

                                        <div className="problem-loading">
                                            Loading problems...
                                        </div>

                                    ) : filteredProblems.length === 0 ? (

                                        <div className="problem-empty">
                                            No existing problems found.
                                        </div>

                                    ) : (

                                        <div className="available-problems">

                                            {
                                                filteredProblems
                                                    .slice(
                                                        0,
                                                        50
                                                    )
                                                    .map(
                                                        (
                                                            problem,
                                                            problemIndex
                                                        ) => {

                                                            const id =
                                                                normalizeId(
                                                                    problem?.id
                                                                );


                                                            if (
                                                                id === null
                                                            ) {
                                                                return null;
                                                            }


                                                            const selected =
                                                                (
                                                                    contest.problemIds ||
                                                                    []
                                                                ).some(
                                                                    (
                                                                        selectedId
                                                                    ) =>
                                                                        Number(
                                                                            selectedId
                                                                        ) ===
                                                                        Number(id)
                                                                );


                                                            return (

                                                                <div
                                                                    key={
                                                                        `available-problem-${id}-${problemIndex}`
                                                                    }
                                                                    className={
                                                                        `available-problem ${
                                                                            selected
                                                                                ? "selected"
                                                                                : ""
                                                                        }`
                                                                    }
                                                                >

                                                                    <div className="available-problem-number">
                                                                        #{id}
                                                                    </div>


                                                                    <div className="available-problem-info">

                                                                        <strong>
                                                                            {
                                                                                problem?.title ||
                                                                                "Untitled Problem"
                                                                            }
                                                                        </strong>


                                                                        <small>

                                                                            {
                                                                                problem?.difficulty ||
                                                                                "—"
                                                                            }

                                                                            {" • "}

                                                                            {
                                                                                problem?.topic ||
                                                                                "No topic"
                                                                            }

                                                                        </small>

                                                                    </div>


                                                                    <button
                                                                        type="button"
                                                                        className={
                                                                            selected
                                                                                ? "problem-added-button"
                                                                                : "problem-add-button"
                                                                        }
                                                                        disabled={
                                                                            selected
                                                                        }
                                                                        onClick={() =>
                                                                            addProblem(
                                                                                id
                                                                            )
                                                                        }
                                                                    >

                                                                        {
                                                                            selected
                                                                                ? "Added"
                                                                                : "Add"
                                                                        }

                                                                    </button>

                                                                </div>
                                                            );
                                                        }
                                                    )
                                            }

                                        </div>
                                    )}

                                </div>


                                {/* =================================================
                                    SELECTED PROBLEMS
                                ================================================= */}

                                <div className="contest-form-section">

                                    <div className="contest-form-section-heading">

                                        <div>

                                            <div className="contest-form-section-title">
                                                Contest Problems
                                            </div>


                                            <p>
                                                The order below becomes the
                                                contest problem order.
                                            </p>

                                        </div>

                                    </div>


                                    {selectedProblems.length === 0 ? (

                                        <div className="selected-problems-empty">
                                            No problems added yet.
                                        </div>

                                    ) : (

                                        <div className="selected-problems-list">

                                            {
                                                selectedProblems.map(
                                                    (
                                                        problem,
                                                        index
                                                    ) => (

                                                        <div
                                                            key={
                                                                `selected-problem-${problem.id}-${index}`
                                                            }
                                                            className="selected-problem-row"
                                                        >

                                                            <div className="selected-problem-order">
                                                                {index + 1}
                                                            </div>


                                                            <div className="selected-problem-info">

                                                                <strong>
                                                                    #{problem.id}
                                                                    {" "}
                                                                    {
                                                                        problem.title
                                                                    }
                                                                </strong>


                                                                <small>

                                                                    {
                                                                        problem.difficulty ||
                                                                        "—"
                                                                    }

                                                                    {" • "}

                                                                    {
                                                                        problem.topic ||
                                                                        "No topic"
                                                                    }

                                                                </small>

                                                            </div>


                                                            <div className="selected-problem-actions">

                                                                <button
                                                                    type="button"
                                                                    onClick={() =>
                                                                        moveProblemUp(
                                                                            index
                                                                        )
                                                                    }
                                                                    disabled={
                                                                        index ===
                                                                        0
                                                                    }
                                                                    title="Move up"
                                                                >
                                                                    ↑
                                                                </button>


                                                                <button
                                                                    type="button"
                                                                    onClick={() =>
                                                                        moveProblemDown(
                                                                            index
                                                                        )
                                                                    }
                                                                    disabled={
                                                                        index ===
                                                                        selectedProblems.length - 1
                                                                    }
                                                                    title="Move down"
                                                                >
                                                                    ↓
                                                                </button>


                                                                <button
                                                                    type="button"
                                                                    className="remove-problem-button"
                                                                    onClick={() =>
                                                                        removeProblem(
                                                                            problem.id
                                                                        )
                                                                    }
                                                                    title="Remove"
                                                                >
                                                                    ×
                                                                </button>

                                                            </div>

                                                        </div>

                                                    )
                                                )
                                            }

                                        </div>

                                    )}

                                </div>


                                {/* =================================================
                                    CREATE NEW PROBLEM
                                ================================================= */}

                                <div className="contest-form-section">

                                    <div className="contest-form-section-heading">

                                        <div>

                                            <div className="contest-form-section-title">
                                                Create New Coding Problem
                                            </div>


                                            <p>
                                                You can create a completely
                                                new problem and add it directly
                                                to this contest.
                                            </p>

                                        </div>


                                        <button
                                            type="button"
                                            className="contest-secondary-button"
                                            onClick={() =>
                                                setShowNewProblemForm(
                                                    (value) =>
                                                        !value
                                                )
                                            }
                                        >

                                            {
                                                showNewProblemForm
                                                    ? "Hide Problem Form"
                                                    : "+ Create New Problem"
                                            }

                                        </button>

                                    </div>


                                    {showNewProblemForm && (

                                        <div className="new-problem-builder">

                                            {/* BASIC */}

                                            <div className="new-problem-subtitle">
                                                Problem Information
                                            </div>


                                            <div className="contest-form-grid">

                                                <label>

                                                    <span>
                                                        Problem Title *
                                                    </span>


                                                    <input
                                                        type="text"
                                                        name="title"
                                                        value={
                                                            newProblem.title
                                                        }
                                                        onChange={
                                                            handleNewProblemChange
                                                        }
                                                        placeholder="e.g. Sum of Two Numbers"
                                                    />

                                                </label>


                                                <label>

                                                    <span>
                                                        Difficulty *
                                                    </span>


                                                    <select
                                                        name="difficulty"
                                                        value={
                                                            newProblem.difficulty
                                                        }
                                                        onChange={
                                                            handleNewProblemChange
                                                        }
                                                    >

                                                        <option value="EASY">
                                                            Easy
                                                        </option>

                                                        <option value="MEDIUM">
                                                            Medium
                                                        </option>

                                                        <option value="HARD">
                                                            Hard
                                                        </option>

                                                    </select>

                                                </label>


                                                <label>

                                                    <span>
                                                        Topic *
                                                    </span>


                                                    <input
                                                        type="text"
                                                        name="topic"
                                                        value={
                                                            newProblem.topic
                                                        }
                                                        onChange={
                                                            handleNewProblemChange
                                                        }
                                                        placeholder="Arrays"
                                                    />

                                                </label>


                                                <label>

                                                    <span>
                                                        Tags *
                                                    </span>


                                                    <input
                                                        type="text"
                                                        name="tags"
                                                        value={
                                                            newProblem.tags
                                                        }
                                                        onChange={
                                                            handleNewProblemChange
                                                        }
                                                        placeholder="array, hashmap, two-sum"
                                                    />

                                                </label>


                                                <label className="contest-form-full">

                                                    <span>
                                                        Description *
                                                    </span>


                                                    <textarea
                                                        name="description"
                                                        value={
                                                            newProblem.description
                                                        }
                                                        onChange={
                                                            handleNewProblemChange
                                                        }
                                                        rows="6"
                                                        placeholder="Write the complete coding problem description..."
                                                    />

                                                </label>


                                                <label>

                                                    <span>
                                                        Approach *
                                                    </span>


                                                    <textarea
                                                        name="approach"
                                                        value={
                                                            newProblem.approach
                                                        }
                                                        onChange={
                                                            handleNewProblemChange
                                                        }
                                                        rows="4"
                                                        placeholder="Explain the expected approach..."
                                                    />

                                                </label>


                                                <label>

                                                    <span>
                                                        Constraints *
                                                    </span>


                                                    <textarea
                                                        name="constraints"
                                                        value={
                                                            newProblem.constraints
                                                        }
                                                        onChange={
                                                            handleNewProblemChange
                                                        }
                                                        rows="4"
                                                        placeholder="1 <= n <= 100000"
                                                    />

                                                </label>


                                                <label>

                                                    <span>
                                                        Input Format *
                                                    </span>


                                                    <textarea
                                                        name="inputFormat"
                                                        value={
                                                            newProblem.inputFormat
                                                        }
                                                        onChange={
                                                            handleNewProblemChange
                                                        }
                                                        rows="4"
                                                        placeholder="Describe input format..."
                                                    />

                                                </label>


                                                <label>

                                                    <span>
                                                        Output Format *
                                                    </span>


                                                    <textarea
                                                        name="outputFormat"
                                                        value={
                                                            newProblem.outputFormat
                                                        }
                                                        onChange={
                                                            handleNewProblemChange
                                                        }
                                                        rows="4"
                                                        placeholder="Describe output format..."
                                                    />

                                                </label>


                                                <label>

                                                    <span>
                                                        Sample Input *
                                                    </span>


                                                    <textarea
                                                        name="sampleInput"
                                                        value={
                                                            newProblem.sampleInput
                                                        }
                                                        onChange={
                                                            handleNewProblemChange
                                                        }
                                                        rows="4"
                                                    />

                                                </label>


                                                <label>

                                                    <span>
                                                        Sample Output *
                                                    </span>


                                                    <textarea
                                                        name="sampleOutput"
                                                        value={
                                                            newProblem.sampleOutput
                                                        }
                                                        onChange={
                                                            handleNewProblemChange
                                                        }
                                                        rows="4"
                                                    />

                                                </label>

                                            </div>


                                            {/* STARTER CODE */}

                                            <div className="new-problem-subtitle">
                                                Starter Code
                                            </div>


                                            <div className="starter-code-grid">

                                                <label>

                                                    <span>
                                                        Java
                                                    </span>


                                                    <textarea
                                                        name="javaStarterCode"
                                                        value={
                                                            newProblem.javaStarterCode
                                                        }
                                                        onChange={
                                                            handleNewProblemChange
                                                        }
                                                        rows="8"
                                                        placeholder="Java starter code..."
                                                    />

                                                </label>


                                                <label>

                                                    <span>
                                                        Python
                                                    </span>


                                                    <textarea
                                                        name="pythonStarterCode"
                                                        value={
                                                            newProblem.pythonStarterCode
                                                        }
                                                        onChange={
                                                            handleNewProblemChange
                                                        }
                                                        rows="8"
                                                        placeholder="Python starter code..."
                                                    />

                                                </label>


                                                <label>

                                                    <span>
                                                        C++
                                                    </span>


                                                    <textarea
                                                        name="cppStarterCode"
                                                        value={
                                                            newProblem.cppStarterCode
                                                        }
                                                        onChange={
                                                            handleNewProblemChange
                                                        }
                                                        rows="8"
                                                        placeholder="C++ starter code..."
                                                    />

                                                </label>


                                                <label>

                                                    <span>
                                                        JavaScript
                                                    </span>


                                                    <textarea
                                                        name="javascriptStarterCode"
                                                        value={
                                                            newProblem.javascriptStarterCode
                                                        }
                                                        onChange={
                                                            handleNewProblemChange
                                                        }
                                                        rows="8"
                                                        placeholder="JavaScript starter code..."
                                                    />

                                                </label>

                                            </div>


                                            {/* HINT / EDITORIAL */}

                                            <div className="new-problem-subtitle">
                                                Hint & Editorial
                                            </div>


                                            <div className="contest-form-grid">

                                                <label className="contest-form-full">

                                                    <span>
                                                        Hints
                                                    </span>


                                                    <textarea
                                                        name="hints"
                                                        value={
                                                            newProblem.hints
                                                        }
                                                        onChange={
                                                            handleNewProblemChange
                                                        }
                                                        rows="4"
                                                        placeholder="Optional hints..."
                                                    />

                                                </label>


                                                <label className="contest-form-full">

                                                    <span>
                                                        Editorial
                                                    </span>


                                                    <textarea
                                                        name="editorial"
                                                        value={
                                                            newProblem.editorial
                                                        }
                                                        onChange={
                                                            handleNewProblemChange
                                                        }
                                                        rows="5"
                                                        placeholder="Optional editorial..."
                                                    />

                                                </label>


                                                <label>

                                                    <span>
                                                        Editorial Unlock Attempts
                                                    </span>


                                                    <input
                                                        type="number"
                                                        min="1"
                                                        name="editorialUnlockAttempts"
                                                        value={
                                                            newProblem.editorialUnlockAttempts
                                                        }
                                                        onChange={
                                                            handleNewProblemChange
                                                        }
                                                    />

                                                </label>

                                            </div>


                                            {/* TEST CASES */}

                                            <div className="new-problem-subtitle problem-testcases-heading">

                                                <span>
                                                    Test Cases
                                                </span>


                                                <button
                                                    type="button"
                                                    className="contest-secondary-button"
                                                    onClick={
                                                        addTestCase
                                                    }
                                                >
                                                    + Add Test Case
                                                </button>

                                            </div>


                                            <div className="new-problem-testcases">

                                                {
                                                    newProblem.testCases.map(
                                                        (
                                                            testCase,
                                                            index
                                                        ) => (

                                                            <div
                                                                key={
                                                                    `new-testcase-${index}`
                                                                }
                                                                className="new-testcase-card"
                                                            >

                                                                <div className="new-testcase-header">

                                                                    <strong>
                                                                        Test Case #
                                                                        {index + 1}
                                                                    </strong>


                                                                    {
                                                                        newProblem.testCases.length > 1 && (

                                                                            <button
                                                                                type="button"
                                                                                className="testcase-remove-button"
                                                                                onClick={() =>
                                                                                    removeTestCase(
                                                                                        index
                                                                                    )
                                                                                }
                                                                            >
                                                                                Remove
                                                                            </button>

                                                                        )
                                                                    }

                                                                </div>


                                                                <div className="testcase-grid">

                                                                    <label>

                                                                        <span>
                                                                            Input *
                                                                        </span>


                                                                        <textarea
                                                                            value={
                                                                                testCase.input
                                                                            }
                                                                            onChange={(event) =>
                                                                                handleTestCaseChange(
                                                                                    index,
                                                                                    "input",
                                                                                    event.target.value
                                                                                )
                                                                            }
                                                                            rows="5"
                                                                        />

                                                                    </label>


                                                                    <label>

                                                                        <span>
                                                                            Expected Output *
                                                                        </span>


                                                                        <textarea
                                                                            value={
                                                                                testCase.expectedOutput
                                                                            }
                                                                            onChange={(event) =>
                                                                                handleTestCaseChange(
                                                                                    index,
                                                                                    "expectedOutput",
                                                                                    event.target.value
                                                                                )
                                                                            }
                                                                            rows="5"
                                                                        />

                                                                    </label>


                                                                    <label>

                                                                        <span>
                                                                            Explanation
                                                                        </span>


                                                                        <textarea
                                                                            value={
                                                                                testCase.explanation
                                                                            }
                                                                            onChange={(event) =>
                                                                                handleTestCaseChange(
                                                                                    index,
                                                                                    "explanation",
                                                                                    event.target.value
                                                                                )
                                                                            }
                                                                            rows="3"
                                                                        />

                                                                    </label>


                                                                    <div className="testcase-small-fields">

                                                                        <label>

                                                                            <span>
                                                                                Time Limit
                                                                            </span>


                                                                            <input
                                                                                type="number"
                                                                                min="1"
                                                                                value={
                                                                                    testCase.timeLimit
                                                                                }
                                                                                onChange={(event) =>
                                                                                    handleTestCaseChange(
                                                                                        index,
                                                                                        "timeLimit",
                                                                                        event.target.value
                                                                                    )
                                                                                }
                                                                            />

                                                                        </label>


                                                                        <label>

                                                                            <span>
                                                                                Memory Limit
                                                                            </span>


                                                                            <input
                                                                                type="number"
                                                                                min="1"
                                                                                value={
                                                                                    testCase.memoryLimit
                                                                                }
                                                                                onChange={(event) =>
                                                                                    handleTestCaseChange(
                                                                                        index,
                                                                                        "memoryLimit",
                                                                                        event.target.value
                                                                                    )
                                                                                }
                                                                            />

                                                                        </label>


                                                                        <label className="testcase-hidden-toggle">

                                                                            <input
                                                                                type="checkbox"
                                                                                checked={
                                                                                    Boolean(
                                                                                        testCase.hidden
                                                                                    )
                                                                                }
                                                                                onChange={(event) =>
                                                                                    handleTestCaseChange(
                                                                                        index,
                                                                                        "hidden",
                                                                                        event.target.checked
                                                                                    )
                                                                                }
                                                                            />


                                                                            <span>
                                                                                Hidden test case
                                                                            </span>

                                                                        </label>

                                                                    </div>

                                                                </div>

                                                            </div>
                                                        )
                                                    )
                                                }

                                            </div>


                                            {/* CREATE NEW PROBLEM */}

                                            <div className="new-problem-actions">

                                                <button
                                                    type="button"
                                                    className="contest-secondary-button"
                                                    onClick={() => {

                                                        setShowNewProblemForm(
                                                            false
                                                        );

                                                        resetNewProblem();

                                                    }}
                                                    disabled={
                                                        creatingProblem
                                                    }
                                                >
                                                    Cancel
                                                </button>


                                                <button
                                                    type="button"
                                                    className="contest-primary-button"
                                                    onClick={
                                                        handleCreateNewProblem
                                                    }
                                                    disabled={
                                                        creatingProblem
                                                    }
                                                >

                                                    {
                                                        creatingProblem
                                                            ? "Creating Problem..."
                                                            : "Create Problem & Add to Contest"
                                                    }

                                                </button>

                                            </div>

                                        </div>

                                    )}

                                </div>


                                {/* =================================================
                                    SAVE CONTEST
                                ================================================= */}

                                <div className="contest-builder-footer">

                                    <div>

                                        <strong>
                                            {
                                                contest.problemIds?.length ||
                                                0
                                            }
                                        </strong>


                                        <span>

                                            problem

                                            {
                                                (
                                                    contest.problemIds?.length ||
                                                    0
                                                ) === 1
                                                    ? ""
                                                    : "s"
                                            }

                                            {" "}
                                            in this contest

                                        </span>

                                    </div>


                                    <div className="contest-footer-actions">

                                        <button
                                            type="button"
                                            className="contest-secondary-button"
                                            onClick={
                                                closeContestForm
                                            }
                                        >
                                            Cancel
                                        </button>


                                        <button
                                            type="submit"
                                            className="contest-primary-button"
                                        >

                                            {
                                                editingContestId !== null
                                                    ? "Update Contest"
                                                    : "Create Contest"
                                            }

                                        </button>

                                    </div>

                                </div>

                            </form>

                        </section>

                    )}


                    {/* =================================================
                        SEARCH
                    ================================================= */}

                    <div className="contest-management-filter">

                        <div className="contest-management-search">

                            <span>
                                ⌕
                            </span>


                            <input
                                type="text"
                                value={
                                    search
                                }
                                onChange={(event) =>
                                    setSearch(
                                        event.target.value
                                    )
                                }
                                placeholder="Search contests..."
                            />

                        </div>

                    </div>


                    {/* =================================================
                        MESSAGES
                    ================================================= */}

                    {message && (

                        <div className="contest-management-alert success">
                            {message}
                        </div>

                    )}


                    {error && (

                        <div className="contest-management-alert error">
                            {error}
                        </div>

                    )}


                    {/* =================================================
                        LOADING
                    ================================================= */}

                    {loading ? (

                        <div className="contest-management-loading">
                            Loading contests...
                        </div>

                    ) : filteredContests.length === 0 ? (

                        <div className="contest-management-empty">

                            <div className="contest-management-empty-icon">
                                🏆
                            </div>


                            <h2>
                                No contests found
                            </h2>


                            <p>
                                Create your first coding contest
                                using the button above.
                            </p>

                        </div>

                    ) : (

                        <div className="contest-management-table">

                            <div className="contest-management-grid header">

                                <span>
                                    ID
                                </span>


                                <span>
                                    Contest
                                </span>


                                <span>
                                    Schedule
                                </span>


                                <span>
                                    Status
                                </span>


                                <span>
                                    Problems
                                </span>


                                <span>
                                    Participants
                                </span>


                                <span>
                                    Actions
                                </span>

                            </div>


                            {
                                filteredContests.map(
                                    (
                                        item,
                                        index
                                    ) => {

                                        /*
                                         * Resolve the contest ID from
                                         * every possible backend shape.
                                         */
                                        const contestId =
                                            getContestId(
                                                item
                                            );


                                        return (

                                            <div
                                                key={
                                                    contestId !== null
                                                        ? `contest-${contestId}`
                                                        : `contest-row-${index}`
                                                }
                                                className="contest-management-grid row"
                                            >

                                                <span className="contest-id">
                                                    #
                                                    {
                                                        contestId ??
                                                        "—"
                                                    }
                                                </span>


                                                <span className="contest-title">

                                                    <strong>
                                                        {
                                                            item?.title ||
                                                            "Untitled Contest"
                                                        }
                                                    </strong>


                                                    {
                                                        item?.description && (

                                                            <small>
                                                                {
                                                                    item.description
                                                                }
                                                            </small>

                                                        )
                                                    }

                                                </span>


                                                <span className="contest-schedule">

                                                    <small>
                                                        Start
                                                    </small>


                                                    <span>
                                                        {
                                                            formatDate(
                                                                item?.startTime
                                                            )
                                                        }
                                                    </span>


                                                    <small>
                                                        End
                                                    </small>


                                                    <span>
                                                        {
                                                            formatDate(
                                                                item?.endTime
                                                            )
                                                        }
                                                    </span>

                                                </span>


                                                <span>

                                                    <span
                                                        className={
                                                            getStatusClass(
                                                                item?.status
                                                            )
                                                        }
                                                    >

                                                        {
                                                            item?.status ||
                                                            "UNKNOWN"
                                                        }

                                                    </span>

                                                </span>


                                                <span className="contest-number">

                                                    {
                                                        item?.problemCount ??
                                                        item?.problems?.length ??
                                                        item?.problemIds?.length ??
                                                        0
                                                    }

                                                </span>


                                                <span className="contest-number">

                                                    {
                                                        item?.participantCount ??
                                                        0
                                                    }

                                                </span>


                                                <span className="contest-actions">

                                                    <button
                                                        type="button"
                                                        className="contest-edit-button"
                                                        onClick={() =>
                                                            openEditForm(
                                                                item
                                                            )
                                                        }
                                                        disabled={
                                                            contestId === null
                                                        }
                                                    >
                                                        Edit
                                                    </button>


                                                    <button
                                                        type="button"
                                                        className="contest-delete-button"
                                                        onClick={() =>
                                                            handleDelete(
                                                                item
                                                            )
                                                        }
                                                        disabled={
                                                            contestId === null
                                                        }
                                                    >
                                                        Delete
                                                    </button>

                                                </span>

                                            </div>

                                        );
                                    }
                                )
                            }

                        </div>

                    )}

                </div>

            </main>

        </div>
    );
}