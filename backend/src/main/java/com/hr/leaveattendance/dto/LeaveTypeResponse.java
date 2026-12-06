package com.hr.leaveattendance.dto;

import com.hr.leaveattendance.entity.LeaveType;

public record LeaveTypeResponse(
        Long leaveTypeId,
        String leaveCode,
        String leaveName,
        int annualQuota,
        String description,
        boolean active) {

    public static LeaveTypeResponse from(LeaveType t) {
        return new LeaveTypeResponse(t.getLeaveTypeId(), t.getLeaveCode(), t.getLeaveName(),
                t.getAnnualQuota(), t.getDescription(), t.isActive());
    }
}
