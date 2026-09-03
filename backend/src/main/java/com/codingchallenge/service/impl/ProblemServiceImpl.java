package com.codingchallenge.service.impl;

import com.codingchallenge.dto.request.ProblemRequest;
import com.codingchallenge.dto.request.TestCaseRequest;
import com.codingchallenge.dto.response.ProblemPageResponse;
import com.codingchallenge.dto.response.ProblemResponse;
import com.codingchallenge.dto.response.ProblemSubmissionStats;
import com.codingchallenge.entity.Problem;
import com.codingchallenge.entity.TestCase;
import com.codingchallenge.entity.User;
import com.codingchallenge.enums.Difficulty;
import com.codingchallenge.enums.SubmissionStatus;
import com.codingchallenge.exception.ResourceNotFoundException;
import com.codingchallenge.repository.ProblemRepository;
import com.codingchallenge.repository.SubmissionRepository;
import com.codingchallenge.repository.TestCaseRepository;
import com.codingchallenge.repository.UserRepository;
import com.codingchallenge.service.ProblemService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.*;

@Service
@RequiredArgsConstructor
@Transactional
public class ProblemServiceImpl implements ProblemService {

    private final ProblemRepository problemRepository;

    private final TestCaseRepository testCaseRepository;

    private final SubmissionRepository submissionRepository;

    private final UserRepository userRepository;


    // =========================================================
    // CREATE PROBLEM
    // =========================================================

    @Override
    public ProblemResponse createProblem(
            ProblemRequest request
    ) {

        Problem problem = Problem.builder()
                .title(request.getTitle())
                .description(request.getDescription())
                .difficulty(request.getDifficulty())
                .topic(request.getTopic())
                .tags(request.getTags())
                .approach(request.getApproach())
                .inputFormat(request.getInputFormat())
                .outputFormat(request.getOutputFormat())
                .constraints(request.getConstraints())
                .sampleInput(request.getSampleInput())
                .sampleOutput(request.getSampleOutput())
                .javaStarterCode(request.getJavaStarterCode())
                .pythonStarterCode(request.getPythonStarterCode())
                .cppStarterCode(request.getCppStarterCode())
                .javascriptStarterCode(
                        request.getJavascriptStarterCode()
                )
                .hints(request.getHints())
                .editorial(request.getEditorial())
                .editorialUnlockAttempts(
                        request.getEditorialUnlockAttempts() == null
                                ? 3
                                : request.getEditorialUnlockAttempts()
                )
                .createdAt(LocalDateTime.now())
                .build();

        Problem savedProblem =
                problemRepository.save(problem);


        if (request.getTestCases() != null) {

            for (TestCaseRequest tc :
                    request.getTestCases()) {

                TestCase testCase =
                        TestCase.builder()
                                .problem(savedProblem)
                                .input(tc.getInput())
                                .expectedOutput(
                                        tc.getExpectedOutput()
                                )
                                .hidden(tc.getHidden())
                                .timeLimit(tc.getTimeLimit())
                                .memoryLimit(tc.getMemoryLimit())
                                .explanation(tc.getExplanation())
                                .orderIndex(tc.getOrderIndex())
                                .build();

                testCaseRepository.save(testCase);
            }
        }


        Long currentUserId =
                getCurrentUserId(
                        SecurityContextHolder
                                .getContext()
                                .getAuthentication()
                );

        return convert(
                savedProblem,
                currentUserId
        );
    }


    // =========================================================
    // GET ALL PROBLEMS
    // =========================================================

    @Override
    @Transactional(readOnly = true)
    public List<ProblemResponse> getAllProblems() {

        Long currentUserId =
                getCurrentUserId(
                        SecurityContextHolder
                                .getContext()
                                .getAuthentication()
                );

        return convertList(
                problemRepository.findAll(),
                currentUserId
        );
    }


    // =========================================================
    // GET PROBLEM BY ID
    // =========================================================

