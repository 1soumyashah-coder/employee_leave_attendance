package com.hr.leaveattendance.service;

import com.hr.leaveattendance.dto.LeaveTypeRequest;
import com.hr.leaveattendance.dto.LeaveTypeResponse;
import com.hr.leaveattendance.entity.LeaveType;
import com.hr.leaveattendance.exception.BusinessRuleException;
import com.hr.leaveattendance.exception.ResourceNotFoundException;
import com.hr.leaveattendance.repository.LeaveRequestRepository;
import com.hr.leaveattendance.repository.LeaveTypeRepository;
import com.hr.leaveattendance.util.Strings;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class LeaveTypeService {

    private final LeaveTypeRepository leaveTypeRepo;
    private final LeaveRequestRepository leaveRequestRepo;

    public LeaveTypeService(LeaveTypeRepository leaveTypeRepo, LeaveRequestRepository leaveRequestRepo) {
        this.leaveTypeRepo = leaveTypeRepo;
        this.leaveRequestRepo = leaveRequestRepo;
    }

    @Transactional(readOnly = true)
    public List<LeaveTypeResponse> findAll() {
        return leaveTypeRepo.findAll().stream().map(LeaveTypeResponse::from).toList();
    }

    @Transactional(readOnly = true)
    public LeaveTypeResponse findById(Long id) {
        return LeaveTypeResponse.from(getLeaveType(id));
    }

    @Transactional
    public LeaveTypeResponse create(LeaveTypeRequest request) {
        String code = request.leaveCode().trim();
        if (leaveTypeRepo.existsByLeaveCodeIgnoreCase(code)) {
            throw new BusinessRuleException("Leave code '" + code + "' already exists.");
        }
        LeaveType leaveType = new LeaveType();
        apply(leaveType, request);
        return LeaveTypeResponse.from(leaveTypeRepo.save(leaveType));
    }

    @Transactional
    public LeaveTypeResponse update(Long id, LeaveTypeRequest request) {
        LeaveType leaveType = getLeaveType(id);
        String code = request.leaveCode().trim();
        if (leaveTypeRepo.existsByLeaveCodeIgnoreCaseAndLeaveTypeIdNot(code, id)) {
            throw new BusinessRuleException("Leave code '" + code + "' already exists.");
        }
        apply(leaveType, request);
        return LeaveTypeResponse.from(leaveTypeRepo.save(leaveType));
    }

    @Transactional
    public void delete(Long id) {
        LeaveType leaveType = getLeaveType(id);
        if (leaveRequestRepo.existsByLeaveType_LeaveTypeId(id)) {
            throw new BusinessRuleException(
                    "Leave type is used by existing leave requests and cannot be deleted. Mark it inactive instead.");
        }
        leaveTypeRepo.delete(leaveType);
    }

    private LeaveType getLeaveType(Long id) {
        return leaveTypeRepo.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Leave type", id));
    }

    private void apply(LeaveType leaveType, LeaveTypeRequest request) {
        leaveType.setLeaveCode(request.leaveCode().trim());
        leaveType.setLeaveName(request.leaveName().trim());
        leaveType.setAnnualQuota(request.annualQuota());
        leaveType.setDescription(Strings.blankToNull(request.description()));
        leaveType.setActive(request.active() == null || request.active());
    }
}
