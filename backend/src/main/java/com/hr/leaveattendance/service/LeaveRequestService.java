package com.hr.leaveattendance.service;

import com.hr.leaveattendance.dto.LeaveRequestRequest;
import com.hr.leaveattendance.dto.LeaveRequestResponse;
import com.hr.leaveattendance.entity.Employee;
import com.hr.leaveattendance.entity.EmployeeStatus;
import com.hr.leaveattendance.entity.LeaveRequest;
import com.hr.leaveattendance.entity.LeaveStatus;
import com.hr.leaveattendance.entity.LeaveType;
import com.hr.leaveattendance.exception.BadRequestException;
import com.hr.leaveattendance.exception.BusinessRuleException;
import com.hr.leaveattendance.exception.ResourceNotFoundException;
import com.hr.leaveattendance.repository.EmployeeRepository;
import com.hr.leaveattendance.repository.LeaveRequestRepository;
import com.hr.leaveattendance.repository.LeaveTypeRepository;
import com.hr.leaveattendance.util.Strings;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.EnumSet;
import java.util.List;
import java.util.Set;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Business rules for leave requests:
 *  - new requests always start as PENDING
 *  - totalDays is calculated by the server (inclusive calendar days)
 *  - dates must not overlap another PENDING or APPROVED request of the same employee
 *  - status flow: PENDING -> APPROVED / REJECTED / CANCELLED, APPROVED -> CANCELLED
 *  - only active employees and active leave types can be used for new requests
 */
@Service
public class LeaveRequestService {

    /** Requests in these statuses block other requests on the same dates. */
    private static final Set<LeaveStatus> BLOCKING_STATUSES = EnumSet.of(LeaveStatus.PENDING, LeaveStatus.APPROVED);

    private final LeaveRequestRepository leaveRequestRepo;
    private final EmployeeRepository employeeRepo;
    private final LeaveTypeRepository leaveTypeRepo;

    public LeaveRequestService(LeaveRequestRepository leaveRequestRepo,
                               EmployeeRepository employeeRepo,
                               LeaveTypeRepository leaveTypeRepo) {
        this.leaveRequestRepo = leaveRequestRepo;
        this.employeeRepo = employeeRepo;
        this.leaveTypeRepo = leaveTypeRepo;
    }

    @Transactional(readOnly = true)
    public List<LeaveRequestResponse> findAll(Long employeeId) {
        List<LeaveRequest> requests = employeeId == null
                ? leaveRequestRepo.findAll()
                : leaveRequestRepo.findByEmployee_EmployeeId(employeeId);
        return requests.stream().map(LeaveRequestResponse::from).toList();
    }

    @Transactional(readOnly = true)
    public LeaveRequestResponse findById(Long id) {
        return LeaveRequestResponse.from(getLeaveRequest(id));
    }

    @Transactional
    public LeaveRequestResponse create(LeaveRequestRequest request) {
        Employee employee = getActiveEmployee(request.employeeId());
        LeaveType leaveType = getActiveLeaveType(request.leaveTypeId());
        validateDates(request.fromDate(), request.toDate());
        checkOverlap(employee.getEmployeeId(), request.fromDate(), request.toDate(), 0L);

        LeaveRequest leaveRequest = new LeaveRequest();
        leaveRequest.setEmployee(employee);
        leaveRequest.setLeaveType(leaveType);
        leaveRequest.setFromDate(request.fromDate());
        leaveRequest.setToDate(request.toDate());
        leaveRequest.setTotalDays(calculateDays(request.fromDate(), request.toDate()));
        leaveRequest.setReason(request.reason().trim());
        leaveRequest.setStatus(LeaveStatus.PENDING);
        leaveRequest.setAppliedDate(LocalDate.now());
        return LeaveRequestResponse.from(leaveRequestRepo.save(leaveRequest));
    }