    @Override
    @Transactional(readOnly = true)
    public ProblemResponse getProblemById(
            Long id
    ) {

        if (id == null) {
            throw new IllegalArgumentException(
                    "Problem ID is required"
            );
        }

        Problem problem =
                problemRepository
                        .findById(id)
                        .orElseThrow(() ->
                                new ResourceNotFoundException(
                                        "Problem not found with id : "
                                                + id
                                )
                        );

        Long currentUserId =
                getCurrentUserId(
                        SecurityContextHolder
                                .getContext()
                                .getAuthentication()
                );

        return convert(
                problem,
                currentUserId
        );
    }


    // =========================================================
    // UPDATE PROBLEM
    // =========================================================

    @Override
    public ProblemResponse updateProblem(
            Long id,
            ProblemRequest request
    ) {

        Problem problem =
                problemRepository
                        .findById(id)
                        .orElseThrow(() ->
                                new ResourceNotFoundException(
                                        "Problem not found with id : "
                                                + id
                                )
                        );

        problem.setTitle(request.getTitle());
        problem.setDescription(request.getDescription());
        problem.setDifficulty(request.getDifficulty());
        problem.setTopic(request.getTopic());
        problem.setTags(request.getTags());
        problem.setApproach(request.getApproach());
        problem.setInputFormat(request.getInputFormat());
        problem.setOutputFormat(request.getOutputFormat());
        problem.setConstraints(request.getConstraints());
        problem.setSampleInput(request.getSampleInput());
        problem.setSampleOutput(request.getSampleOutput());

        problem.setJavaStarterCode(
                request.getJavaStarterCode()
        );

        problem.setPythonStarterCode(
                request.getPythonStarterCode()
        );

        problem.setCppStarterCode(
                request.getCppStarterCode()
        );

        problem.setJavascriptStarterCode(
                request.getJavascriptStarterCode()
        );

        problem.setHints(
                request.getHints()
        );

        problem.setEditorial(
                request.getEditorial()
        );

        if (request.getEditorialUnlockAttempts() != null) {

            problem.setEditorialUnlockAttempts(
                    request.getEditorialUnlockAttempts()
            );
        }

        Problem savedProblem =
                problemRepository.save(problem);

        Long currentUserId =
                getCurrentUserId(
                        SecurityContextHolder
                                .getContext()
                                .getAuthentication()
                );

        return convert(
                savedProblem,
                currentUserId
        );
    }


    // =========================================================
    // DELETE PROBLEM
    // =========================================================

    @Override
    public void deleteProblem(
            Long id
    ) {

        Problem problem =
                problemRepository
                        .findById(id)
                        .orElseThrow(() ->
                                new ResourceNotFoundException(
                                        "Problem not found with id : "
                                                + id
                                )
                        );

        problemRepository.delete(problem);
    }


    // =========================================================
    // SEARCH
    // =========================================================

    @Override
    @Transactional(readOnly = true)
    public List<ProblemResponse> search(
            String keyword
    ) {

        Long currentUserId =
                getCurrentUserId(
                        SecurityContextHolder
                                .getContext()
                                .getAuthentication()
                );

        if (keyword == null || keyword.isBlank()) {
            return getAllProblems();
        }

        return convertList(
                problemRepository
                        .findByTitleContainingIgnoreCase(
                                keyword.trim()
                        ),
                currentUserId
        );
    }


    // =========================================================
    // FILTER BY DIFFICULTY
    // =========================================================

    @Override
    @Transactional(readOnly = true)
    public List<ProblemResponse> filterByDifficulty(
            String difficulty
    ) {

        Difficulty level =
                parseDifficultyOrNull(difficulty);

        if (level == null) {
            throw new IllegalArgumentException(
                    "Difficulty is required"
            );
        }

        Long currentUserId =
                getCurrentUserId(
                        SecurityContextHolder
                                .getContext()
                                .getAuthentication()
                );

        return convertList(
                problemRepository.findByDifficulty(level),
                currentUserId
        );
    }


    // =========================================================
    // FILTER BY TOPIC
    // =========================================================

    @Override
    @Transactional(readOnly = true)
    public List<ProblemResponse> filterByTopic(
            String topic
    ) {

        if (topic == null || topic.isBlank()) {
            throw new IllegalArgumentException(
                    "Topic is required"
            );
        }

        Long currentUserId =
                getCurrentUserId(
                        SecurityContextHolder
                                .getContext()
                                .getAuthentication()
                );

        return convertList(
                problemRepository
                        .findByTopicContainingIgnoreCase(
                                topic.trim()
                        ),
                currentUserId
        );
    }


