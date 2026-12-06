package com.hr.leaveattendance.entity;

import jakarta.persistence.*;

/** A leave type (Annual, Sick, ...) can be used by many leave requests. */
@Entity
@Table(name = "leave_types",
        uniqueConstraints = @UniqueConstraint(name = "uk_leave_type_code", columnNames = "leave_code"))
public class LeaveType {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "leave_type_id")
    private Long leaveTypeId;

    @Column(name = "leave_code", nullable = false, length = 20)
    private String leaveCode;

    @Column(name = "leave_name", nullable = false, length = 100)
    private String leaveName;

    @Column(name = "annual_quota", nullable = false)
    private int annualQuota;

    @Column(name = "description", length = 255)
    private String description;

    @Column(name = "active", nullable = false)
    private boolean active = true;

    public LeaveType() { }

    public Long getLeaveTypeId() { return leaveTypeId; }
    public void setLeaveTypeId(Long leaveTypeId) { this.leaveTypeId = leaveTypeId; }
    public String getLeaveCode() { return leaveCode; }
    public void setLeaveCode(String leaveCode) { this.leaveCode = leaveCode; }
    public String getLeaveName() { return leaveName; }
    public void setLeaveName(String leaveName) { this.leaveName = leaveName; }
    public int getAnnualQuota() { return annualQuota; }
    public void setAnnualQuota(int annualQuota) { this.annualQuota = annualQuota; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
    public boolean isActive() { return active; }
    public void setActive(boolean active) { this.active = active; }
}
