package com.hr.leaveattendance.exception;

/** Thrown when a business rule is violated, e.g. overlapping leave or duplicate attendance (HTTP 409). */
public class BusinessRuleException extends RuntimeException {

    public BusinessRuleException(String message) {
        super(message);
    }
}