    // =========================================================
    // PAGINATED PROBLEM BROWSER
    // =========================================================

    @Override
    @Transactional(readOnly = true)
    public ProblemPageResponse browseProblems(
            String status,
            String difficulty,
            String topic,
            String keyword,
            int page,
            int size,
            String sortBy,
            String sortDirection
    ) {

        // -----------------------------------------------------
        // NORMALIZE PAGE
        // -----------------------------------------------------

        if (page < 0) {
            page = 0;
        }

        if (size <= 0) {
            size = 10;
        }

        // Maximum page size
        if (size > 100) {
            size = 100;
        }


        // -----------------------------------------------------
        // NORMALIZE FILTERS
        // -----------------------------------------------------

        String normalizedStatus =
                normalizeStatus(status);

        String normalizedKeyword =
                normalizeFilter(keyword);

        String normalizedTopic =
                normalizeFilter(topic);

        Difficulty normalizedDifficulty =
                parseDifficultyOrNull(difficulty);


        // -----------------------------------------------------
        // CURRENT USER
        // -----------------------------------------------------

        Long currentUserId =
                getCurrentUserId(
                        SecurityContextHolder
                                .getContext()
                                .getAuthentication()
                );


        // -----------------------------------------------------
        // SORT
        // -----------------------------------------------------

        Sort sort =
                buildBrowserSort(
                        sortBy,
                        sortDirection
                );


        // -----------------------------------------------------
        // PAGE REQUEST
        // -----------------------------------------------------

        Pageable pageable =
                PageRequest.of(
                        page,
                        size,
                        sort
                );


        // -----------------------------------------------------
        // DATABASE PAGINATION
        // -----------------------------------------------------
        //
        // IMPORTANT:
        //
        // Filtering by status happens inside the database query.
        //
        // Therefore:
        //
        // totalElements = correct
        // totalPages    = correct
        // page          = correct
        //
        // No Java-side pagination.
        // -----------------------------------------------------

        Page<Problem> problemPage =
                problemRepository.browseProblems(
                        normalizedKeyword,
                        normalizedDifficulty,
                        normalizedTopic,
                        normalizedStatus,
                        currentUserId,
                        SubmissionStatus.ACCEPTED,
                        pageable
                );


        return buildProblemPageResponse(
                problemPage,
                currentUserId,
                sortBy,
                sortDirection
        );
    }


    // =========================================================
    // BUILD PAGINATED RESPONSE
    // =========================================================

    private ProblemPageResponse buildProblemPageResponse(
            Page<Problem> problemPage,
            Long currentUserId,
            String sortBy,
            String sortDirection
    ) {

        List<Problem> problems =
                problemPage.getContent();


        // -----------------------------------------------------
        // PROBLEM IDS
        // -----------------------------------------------------

        List<Long> problemIds =
                problems.stream()
                        .map(Problem::getId)
                        .filter(Objects::nonNull)
                        .toList();


        // -----------------------------------------------------
        // GLOBAL SUBMISSION STATS
        // -----------------------------------------------------

        Map<Long, ProblemSubmissionStats> statsMap =
                new HashMap<>();


        if (!problemIds.isEmpty()) {

            List<ProblemSubmissionStats> stats =
                    problemRepository
                            .findSubmissionStatsForProblems(
                                    problemIds,
                                    SubmissionStatus.ACCEPTED
                            );

            for (ProblemSubmissionStats stat : stats) {

                if (stat != null
                        && stat.getProblemId() != null) {

                    statsMap.put(
                            stat.getProblemId(),
                            stat
                    );
                }
            }
        }


        // -----------------------------------------------------
        // SOLVED IDS
        // -----------------------------------------------------

        Set<Long> solvedIds =
                new HashSet<>();


        // -----------------------------------------------------
        // ATTEMPTED IDS
        // -----------------------------------------------------

        Set<Long> attemptedIds =
                new HashSet<>();


        if (currentUserId != null
                && !problemIds.isEmpty()) {

            solvedIds.addAll(
                    problemRepository
                            .findSolvedProblemIds(
                                    currentUserId,
                                    problemIds,
                                    SubmissionStatus.ACCEPTED
                            )
            );

            attemptedIds.addAll(
                    submissionRepository
                            .findAttemptedProblemIds(
                                    currentUserId,
                                    problemIds
                            )
            );
        }


        // -----------------------------------------------------
        // RESPONSE CONTENT
        // -----------------------------------------------------

        List<ProblemResponse> content =
                problems.stream()
                        .map(problem ->
                                convertOptimized(
                                        problem,
                                        statsMap.get(
                                                problem.getId()
                                        ),
                                        solvedIds.contains(
                                                problem.getId()
                                        ),
                                        attemptedIds.contains(
                                                problem.getId()
                                        )
                                )
                        )
                        .toList();


        // -----------------------------------------------------
        // RETURN
        // -----------------------------------------------------

        return ProblemPageResponse.builder()
                .content(content)
                .page(problemPage.getNumber())
                .size(problemPage.getSize())
                .totalElements(
                        problemPage.getTotalElements()
                )
                .totalPages(
                        problemPage.getTotalPages()
                )
                .first(
                        problemPage.isFirst()
                )
                .last(
                        problemPage.isLast()
                )
                .empty(
                        problemPage.isEmpty()
                )
                .sortBy(
                        normalizeSortBy(sortBy)
                )
                .sortDirection(
                        normalizeSortDirection(
                                sortDirection
                        )
                )
                .build();
    }


