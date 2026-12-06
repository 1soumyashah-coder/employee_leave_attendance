-- =====================================================================
-- Employee Leave and Attendance Administration System - MySQL schema
-- Engine: InnoDB. Run this in MySQL Workbench (optional: Spring Boot can
-- also create these tables itself when spring.jpa.hibernate.ddl-auto=update).
-- If you run this script first, set spring.jpa.hibernate.ddl-auto=none
-- =====================================================================
CREATE DATABASE IF NOT EXISTS hr_leave_attendance;
USE hr_leave_attendance;

-- One department has many employees
CREATE TABLE IF NOT EXISTS departments (
    department_id   BIGINT       NOT NULL AUTO_INCREMENT,
    department_code VARCHAR(20)  NOT NULL,
    department_name VARCHAR(100) NOT NULL,
    location        VARCHAR(100) NULL,
    active          TINYINT(1)   NOT NULL DEFAULT 1,
    PRIMARY KEY (department_id),
    CONSTRAINT uk_department_code UNIQUE (department_code)
) ENGINE = InnoDB;

-- Each employee belongs to exactly one department (mandatory relationship)
CREATE TABLE IF NOT EXISTS employees (
    employee_id    BIGINT       NOT NULL AUTO_INCREMENT,
    employee_code  VARCHAR(20)  NOT NULL,
    first_name     VARCHAR(50)  NOT NULL,
    last_name      VARCHAR(50)  NOT NULL,
    email          VARCHAR(100) NOT NULL,
    phone          VARCHAR(20)  NOT NULL,
    designation    VARCHAR(100) NOT NULL,
    joining_date   DATE         NOT NULL,
    department_id  BIGINT       NOT NULL,
    status         VARCHAR(10)  NOT NULL DEFAULT 'ACTIVE',   -- ACTIVE / INACTIVE
    PRIMARY KEY (employee_id),
    CONSTRAINT uk_employee_code  UNIQUE (employee_code),
    CONSTRAINT uk_employee_email UNIQUE (email),
    CONSTRAINT fk_employee_department FOREIGN KEY (department_id)
        REFERENCES departments (department_id)
) ENGINE = InnoDB;

-- A leave type can be used by many leave requests
CREATE TABLE IF NOT EXISTS leave_types (
    leave_type_id BIGINT       NOT NULL AUTO_INCREMENT,
    leave_code    VARCHAR(20)  NOT NULL,
    leave_name    VARCHAR(100) NOT NULL,
    annual_quota  INT          NOT NULL,
    description   VARCHAR(255) NULL,
    active        TINYINT(1)   NOT NULL DEFAULT 1,
    PRIMARY KEY (leave_type_id),
    CONSTRAINT uk_leave_type_code UNIQUE (leave_code)
) ENGINE = InnoDB;

-- Each request belongs to one employee and one leave type
CREATE TABLE IF NOT EXISTS leave_requests (
    leave_request_id BIGINT       NOT NULL AUTO_INCREMENT,
    employee_id      BIGINT       NOT NULL,
    leave_type_id    BIGINT       NOT NULL,
    from_date        DATE         NOT NULL,
    to_date          DATE         NOT NULL,
    total_days       INT          NOT NULL,
    reason           VARCHAR(500) NOT NULL,
    status           VARCHAR(15)  NOT NULL DEFAULT 'PENDING', -- PENDING / APPROVED / REJECTED / CANCELLED
    reviewed_by      VARCHAR(100) NULL,                       -- optional
    review_remarks   VARCHAR(500) NULL,                       -- optional
    applied_date     DATE         NOT NULL,
    PRIMARY KEY (leave_request_id),
    CONSTRAINT fk_leave_request_employee   FOREIGN KEY (employee_id)
        REFERENCES employees (employee_id),
    CONSTRAINT fk_leave_request_leave_type FOREIGN KEY (leave_type_id)
        REFERENCES leave_types (leave_type_id)
) ENGINE = InnoDB;

-- An employee can have only one attendance record per date
CREATE TABLE IF NOT EXISTS attendance (
    attendance_id     BIGINT       NOT NULL AUTO_INCREMENT,
    employee_id       BIGINT       NOT NULL,
    attendance_date   DATE         NOT NULL,
    check_in          TIME         NULL,                      -- optional
    check_out         TIME         NULL,                      -- optional
    attendance_status VARCHAR(15)  NOT NULL,                  -- PRESENT / ABSENT / HALF_DAY / ON_LEAVE
    remarks           VARCHAR(255) NULL,
    PRIMARY KEY (attendance_id),
    CONSTRAINT uk_attendance_employee_date UNIQUE (employee_id, attendance_date),
    CONSTRAINT fk_attendance_employee FOREIGN KEY (employee_id)
        REFERENCES employees (employee_id)
) ENGINE = InnoDB;
