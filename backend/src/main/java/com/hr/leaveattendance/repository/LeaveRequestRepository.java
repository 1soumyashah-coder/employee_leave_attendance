package com.hr.leaveattendance.repository;

import com.hr.leaveattendance.entity.LeaveRequest;
import com.hr.leaveattendance.entity.LeaveStatus;
import java.time.LocalDate;
import java.util.Collection;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface LeaveRequestRepository extends JpaRepository<LeaveRequest, Long> {

    boolean existsByEmployee_EmployeeId(Long employeeId);

    boolean existsByLeaveType_LeaveTypeId(Long leaveTypeId);

    List<LeaveRequest> findByEmployee_EmployeeId(Long employeeId);

    /**
     * Requests of the same employee whose dates overlap [fromDate, toDate].
     * Two ranges overlap when each one starts on or before the other one ends.
     */
    @Query("SELECT r FROM LeaveRequest r "
            + "WHERE r.employee.employeeId = :employeeId "
            + "AND r.status IN :statuses "
            + "AND r.fromDate <= :toDate "
            + "AND r.toDate >= :fromDate "
            + "AND r.leaveRequestId <> :excludeId")
    List<LeaveRequest> findOverlapping(@Param("employeeId") Long employeeId,
                                       @Param("statuses") Collection<LeaveStatus> statuses,
                                       @Param("fromDate") LocalDate fromDate,
                                       @Param("toDate") LocalDate toDate,
                                       @Param("excludeId") Long excludeId);
}