    // =========================================================
    // OPTIMIZED CONVERSION
    // =========================================================

    private ProblemResponse convertOptimized(
            Problem problem,
            ProblemSubmissionStats stats,
            boolean solved,
            boolean attempted
    ) {

        long totalSubmissions = 0L;

        long acceptedSubmissions = 0L;


        if (stats != null) {

            if (stats.getTotalSubmissions() != null) {

                totalSubmissions =
                        stats.getTotalSubmissions();
            }

            if (stats.getAcceptedSubmissions() != null) {

                acceptedSubmissions =
                        stats.getAcceptedSubmissions();
            }
        }


        double acceptanceRate = 0.0;


        if (totalSubmissions > 0) {

            acceptanceRate =
                    acceptedSubmissions
                            * 100.0
                            / totalSubmissions;

            acceptanceRate =
                    roundTwoDecimals(
                            acceptanceRate
                    );
        }


        return buildProblemResponse(
                problem,
                solved,
                attempted,
                totalSubmissions,
                acceptedSubmissions,
                acceptanceRate
        );
    }


    // =========================================================
    // NORMAL CONVERSION
    // =========================================================

    private ProblemResponse convert(
            Problem problem,
            Long currentUserId
    ) {

        boolean solved = false;

        boolean attempted = false;


        if (currentUserId != null) {

            solved =
                    submissionRepository
                            .existsByUserIdAndProblemIdAndStatus(
                                    currentUserId,
                                    problem.getId(),
                                    SubmissionStatus.ACCEPTED
                            );

            attempted =
                    !submissionRepository
                            .findByUserIdAndProblemId(
                                    currentUserId,
                                    problem.getId()
                            )
                            .isEmpty();
        }


        long totalSubmissions =
                submissionRepository
                        .countByProblemId(
                                problem.getId()
                        );


        long acceptedSubmissions =
                submissionRepository
                        .countByProblemIdAndStatus(
                                problem.getId(),
                                SubmissionStatus.ACCEPTED
                        );


        double acceptanceRate = 0.0;


        if (totalSubmissions > 0) {

            acceptanceRate =
                    acceptedSubmissions
                            * 100.0
                            / totalSubmissions;

            acceptanceRate =
                    roundTwoDecimals(
                            acceptanceRate
                    );
        }


        return buildProblemResponse(
                problem,
                solved,
                attempted,
                totalSubmissions,
                acceptedSubmissions,
                acceptanceRate
        );
    }


    // =========================================================
    // BATCH CONVERSION
    // =========================================================

