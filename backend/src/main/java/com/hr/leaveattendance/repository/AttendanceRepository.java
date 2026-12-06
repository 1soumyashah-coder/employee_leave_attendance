package com.hr.leaveattendance.repository;

import com.hr.leaveattendance.entity.Attendance;
import java.time.LocalDate;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface AttendanceRepository extends JpaRepository<Attendance, Long> {

    boolean existsByEmployee_EmployeeId(Long employeeId);

    boolean existsByEmployee_EmployeeIdAndAttendanceDate(Long employeeId, LocalDate attendanceDate);

    boolean existsByEmployee_EmployeeIdAndAttendanceDateAndAttendanceIdNot(Long employeeId,
                                                                          LocalDate attendanceDate,
                                                                          Long attendanceId);

    List<Attendance> findByEmployee_EmployeeId(Long employeeId);
}
