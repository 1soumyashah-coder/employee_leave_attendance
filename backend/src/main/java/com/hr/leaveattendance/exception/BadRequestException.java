package com.hr.leaveattendance.exception;

/** Thrown for invalid input that cannot be caught by annotations, e.g. toDate before fromDate (HTTP 400). */
public class BadRequestException extends RuntimeException {

    public BadRequestException(String message) {
        super(message);
    }
}
