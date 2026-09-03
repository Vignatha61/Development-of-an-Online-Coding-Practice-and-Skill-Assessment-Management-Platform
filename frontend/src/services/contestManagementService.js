import axios from "axios";


// =========================================================
// API URLS
// =========================================================

const CONTEST_API_URL =
    "http://localhost:8080/api/admin/contest-management";

const PROBLEM_API_URL =
    "http://localhost:8080/api/problems";


// =========================================================
// AUTH CONFIG
// =========================================================

const authConfig = () => {

    const token =
        localStorage.getItem("token") ||
        localStorage.getItem("accessToken") ||
        localStorage.getItem("jwt");

    const config = {
        headers: {
            "Content-Type": "application/json",
        },
    };

    if (token) {
        config.headers.Authorization =
            `Bearer ${token}`;
    }

    return config;
};


// =========================================================
// NORMALIZE ID
// =========================================================

const normalizeId = (id) => {

    if (
        id === null ||
        id === undefined ||
        id === ""
    ) {
        return null;
    }

    const numericId =
        Number(id);

    if (
        !Number.isInteger(numericId) ||
        numericId <= 0
    ) {
        return null;
    }

    return numericId;
};


// =========================================================
// EXTRACT CONTEST ID
// =========================================================
//
// Supports:
//
// item.id
// item.contestId
// item.contest?.id
// item.contest?.contestId
//
// This prevents DELETE from failing simply because
// the backend uses a different property name.
// =========================================================

export const getContestId = (contest) => {

    if (
        contest === null ||
        contest === undefined
    ) {
        return null;
    }


    // If a raw number/string was supplied
    const directId =
        normalizeId(contest);

    if (directId !== null) {
        return directId;
    }


    // Normal object
    if (
        typeof contest === "object"
    ) {

        const possibleIds = [

            contest.id,

            contest.contestId,

            contest.contestID,

            contest.contest_id,

            contest.contest?.id,

            contest.contest?.contestId,

            contest.data?.id,

            contest.data?.contestId,

        ];


        for (
            const possibleId
            of possibleIds
        ) {

            const normalized =
                normalizeId(
                    possibleId
                );

            if (
                normalized !== null
            ) {
                return normalized;
            }
        }
    }


    return null;
};


// =========================================================
// VALIDATE CONTEST ID
// =========================================================

const validateContestId = (contest) => {

    const contestId =
        getContestId(contest);

    if (
        contestId === null
    ) {

        throw new Error(
            "Contest ID is required."
        );
    }

    return contestId;
};


// =========================================================
// NORMALIZE CONTEST PAYLOAD
// =========================================================
//
// Backend accepts:
//
// title
// description
// startTime
// endTime
// existingProblemIds
// newProblems
//
// Frontend may provide:
//
// problemIds
//
// Therefore problemIds are converted to
// existingProblemIds here.
// =========================================================

const normalizeContestPayload = (
    contest
) => {

    if (
        !contest ||
        typeof contest !== "object"
    ) {

        throw new Error(
            "Contest data is required."
        );
    }


    // -----------------------------------------------------
    // Existing problem IDs
    // -----------------------------------------------------

    let existingProblemIds = [];


    if (
        Array.isArray(
            contest.existingProblemIds
        )
    ) {

        existingProblemIds =
            contest.existingProblemIds
                .map(
                    normalizeId
                )
                .filter(
                    (id) =>
                        id !== null
                );

    } else if (
        Array.isArray(
            contest.problemIds
        )
    ) {

        existingProblemIds =
            contest.problemIds
                .map(
                    normalizeId
                )
                .filter(
                    (id) =>
                        id !== null
                );
    }


    // -----------------------------------------------------
    // New problems
    // -----------------------------------------------------

    const newProblems =
        Array.isArray(
            contest.newProblems
        )
            ? contest.newProblems
                .filter(
                    (problem) =>
                        problem &&
                        typeof problem === "object"
                )
            : [];


    // -----------------------------------------------------
    // Return normalized payload
    // -----------------------------------------------------

    return {

        title:
            typeof contest.title === "string"
                ? contest.title.trim()
                : "",

        description:
            typeof contest.description === "string"
                ? contest.description
                : "",

        startTime:
            contest.startTime ??
            null,

        endTime:
            contest.endTime ??
            null,

        existingProblemIds,

        newProblems,
    };
};


