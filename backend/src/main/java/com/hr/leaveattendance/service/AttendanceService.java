package com.hr.leaveattendance.service;

import com.hr.leaveattendance.dto.AttendanceRequest;
import com.hr.leaveattendance.dto.AttendanceResponse;
import com.hr.leaveattendance.entity.Attendance;
import com.hr.leaveattendance.entity.Employee;
import com.hr.leaveattendance.entity.EmployeeStatus;
import com.hr.leaveattendance.exception.BadRequestException;
import com.hr.leaveattendance.exception.BusinessRuleException;
import com.hr.leaveattendance.exception.ResourceNotFoundException;
import com.hr.leaveattendance.repository.AttendanceRepository;
import com.hr.leaveattendance.repository.EmployeeRepository;
import com.hr.leaveattendance.util.Strings;
import java.time.LocalTime;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Business rules for attendance:
 *  - one record per employee per date (duplicates are rejected)
 *  - check-out cannot be before check-in
 *  - attendance can only be recorded for active employees
 */
@Service
public class AttendanceService {

    private final AttendanceRepository attendanceRepo;
    private final EmployeeRepository employeeRepo;

    public AttendanceService(AttendanceRepository attendanceRepo, EmployeeRepository employeeRepo) {
        this.attendanceRepo = attendanceRepo;
        this.employeeRepo = employeeRepo;
    }

    @Transactional(readOnly = true)
    public List<AttendanceResponse> findAll(Long employeeId) {
        List<Attendance> records = employeeId == null
                ? attendanceRepo.findAll()
                : attendanceRepo.findByEmployee_EmployeeId(employeeId);
        return records.stream().map(AttendanceResponse::from).toList();
    }

    @Transactional(readOnly = true)
    public AttendanceResponse findById(Long id) {
        return AttendanceResponse.from(getAttendance(id));
    }

    @Transactional
    public AttendanceResponse create(AttendanceRequest request) {
        Employee employee = getEmployee(request.employeeId());
        if (employee.getStatus() != EmployeeStatus.ACTIVE) {
            throw new BusinessRuleException("Attendance cannot be recorded for an inactive employee.");
        }
        validateTimes(request.checkIn(), request.checkOut());
        if (attendanceRepo.existsByEmployee_EmployeeIdAndAttendanceDate(
                employee.getEmployeeId(), request.attendanceDate())) {
            throw new BusinessRuleException("Attendance for " + employee.fullName() + " on "
                    + request.attendanceDate() + " has already been recorded.");
        }
        Attendance attendance = new Attendance();
        apply(attendance, employee, request);
        return AttendanceResponse.from(attendanceRepo.save(attendance));
    }

    @Transactional
    public AttendanceResponse update(Long id, AttendanceRequest request) {
        Attendance attendance = getAttendance(id);
        Employee employee = getEmployee(request.employeeId());
        boolean employeeChanged = !employee.getEmployeeId().equals(attendance.getEmployee().getEmployeeId());
        if (employeeChanged && employee.getStatus() != EmployeeStatus.ACTIVE) {
            throw new BusinessRuleException("Attendance cannot be recorded for an inactive employee.");
        }
        validateTimes(request.checkIn(), request.checkOut());
        if (attendanceRepo.existsByEmployee_EmployeeIdAndAttendanceDateAndAttendanceIdNot(
                employee.getEmployeeId(), request.attendanceDate(), id)) {
            throw new BusinessRuleException("Attendance for " + employee.fullName() + " on "
                    + request.attendanceDate() + " has already been recorded.");
        }
        apply(attendance, employee, request);
        return AttendanceResponse.from(attendanceRepo.save(attendance));
    }

    @Transactional
    public void delete(Long id) {
        attendanceRepo.delete(getAttendance(id));
    }

    private Attendance getAttendance(Long id) {
        return attendanceRepo.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Attendance record", id));
    }

    private Employee getEmployee(Long id) {
        return employeeRepo.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Employee", id));
    }

    private void validateTimes(LocalTime checkIn, LocalTime checkOut) {
        if (checkIn != null && checkOut != null && checkOut.isBefore(checkIn)) {
            throw new BadRequestException("Check-out time cannot be before check-in time.");
        }
    }

    private void apply(Attendance attendance, Employee employee, AttendanceRequest request) {
        attendance.setEmployee(employee);
        attendance.setAttendanceDate(request.attendanceDate());
        attendance.setCheckIn(request.checkIn());
        attendance.setCheckOut(request.checkOut());
        attendance.setAttendanceStatus(request.attendanceStatus());
        attendance.setRemarks(Strings.blankToNull(request.remarks()));
    }
}
