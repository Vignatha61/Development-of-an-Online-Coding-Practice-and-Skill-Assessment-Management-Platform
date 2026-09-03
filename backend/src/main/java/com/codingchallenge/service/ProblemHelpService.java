package com.codingchallenge.service;

import com.codingchallenge.dto.response.ProblemHelpResponse;

public interface ProblemHelpService {

    ProblemHelpResponse getHelp(Long problemId);

}