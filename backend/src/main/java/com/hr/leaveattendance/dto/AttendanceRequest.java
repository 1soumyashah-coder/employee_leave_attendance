package com.hr.leaveattendance.dto;

import com.fasterxml.jackson.annotation.JsonAlias;
import com.hr.leaveattendance.entity.AttendanceStatus;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;
import java.time.LocalTime;

/** The Angular app sends checkInTime / checkOutTime; both names are accepted. */
public record AttendanceRequest(
        @NotNull(message = "Employee is required")
        Long employeeId,

        @NotNull(message = "Attendance date is required")
        LocalDate attendanceDate,

        @JsonAlias("checkInTime")
        LocalTime checkIn,

        @JsonAlias("checkOutTime")
        LocalTime checkOut,

        @NotNull(message = "Attendance status is required")
        AttendanceStatus attendanceStatus,

        @Size(max = 255, message = "Remarks must be at most 255 characters")
        String remarks) {
}
