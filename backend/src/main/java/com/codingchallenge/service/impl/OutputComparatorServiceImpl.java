package com.codingchallenge.service.impl;


import com.codingchallenge.service.OutputComparatorService;
import org.springframework.stereotype.Service;


@Service
public class OutputComparatorServiceImpl
        implements OutputComparatorService {


    @Override
    public boolean compare(
            String expected,
            String actual) {


        if(expected == null || actual == null){
            return false;
        }


        String e = expected
                .trim()
                .replaceAll("\\s+", " ");


        String a = actual
                .trim()
                .replaceAll("\\s+", " ");


        return e.equals(a);

    }
}