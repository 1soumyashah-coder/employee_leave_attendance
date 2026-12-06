package com.hr.leaveattendance.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record LeaveTypeRequest(
        @NotBlank(message = "Leave code is required")
        @Size(max = 20, message = "Leave code must be at most 20 characters")
        String leaveCode,

        @NotBlank(message = "Leave name is required")
        @Size(max = 100, message = "Leave name must be at most 100 characters")
        String leaveName,

        @NotNull(message = "Annual quota is required")
        @Min(value = 0, message = "Annual quota cannot be negative")
        @Max(value = 365, message = "Annual quota cannot be more than 365")
        Integer annualQuota,

        @Size(max = 255, message = "Description must be at most 255 characters")
        String description,

        Boolean active) {
}
