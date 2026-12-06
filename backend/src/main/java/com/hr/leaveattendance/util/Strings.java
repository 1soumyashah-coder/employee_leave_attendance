package com.hr.leaveattendance.util;

public final class Strings {

    private Strings() { }

    /** Trims the text; returns null when the text is null or blank. */
    public static String blankToNull(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
