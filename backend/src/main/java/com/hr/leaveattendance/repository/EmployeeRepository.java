package com.hr.leaveattendance.repository;

import com.hr.leaveattendance.entity.Employee;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface EmployeeRepository extends JpaRepository<Employee, Long> {

    boolean existsByEmployeeCodeIgnoreCase(String employeeCode);

    boolean existsByEmployeeCodeIgnoreCaseAndEmployeeIdNot(String employeeCode, Long employeeId);

    boolean existsByEmailIgnoreCase(String email);

    boolean existsByEmailIgnoreCaseAndEmployeeIdNot(String email, Long employeeId);

    long countByDepartment_DepartmentId(Long departmentId);

    boolean existsByDepartment_DepartmentId(Long departmentId);

    List<Employee> findByDepartment_DepartmentId(Long departmentId);
}
