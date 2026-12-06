package com.hr.leaveattendance.dto;

import com.hr.leaveattendance.entity.Department;

public record DepartmentResponse(
        Long departmentId,
        String departmentCode,
        String departmentName,
        String location,
        boolean active,
        long employeeCount) {

    public static DepartmentResponse from(Department d, long employeeCount) {
        return new DepartmentResponse(d.getDepartmentId(), d.getDepartmentCode(), d.getDepartmentName(),
                d.getLocation(), d.isActive(), employeeCount);
    }
}
