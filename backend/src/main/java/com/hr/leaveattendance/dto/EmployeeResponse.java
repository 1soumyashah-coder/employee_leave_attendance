package com.hr.leaveattendance.dto;

import com.hr.leaveattendance.entity.Employee;
import com.hr.leaveattendance.entity.EmployeeStatus;
import java.time.LocalDate;

public record EmployeeResponse(
        Long employeeId,
        String employeeCode,
        String firstName,
        String lastName,
        String email,
        String phone,
        String designation,
        LocalDate joiningDate,
        Long departmentId,
        String departmentName,
        String departmentCode,
        EmployeeStatus status) {

    public static EmployeeResponse from(Employee e) {
        return new EmployeeResponse(e.getEmployeeId(), e.getEmployeeCode(), e.getFirstName(), e.getLastName(),
                e.getEmail(), e.getPhone(), e.getDesignation(), e.getJoiningDate(),
                e.getDepartment().getDepartmentId(), e.getDepartment().getDepartmentName(),
                e.getDepartment().getDepartmentCode(), e.getStatus());
    }
}
