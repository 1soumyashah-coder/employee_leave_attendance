package com.hr.leaveattendance.repository;

import com.hr.leaveattendance.entity.Department;
import org.springframework.data.jpa.repository.JpaRepository;

public interface DepartmentRepository extends JpaRepository<Department, Long> {

    boolean existsByDepartmentCodeIgnoreCase(String departmentCode);

    boolean existsByDepartmentCodeIgnoreCaseAndDepartmentIdNot(String departmentCode, Long departmentId);
}
