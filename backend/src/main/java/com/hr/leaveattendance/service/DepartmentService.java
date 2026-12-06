package com.hr.leaveattendance.service;

import com.hr.leaveattendance.dto.DepartmentRequest;
import com.hr.leaveattendance.dto.DepartmentResponse;
import com.hr.leaveattendance.entity.Department;
import com.hr.leaveattendance.exception.BusinessRuleException;
import com.hr.leaveattendance.exception.ResourceNotFoundException;
import com.hr.leaveattendance.repository.DepartmentRepository;
import com.hr.leaveattendance.repository.EmployeeRepository;
import com.hr.leaveattendance.util.Strings;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class DepartmentService {

    private final DepartmentRepository departmentRepo;
    private final EmployeeRepository employeeRepo;

    public DepartmentService(DepartmentRepository departmentRepo, EmployeeRepository employeeRepo) {
        this.departmentRepo = departmentRepo;
        this.employeeRepo = employeeRepo;
    }

    @Transactional(readOnly = true)
    public List<DepartmentResponse> findAll() {
        return departmentRepo.findAll().stream().map(this::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public DepartmentResponse findById(Long id) {
        return toResponse(getDepartment(id));
    }

    @Transactional
    public DepartmentResponse create(DepartmentRequest request) {
        String code = request.departmentCode().trim();
        if (departmentRepo.existsByDepartmentCodeIgnoreCase(code)) {
            throw new BusinessRuleException("Department code '" + code + "' already exists.");
        }
        Department department = new Department();
        apply(department, request);
        return toResponse(departmentRepo.save(department));
    }

    @Transactional
    public DepartmentResponse update(Long id, DepartmentRequest request) {
        Department department = getDepartment(id);
        String code = request.departmentCode().trim();
        if (departmentRepo.existsByDepartmentCodeIgnoreCaseAndDepartmentIdNot(code, id)) {
            throw new BusinessRuleException("Department code '" + code + "' already exists.");
        }
        apply(department, request);
        return toResponse(departmentRepo.save(department));
    }

    @Transactional
    public void delete(Long id) {
        Department department = getDepartment(id);
        if (employeeRepo.existsByDepartment_DepartmentId(id)) {
            throw new BusinessRuleException(
                    "Department has employees and cannot be deleted. Mark it inactive instead.");
        }
        departmentRepo.delete(department);
    }

    private Department getDepartment(Long id) {
        return departmentRepo.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Department", id));
    }

    private void apply(Department department, DepartmentRequest request) {
        department.setDepartmentCode(request.departmentCode().trim());
        department.setDepartmentName(request.departmentName().trim());
        department.setLocation(Strings.blankToNull(request.location()));
        department.setActive(request.active() == null || request.active());
    }

    private DepartmentResponse toResponse(Department department) {
        long employeeCount = employeeRepo.countByDepartment_DepartmentId(department.getDepartmentId());
        return DepartmentResponse.from(department, employeeCount);
    }
}