    private List<ProblemResponse> convertList(
            List<Problem> problems,
            Long currentUserId
    ) {

        if (problems == null
                || problems.isEmpty()) {

            return List.of();
        }


        List<Long> problemIds =
                problems.stream()
                        .map(Problem::getId)
                        .filter(Objects::nonNull)
                        .toList();


        Map<Long, ProblemSubmissionStats> statsMap =
                new HashMap<>();


        if (!problemIds.isEmpty()) {

            List<ProblemSubmissionStats> stats =
                    problemRepository
                            .findSubmissionStatsForProblems(
                                    problemIds,
                                    SubmissionStatus.ACCEPTED
                            );

            for (ProblemSubmissionStats stat : stats) {

                if (stat != null
                        && stat.getProblemId() != null) {

                    statsMap.put(
                            stat.getProblemId(),
                            stat
                    );
                }
            }
        }


        Set<Long> solvedIds =
                new HashSet<>();

        Set<Long> attemptedIds =
                new HashSet<>();


        if (currentUserId != null
                && !problemIds.isEmpty()) {

            solvedIds.addAll(
                    problemRepository
                            .findSolvedProblemIds(
                                    currentUserId,
                                    problemIds,
                                    SubmissionStatus.ACCEPTED
                            )
            );

            attemptedIds.addAll(
                    submissionRepository
                            .findAttemptedProblemIds(
                                    currentUserId,
                                    problemIds
                            )
            );
        }


        return problems.stream()
                .map(problem ->
                        convertOptimized(
                                problem,
                                statsMap.get(
                                        problem.getId()
                                ),
                                solvedIds.contains(
                                        problem.getId()
                                ),
                                attemptedIds.contains(
                                        problem.getId()
                                )
                        )
                )
                .toList();
    }


    // =========================================================
    // BUILD PROBLEM RESPONSE
    // =========================================================

    private ProblemResponse buildProblemResponse(
            Problem problem,
            boolean solved,
            boolean attempted,
            long totalSubmissions,
            long acceptedSubmissions,
            double acceptanceRate
    ) {

        return ProblemResponse.builder()
                .id(problem.getId())
                .title(problem.getTitle())
                .description(problem.getDescription())
                .difficulty(problem.getDifficulty())
                .topic(problem.getTopic())
                .tags(problem.getTags())
                .approach(problem.getApproach())
                .inputFormat(problem.getInputFormat())
                .outputFormat(problem.getOutputFormat())
                .constraints(problem.getConstraints())
                .sampleInput(problem.getSampleInput())
                .sampleOutput(problem.getSampleOutput())
                .javaStarterCode(
                        problem.getJavaStarterCode()
                )
                .pythonStarterCode(
                        problem.getPythonStarterCode()
                )
                .cppStarterCode(
                        problem.getCppStarterCode()
                )
                .javascriptStarterCode(
                        problem.getJavascriptStarterCode()
                )
                .hints(problem.getHints())
                .editorial(problem.getEditorial())
                .editorialUnlockAttempts(
                        problem.getEditorialUnlockAttempts()
                )
                .solved(solved)
                .attempted(attempted)
                .totalSubmissions(
                        safeInt(totalSubmissions)
                )
                .acceptedSubmissions(
                        safeInt(acceptedSubmissions)
                )
                .acceptanceRate(
                        acceptanceRate
                )
                .build();
    }


    // =========================================================
    // DIFFICULTY PARSER
    // =========================================================

    private Difficulty parseDifficultyOrNull(
            String difficulty
    ) {

        if (difficulty == null
                || difficulty.isBlank()
                || difficulty.equalsIgnoreCase("all")) {

            return null;
        }


        try {

            return Difficulty.valueOf(
                    difficulty
                            .trim()
                            .toUpperCase()
            );

        } catch (Exception e) {

            throw new IllegalArgumentException(
                    "Invalid difficulty : "
                            + difficulty
            );
        }
    }


    // =========================================================
    // SORT BUILDER
    // =========================================================

