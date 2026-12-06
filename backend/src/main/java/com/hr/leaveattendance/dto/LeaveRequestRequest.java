package com.hr.leaveattendance.dto;

import com.hr.leaveattendance.entity.LeaveStatus;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;

/**
 * totalDays may be sent by the client but the server always recalculates it
 * (inclusive calendar days between fromDate and toDate).
 */
public record LeaveRequestRequest(
        @NotNull(message = "Employee is required")
        Long employeeId,

        @NotNull(message = "Leave type is required")
        Long leaveTypeId,

        @NotNull(message = "From date is required")
        LocalDate fromDate,

        @NotNull(message = "To date is required")
        LocalDate toDate,

        Integer totalDays,

        @NotBlank(message = "Reason is required")
        @Size(max = 500, message = "Reason must be at most 500 characters")
        String reason,

        LeaveStatus status,

        @Size(max = 100, message = "Reviewed by must be at most 100 characters")
        String reviewedBy,

        @Size(max = 500, message = "Review remarks must be at most 500 characters")
        String reviewRemarks) {
}