    @Transactional
    public LeaveRequestResponse update(Long id, LeaveRequestRequest request) {
        LeaveRequest leaveRequest = getLeaveRequest(id);
        LeaveStatus current = leaveRequest.getStatus();
        LeaveStatus target = request.status() == null ? current : request.status();

        boolean detailsChanged =
                !leaveRequest.getEmployee().getEmployeeId().equals(request.employeeId())
                        || !leaveRequest.getLeaveType().getLeaveTypeId().equals(request.leaveTypeId())
                        || !leaveRequest.getFromDate().equals(request.fromDate())
                        || !leaveRequest.getToDate().equals(request.toDate());

        if (detailsChanged && current != LeaveStatus.PENDING) {
            throw new BusinessRuleException(
                    "Only PENDING requests can be edited. This request is " + current + ".");
        }
        if (target != current && !isAllowedTransition(current, target)) {
            throw new BusinessRuleException("A " + current + " request cannot be changed to " + target + ".");
        }

        if (detailsChanged) {
            Employee employee = getActiveEmployee(request.employeeId());
            LeaveType leaveType = getActiveLeaveType(request.leaveTypeId());
            validateDates(request.fromDate(), request.toDate());
            leaveRequest.setEmployee(employee);
            leaveRequest.setLeaveType(leaveType);
            leaveRequest.setFromDate(request.fromDate());
            leaveRequest.setToDate(request.toDate());
            leaveRequest.setTotalDays(calculateDays(request.fromDate(), request.toDate()));
        }

        if (BLOCKING_STATUSES.contains(target)) {
            checkOverlap(leaveRequest.getEmployee().getEmployeeId(),
                    leaveRequest.getFromDate(), leaveRequest.getToDate(), id);
        }

        if (current == LeaveStatus.PENDING) {
            leaveRequest.setReason(request.reason().trim());
        }
        if (request.reviewRemarks() != null) {
            leaveRequest.setReviewRemarks(Strings.blankToNull(request.reviewRemarks()));
        }
        if (target != current && target != LeaveStatus.PENDING) {
            String reviewer = Strings.blankToNull(request.reviewedBy());
            leaveRequest.setReviewedBy(reviewer == null ? "HR Manager" : reviewer);
        } else if (request.reviewedBy() != null) {
            leaveRequest.setReviewedBy(Strings.blankToNull(request.reviewedBy()));
        }
        leaveRequest.setStatus(target);
        return LeaveRequestResponse.from(leaveRequestRepo.save(leaveRequest));
    }

    @Transactional
    public void delete(Long id) {
        LeaveRequest leaveRequest = getLeaveRequest(id);
        if (leaveRequest.getStatus() == LeaveStatus.APPROVED) {
            throw new BusinessRuleException("An approved request cannot be deleted. Cancel it instead.");
        }
        leaveRequestRepo.delete(leaveRequest);
    }

    private LeaveRequest getLeaveRequest(Long id) {
        return leaveRequestRepo.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Leave request", id));
    }

    private Employee getActiveEmployee(Long id) {
        Employee employee = employeeRepo.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Employee", id));
        if (employee.getStatus() != EmployeeStatus.ACTIVE) {
            throw new BusinessRuleException("Inactive employees cannot have leave requests.");
        }
        return employee;
    }

    private LeaveType getActiveLeaveType(Long id) {
        LeaveType leaveType = leaveTypeRepo.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Leave type", id));
        if (!leaveType.isActive()) {
            throw new BusinessRuleException("Leave type '" + leaveType.getLeaveName() + "' is inactive.");
        }
        return leaveType;
    }

    private void validateDates(LocalDate fromDate, LocalDate toDate) {
        if (toDate.isBefore(fromDate)) {
            throw new BadRequestException("To date cannot be before from date.");
        }
    }

    /** Inclusive number of calendar days: 10 Dec to 12 Dec = 3 days. */
    private int calculateDays(LocalDate fromDate, LocalDate toDate) {
        return (int) (ChronoUnit.DAYS.between(fromDate, toDate) + 1);
    }

    private void checkOverlap(Long employeeId, LocalDate fromDate, LocalDate toDate, Long excludeId) {
        List<LeaveRequest> clashes =
                leaveRequestRepo.findOverlapping(employeeId, BLOCKING_STATUSES, fromDate, toDate, excludeId);
        if (!clashes.isEmpty()) {
            LeaveRequest clash = clashes.get(0);
            throw new BusinessRuleException("Leave dates overlap with an existing " + clash.getStatus()
                    + " request (" + clash.getFromDate() + " to " + clash.getToDate() + ").");
        }
    }

    private boolean isAllowedTransition(LeaveStatus from, LeaveStatus to) {
        return switch (from) {
            case PENDING -> to == LeaveStatus.APPROVED || to == LeaveStatus.REJECTED || to == LeaveStatus.CANCELLED;
            case APPROVED -> to == LeaveStatus.CANCELLED;
            case REJECTED, CANCELLED -> false;
        };
    }
}
