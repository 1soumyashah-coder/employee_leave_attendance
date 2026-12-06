package com.hr.leaveattendance.dto;

import com.hr.leaveattendance.entity.Attendance;
import com.hr.leaveattendance.entity.AttendanceStatus;
import java.time.LocalDate;
import java.time.LocalTime;

public record AttendanceResponse(
        Long attendanceId,
        Long employeeId,
        String employeeName,
        String employeeCode,
        Long departmentId,
        String departmentName,
        LocalDate attendanceDate,
        LocalTime checkIn,
        LocalTime checkOut,
        AttendanceStatus attendanceStatus,
        String remarks) {

    public static AttendanceResponse from(Attendance a) {
        return new AttendanceResponse(
                a.getAttendanceId(),
                a.getEmployee().getEmployeeId(), a.getEmployee().fullName(), a.getEmployee().getEmployeeCode(),
                a.getEmployee().getDepartment().getDepartmentId(),
                a.getEmployee().getDepartment().getDepartmentName(),
                a.getAttendanceDate(), a.getCheckIn(), a.getCheckOut(), a.getAttendanceStatus(), a.getRemarks());
    }
}