    private Sort buildBrowserSort(
            String sortBy,
            String sortDirection
    ) {

        String normalizedSort =
                normalizeSortBy(sortBy);


        Sort.Direction direction =
                "desc".equalsIgnoreCase(
                        sortDirection
                )
                        ? Sort.Direction.DESC
                        : Sort.Direction.ASC;


        Sort primarySort;


        switch (normalizedSort) {

            case "newest":

                primarySort =
                        Sort.by(
                                Sort.Direction.DESC,
                                "createdAt"
                        );

                break;


            case "oldest":

                primarySort =
                        Sort.by(
                                Sort.Direction.ASC,
                                "createdAt"
                        );

                break;


            case "titleAsc":

                primarySort =
                        Sort.by(
                                Sort.Direction.ASC,
                                "title"
                        );

                break;


            case "titleDesc":

                primarySort =
                        Sort.by(
                                Sort.Direction.DESC,
                                "title"
                        );

                break;


            case "difficultyAsc":

                primarySort =
                        Sort.by(
                                Sort.Direction.ASC,
                                "difficulty"
                        );

                break;


            case "difficultyDesc":

                primarySort =
                        Sort.by(
                                Sort.Direction.DESC,
                                "difficulty"
                        );

                break;


            default:

                primarySort =
                        Sort.by(
                                direction,
                                "createdAt"
                        );
        }


        // -----------------------------------------------------
        // ID IS A TIE-BREAKER.
        //
        // This makes pagination stable when two problems have
        // exactly the same title/date/difficulty.
        // -----------------------------------------------------

        return primarySort.and(
                Sort.by(
                        Sort.Direction.ASC,
                        "id"
                )
        );
    }


    // =========================================================
    // SORT NORMALIZATION
    // =========================================================

    private String normalizeSortBy(
            String sortBy
    ) {

        if (sortBy == null
                || sortBy.isBlank()) {

            return "newest";
        }


        return switch (
                sortBy.trim()
                ) {

            case "newest" ->
                    "newest";

            case "oldest" ->
                    "oldest";

            case "titleAsc" ->
                    "titleAsc";

            case "titleDesc" ->
                    "titleDesc";

            case "difficultyAsc" ->
                    "difficultyAsc";

            case "difficultyDesc" ->
                    "difficultyDesc";

            default ->
                    "newest";
        };
    }


    // =========================================================
    // SORT DIRECTION
    // =========================================================

    private String normalizeSortDirection(
            String direction
    ) {

        if ("desc".equalsIgnoreCase(direction)) {
            return "desc";
        }

        return "asc";
    }


    // =========================================================
    // STATUS NORMALIZATION
    // =========================================================

    private String normalizeStatus(
            String status
    ) {

        if (status == null
                || status.isBlank()) {

            return "ALL";
        }


        String normalized =
                status.trim().toUpperCase();


        return switch (normalized) {

            case "ALL",
                 "SOLVED",
                 "UNSOLVED",
                 "ATTEMPTED",
                 "UNATTEMPTED" ->
                    normalized;

            default ->
                    throw new IllegalArgumentException(
                            "Invalid problem status : "
                                    + status
                    );
        };
    }


    // =========================================================
    // FILTER NORMALIZATION
    // =========================================================

    private String normalizeFilter(
            String value
    ) {

        if (value == null
                || value.isBlank()) {

            return null;
        }

        return value.trim();
    }


    // =========================================================
    // CURRENT USER ID
    // =========================================================

    private Long getCurrentUserId(
            Authentication authentication
    ) {

        if (authentication == null
                || !authentication.isAuthenticated()
                || authentication.getName() == null
                || authentication.getName().isBlank()) {

            return null;
        }


        String usernameOrEmail =
                authentication.getName();


        return userRepository
                .findByEmail(usernameOrEmail)
                .map(User::getId)
                .orElseGet(() ->
                        userRepository
                                .findByUsername(
                                        usernameOrEmail
                                )
                                .map(User::getId)
                                .orElse(null)
                );
    }


    // =========================================================
    // SAFE INTEGER
    // =========================================================

    private int safeInt(
            long value
    ) {

        if (value > Integer.MAX_VALUE) {
            return Integer.MAX_VALUE;
        }

        if (value < Integer.MIN_VALUE) {
            return Integer.MIN_VALUE;
        }

        return (int) value;
    }


    // =========================================================
    // ROUND
    // =========================================================

    private double roundTwoDecimals(
            double value
    ) {

        return Math.round(
                value * 100.0
        ) / 100.0;
    }
}