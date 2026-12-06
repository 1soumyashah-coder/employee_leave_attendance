package com.hr.leaveattendance.dto;

import com.hr.leaveattendance.entity.LeaveRequest;
import com.hr.leaveattendance.entity.LeaveStatus;
import java.time.LocalDate;

public record LeaveRequestResponse(
        Long leaveRequestId,
        Long employeeId,
        String employeeName,
        String employeeCode,
        Long departmentId,
        String departmentName,
        Long leaveTypeId,
        String leaveTypeName,
        String leaveCode,
        LocalDate fromDate,
        LocalDate toDate,
        int totalDays,
        String reason,
        LeaveStatus status,
        String reviewedBy,
        String reviewRemarks,
        LocalDate appliedDate) {

    public static LeaveRequestResponse from(LeaveRequest r) {
        return new LeaveRequestResponse(
                r.getLeaveRequestId(),
                r.getEmployee().getEmployeeId(), r.getEmployee().fullName(), r.getEmployee().getEmployeeCode(),
                r.getEmployee().getDepartment().getDepartmentId(),
                r.getEmployee().getDepartment().getDepartmentName(),
                r.getLeaveType().getLeaveTypeId(), r.getLeaveType().getLeaveName(), r.getLeaveType().getLeaveCode(),
                r.getFromDate(), r.getToDate(), r.getTotalDays(), r.getReason(), r.getStatus(),
                r.getReviewedBy(), r.getReviewRemarks(), r.getAppliedDate());
    }
}