// =========================================================
// GET ALL CONTESTS
// =========================================================

export const getManagedContests = () => {

    return axios.get(
        CONTEST_API_URL,
        authConfig()
    );
};


// =========================================================
// GET ONE CONTEST
// =========================================================

export const getManagedContestById = (
    contest
) => {

    const contestId =
        validateContestId(
            contest
        );

    return axios.get(
        `${CONTEST_API_URL}/${contestId}`,
        authConfig()
    );
};


// =========================================================
// CREATE CONTEST
// =========================================================

export const createManagedContest = (
    contest
) => {

    try {

        const payload =
            normalizeContestPayload(
                contest
            );

        return axios.post(
            CONTEST_API_URL,
            payload,
            authConfig()
        );

    } catch (error) {

        return Promise.reject(
            error
        );
    }
};


// =========================================================
// UPDATE CONTEST
// =========================================================

export const updateManagedContest = (
    contest,
    contestData
) => {

    try {

        const contestId =
            validateContestId(
                contest
            );

        const payload =
            normalizeContestPayload(
                contestData
            );

        return axios.put(
            `${CONTEST_API_URL}/${contestId}`,
            payload,
            authConfig()
        );

    } catch (error) {

        return Promise.reject(
            error
        );
    }
};


// =========================================================
// DELETE CONTEST
// =========================================================
//
// IMPORTANT:
//
// This function accepts either:
//
// deleteManagedContest(item)
//
// OR
//
// deleteManagedContest(item.id)
//
// OR
//
// deleteManagedContest(item.contestId)
//
// Therefore the frontend does not depend on
// one specific backend property name.
// =========================================================

export const deleteManagedContest = (
    contest
) => {

    try {

        const contestId =
            validateContestId(
                contest
            );


        console.log(
            "Deleting contest:",
            contest
        );

        console.log(
            "Resolved contest ID:",
            contestId
        );


        return axios.delete(
            `${CONTEST_API_URL}/${contestId}`,
            authConfig()
        );

    } catch (error) {

        return Promise.reject(
            error
        );
    }
};


// =========================================================
// GET ALL PROBLEMS
// =========================================================

export const getManagedProblems = () => {

    return axios.get(
        PROBLEM_API_URL,
        authConfig()
    );
};


// =========================================================
// GET ONE PROBLEM
// =========================================================

export const getManagedProblemById = (
    id
) => {

    const problemId =
        normalizeId(id);

    if (
        problemId === null
    ) {

        throw new Error(
            "Problem ID is required."
        );
    }

    return axios.get(
        `${PROBLEM_API_URL}/${problemId}`,
        authConfig()
    );
};


// =========================================================
// CREATE PROBLEM
// =========================================================

export const createManagedProblem = (
    problem
) => {

    if (
        !problem ||
        typeof problem !== "object"
    ) {

        return Promise.reject(
            new Error(
                "Problem data is required."
            )
        );
    }

    return axios.post(
        PROBLEM_API_URL,
        problem,
        authConfig()
    );
};


// =========================================================
// UPDATE PROBLEM
// =========================================================

export const updateManagedProblem = (
    id,
    problem
) => {

    const problemId =
        normalizeId(id);

    if (
        problemId === null
    ) {

        return Promise.reject(
            new Error(
                "Problem ID is required."
            )
        );
    }

    if (
        !problem ||
        typeof problem !== "object"
    ) {

        return Promise.reject(
            new Error(
                "Problem data is required."
            )
        );
    }

    return axios.put(
        `${PROBLEM_API_URL}/${problemId}`,
        problem,
        authConfig()
    );
};


// =========================================================
// DELETE PROBLEM
// =========================================================

export const deleteManagedProblem = (
    id
) => {

    const problemId =
        normalizeId(id);

    if (
        problemId === null
    ) {

        return Promise.reject(
            new Error(
                "Problem ID is required."
            )
        );
    }

    return axios.delete(
        `${PROBLEM_API_URL}/${problemId}`,
        authConfig()
    );
};