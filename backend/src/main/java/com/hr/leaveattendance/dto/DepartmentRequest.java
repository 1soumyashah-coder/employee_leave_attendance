package com.hr.leaveattendance.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record DepartmentRequest(
        @NotBlank(message = "Department code is required")
        @Size(max = 20, message = "Department code must be at most 20 characters")
        String departmentCode,

        @NotBlank(message = "Department name is required")
        @Size(max = 100, message = "Department name must be at most 100 characters")
        String departmentName,

        @Size(max = 100, message = "Location must be at most 100 characters")
        String location,

        Boolean active) {
}
