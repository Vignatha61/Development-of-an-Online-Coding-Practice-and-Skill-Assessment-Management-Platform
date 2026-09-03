package com.codingchallenge.service.impl;

import com.codingchallenge.entity.Problem;
import com.codingchallenge.entity.Submission;
import com.codingchallenge.entity.TestCase;
import com.codingchallenge.enums.SubmissionStatus;
import com.codingchallenge.repository.SubmissionRepository;
import com.codingchallenge.repository.SubmissionResultRepository;
import com.codingchallenge.repository.TestCaseRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class CodeExecutionServiceImplTest {

    @Mock
    private SubmissionRepository submissionRepository;

    @Mock
    private TestCaseRepository testCaseRepository;

    @Mock
    private SubmissionResultRepository submissionResultRepository;

    private CodeExecutionServiceImpl codeExecutionService;

    @BeforeEach
    void setUp() {

        codeExecutionService = new CodeExecutionServiceImpl(
                submissionRepository,
                testCaseRepository,
                submissionResultRepository
        );
    }

    // ============================================================
    // HELPER METHOD
    // ============================================================

    private Submission createSubmission(
            String language,
            String sourceCode
    ) {

        Problem problem = Problem.builder()
                .id(2L)
                .title("Palindrome Number")
                .build();

        return Submission.builder()
                .id(1L)
                .sourceCode(sourceCode)
                .language(language)
                .status(SubmissionStatus.PENDING)
                .executionTime(0L)
                .memoryUsed(0L)
                .problem(problem)
                .build();
    }


    // ============================================================
    // TEST 1 - VALID JAVA CODE
    // ============================================================

    @Test
    void validCodeShouldBeAccepted() {

        Submission submission = createSubmission(
                "JAVA",
                """
                public class Main {
                    public static void main(String[] args) {
                        System.out.println(true);
                    }
                }
                """
        );

        TestCase testCase = TestCase.builder()
                .id(1L)
                .input("")
                .expectedOutput("true")
                .build();

        when(testCaseRepository.findByProblemId(2L))
                .thenReturn(List.of(testCase));

        codeExecutionService.executeSubmission(submission);

        assertEquals(
                SubmissionStatus.ACCEPTED,
                submission.getStatus()
        );
    }


    // ============================================================
    // TEST 2 - INFINITE LOOP
    // ============================================================

    @Test
    void infiniteLoopShouldCauseTimeLimitExceeded() {

        Submission submission = createSubmission(
                "JAVA",
                """
                public class Main {
                    public static void main(String[] args) {
                        while (true) {
                        }
                    }
                }
                """
        );

        TestCase testCase = TestCase.builder()
                .id(2L)
                .input("")
                .expectedOutput("")
                .build();

        when(testCaseRepository.findByProblemId(2L))
                .thenReturn(List.of(testCase));

        codeExecutionService.executeSubmission(submission);

        assertEquals(
                SubmissionStatus.TIME_LIMIT_EXCEEDED,
                submission.getStatus()
        );
    }


    // ============================================================
    // TEST 3 - MEMORY LIMIT
    // ============================================================

    @Test
    void excessiveMemoryUsageShouldCauseMemoryLimitExceeded() {

        Submission submission = createSubmission(
                "JAVA",
                """
                import java.util.ArrayList;
                import java.util.List;

                public class Main {

                    public static void main(String[] args) {

                        List<byte[]> memory = new ArrayList<>();

                        while (true) {
                            memory.add(new byte[1024 * 1024]);
                        }
                    }
                }
                """
        );

        TestCase testCase = TestCase.builder()
                .id(3L)
                .input("")
                .expectedOutput("")
                .build();

        when(testCaseRepository.findByProblemId(2L))
                .thenReturn(List.of(testCase));

        codeExecutionService.executeSubmission(submission);

        assertEquals(
                SubmissionStatus.MEMORY_LIMIT_EXCEEDED,
                submission.getStatus()
        );
    }


    // ============================================================
    // TEST 4 - NETWORK ISOLATION
    // ============================================================

    @Test
    void networkAccessShouldBeBlockedByDockerSandbox() {

        Submission submission = createSubmission(
                "JAVA",
                """
                import java.net.HttpURLConnection;
                import java.net.URL;

                public class Main {

                    public static void main(String[] args) throws Exception {

                        URL url = new URL("http://example.com");

                        HttpURLConnection connection =
                                (HttpURLConnection) url.openConnection();

                        connection.connect();

                        System.out.println(
                                connection.getResponseCode()
                        );
                    }
                }
                """
        );

        TestCase testCase = TestCase.builder()
                .id(4L)
                .input("")
                .expectedOutput("200")
                .build();

        when(testCaseRepository.findByProblemId(2L))
                .thenReturn(List.of(testCase));

        codeExecutionService.executeSubmission(submission);

        /*
         * Docker is started with:
         *
         * --network none
         *
         * Therefore the submitted program cannot access
         * the internet.
         *
         * The program should therefore fail at runtime.
         */
        assertEquals(
                SubmissionStatus.RUNTIME_ERROR,
                submission.getStatus()
        );
    }
}