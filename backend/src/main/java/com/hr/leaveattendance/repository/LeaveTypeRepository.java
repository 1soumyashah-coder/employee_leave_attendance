package com.hr.leaveattendance.repository;

import com.hr.leaveattendance.entity.LeaveType;
import org.springframework.data.jpa.repository.JpaRepository;

public interface LeaveTypeRepository extends JpaRepository<LeaveType, Long> {

    boolean existsByLeaveCodeIgnoreCase(String leaveCode);

    boolean existsByLeaveCodeIgnoreCaseAndLeaveTypeIdNot(String leaveCode, Long leaveTypeId);
}
