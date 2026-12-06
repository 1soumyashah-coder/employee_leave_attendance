package com.hr.leaveattendance.service;

import com.hr.leaveattendance.dto.EmployeeRequest;
import com.hr.leaveattendance.dto.EmployeeResponse;
import com.hr.leaveattendance.entity.Department;
import com.hr.leaveattendance.entity.Employee;
import com.hr.leaveattendance.entity.EmployeeStatus;
import com.hr.leaveattendance.exception.BusinessRuleException;
import com.hr.leaveattendance.exception.ResourceNotFoundException;
import com.hr.leaveattendance.repository.AttendanceRepository;
import com.hr.leaveattendance.repository.DepartmentRepository;
import com.hr.leaveattendance.repository.EmployeeRepository;
import com.hr.leaveattendance.repository.LeaveRequestRepository;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class EmployeeService {

    private final EmployeeRepository employeeRepo;
    private final DepartmentRepository departmentRepo;
    private final LeaveRequestRepository leaveRequestRepo;
    private final AttendanceRepository attendanceRepo;

    public EmployeeService(EmployeeRepository employeeRepo,
                           DepartmentRepository departmentRepo,
                           LeaveRequestRepository leaveRequestRepo,
                           AttendanceRepository attendanceRepo) {
        this.employeeRepo = employeeRepo;
        this.departmentRepo = departmentRepo;
        this.leaveRequestRepo = leaveRequestRepo;
        this.attendanceRepo = attendanceRepo;
    }

    @Transactional(readOnly = true)
    public List<EmployeeResponse> findAll(Long departmentId) {
        List<Employee> employees = departmentId == null
                ? employeeRepo.findAll()
                : employeeRepo.findByDepartment_DepartmentId(departmentId);
        return employees.stream().map(EmployeeResponse::from).toList();
    }

    @Transactional(readOnly = true)
    public EmployeeResponse findById(Long id) {
        return EmployeeResponse.from(getEmployee(id));
    }

    @Transactional
    public EmployeeResponse create(EmployeeRequest request) {
        String code = request.employeeCode().trim();
        String email = request.email().trim();
        if (employeeRepo.existsByEmployeeCodeIgnoreCase(code)) {
            throw new BusinessRuleException("Employee code '" + code + "' already exists.");
        }
        if (employeeRepo.existsByEmailIgnoreCase(email)) {
            throw new BusinessRuleException("Email '" + email + "' is already used by another employee.");
        }
        Department department = getDepartment(request.departmentId());
        if (!department.isActive()) {
            throw new BusinessRuleException("Employees cannot be added to an inactive department.");
        }
        Employee employee = new Employee();
        apply(employee, request, department);
        return EmployeeResponse.from(employeeRepo.save(employee));
    }

    @Transactional
    public EmployeeResponse update(Long id, EmployeeRequest request) {
        Employee employee = getEmployee(id);
        String code = request.employeeCode().trim();
        String email = request.email().trim();
        if (employeeRepo.existsByEmployeeCodeIgnoreCaseAndEmployeeIdNot(code, id)) {
            throw new BusinessRuleException("Employee code '" + code + "' already exists.");
        }
        if (employeeRepo.existsByEmailIgnoreCaseAndEmployeeIdNot(email, id)) {
            throw new BusinessRuleException("Email '" + email + "' is already used by another employee.");
        }
        Department department = getDepartment(request.departmentId());
        boolean departmentChanged = !department.getDepartmentId()
                .equals(employee.getDepartment().getDepartmentId());
        if (departmentChanged && !department.isActive()) {
            throw new BusinessRuleException("Employees cannot be moved to an inactive department.");
        }
        apply(employee, request, department);
        return EmployeeResponse.from(employeeRepo.save(employee));
    }

    /** Employees with leave or attendance history are never deleted: they are marked INACTIVE instead. */
    @Transactional
    public void delete(Long id) {
        Employee employee = getEmployee(id);
        if (leaveRequestRepo.existsByEmployee_EmployeeId(id) || attendanceRepo.existsByEmployee_EmployeeId(id)) {
            throw new BusinessRuleException(
                    "Employee has leave or attendance history and cannot be deleted. Mark the employee INACTIVE instead.");
        }
        employeeRepo.delete(employee);
    }

    private Employee getEmployee(Long id) {
        return employeeRepo.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Employee", id));
    }

    private Department getDepartment(Long id) {
        return departmentRepo.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Department", id));
    }

    private void apply(Employee employee, EmployeeRequest request, Department department) {
        employee.setEmployeeCode(request.employeeCode().trim());
        employee.setFirstName(request.firstName().trim());
        employee.setLastName(request.lastName().trim());
        employee.setEmail(request.email().trim());
        employee.setPhone(request.phone().trim());
        employee.setDesignation(request.designation().trim());
        employee.setJoiningDate(request.joiningDate());
        employee.setDepartment(department);
        employee.setStatus(request.status() == null ? EmployeeStatus.ACTIVE : request.status());
    }
}
