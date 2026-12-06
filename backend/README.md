# Employee Leave and Attendance Administration System – Backend API

Spring Boot REST API (Java 17, Spring Data JPA, MySQL) for the Angular frontend.
It manages **departments, employees, leave types, leave requests and attendance**.

Approval is a status-based process. There is no login or role security (not required by the brief).

## 1. Technologies

| Part | Technology |
|---|---|
| Language / framework | Java 17, Spring Boot 3.2 |
| Layers | Controller → Service → Repository (Spring Data JPA / Hibernate) |
| Validation | Jakarta Bean Validation + business rules in the service classes |
| Database | MySQL 8, InnoDB |
| Build | Maven |
| Tools | IntelliJ IDEA, MySQL Workbench, Postman, Git/GitHub |

## 2. Prerequisites

- JDK 17
- Maven (or the Maven support bundled with IntelliJ IDEA)
- MySQL Server 8 and MySQL Workbench

## 3. Project structure

```
employee-leave-attendance-api/
├── pom.xml
├── db/
│   ├── schema.sql              tables, primary keys, foreign keys, unique constraints
│   └── sample-data.sql         demo departments, employees, leave types, requests, attendance
├── postman/
│   └── Employee-Leave-Attendance.postman_collection.json
└── src/main/
    ├── java/com/hr/leaveattendance/
    │   ├── LeaveAttendanceApplication.java
    │   ├── config/             CorsConfig (allows http://localhost:4200)
    │   ├── controller/         one REST controller per resource
    │   ├── service/            business rules
    │   ├── repository/         Spring Data JPA interfaces
    │   ├── entity/             5 entities + status enums
    │   ├── dto/                request / response records
    │   ├── exception/          GlobalExceptionHandler + custom exceptions
    │   └── util/
    └── resources/application.properties
```

## 4. Database setup

1. Open `src/main/resources/application.properties` and replace `YOUR_MYSQL_USERNAME` and
   `YOUR_MYSQL_PASSWORD` with your own local MySQL login. Do not commit real passwords.
2. Start the app once. It creates the database `hr_leave_attendance` and all tables automatically.
   *(Alternative: run `db/schema.sql` in MySQL Workbench first, then set
   `spring.jpa.hibernate.ddl-auto=none`.)*
3. In MySQL Workbench run `db/sample-data.sql` to load demo data.

Data is stored in MySQL and stays after the application restarts.

## 5. Run

In IntelliJ IDEA: open the `pom.xml` as a project, wait for Maven, then run `LeaveAttendanceApplication`.
Or from a terminal:

```bash
mvn spring-boot:run
```

The API runs on **http://localhost:8080**. Start the Angular frontend afterwards (`ng serve`, http://localhost:4200).

## 6. Database design

```mermaid
erDiagram
    DEPARTMENTS ||--o{ EMPLOYEES : "has many"
    EMPLOYEES   ||--o{ LEAVE_REQUESTS : "submits (zero or many)"
    LEAVE_TYPES ||--o{ LEAVE_REQUESTS : "used by (zero or many)"
    EMPLOYEES   ||--o{ ATTENDANCE : "has (zero or many, one per date)"

    DEPARTMENTS {
        bigint department_id PK
        varchar department_code UK
        varchar department_name
        varchar location "optional"
        boolean active
    }
    EMPLOYEES {
        bigint employee_id PK
        varchar employee_code UK
        varchar first_name
        varchar last_name
        varchar email UK
        varchar phone
        varchar designation
        date joining_date
        bigint department_id FK
        varchar status
    }
    LEAVE_TYPES {
        bigint leave_type_id PK
        varchar leave_code UK
        varchar leave_name
        int annual_quota
        varchar description "optional"
        boolean active
    }
    LEAVE_REQUESTS {
        bigint leave_request_id PK
        bigint employee_id FK
        bigint leave_type_id FK
        date from_date
        date to_date
        int total_days
        varchar reason
        varchar status
        varchar reviewed_by "optional"
        varchar review_remarks "optional"
        date applied_date
    }
    ATTENDANCE {
        bigint attendance_id PK
        bigint employee_id FK
        date attendance_date
        time check_in "optional"
        time check_out "optional"
        varchar attendance_status
        varchar remarks "optional"
    }
```

Unique constraints: `department_code`, `employee_code`, `email`, `leave_code`, and `(employee_id, attendance_date)`.

## 7. REST API

Base URL: `http://localhost:8080/api`

| Resource | Endpoints | Extra |
|---|---|---|
| Departments | `GET /departments`, `GET /departments/{id}`, `POST`, `PUT /{id}`, `DELETE /{id}` | |
| Employees | `GET /employees`, `GET /employees/{id}`, `POST`, `PUT /{id}`, `DELETE /{id}` | `?departmentId=` filter |
| Leave types | `GET /leave-types`, `GET /leave-types/{id}`, `POST`, `PUT /{id}`, `DELETE /{id}` | |
| Leave requests | `GET /leave-requests`, `GET /leave-requests/{id}`, `POST`, `PUT /{id}`, `DELETE /{id}` | `?employeeId=` filter |
| Attendance | `GET /attendance`, `GET /attendance/{id}`, `POST`, `PUT /{id}`, `DELETE /{id}` | `?employeeId=` filter |

Status codes: `200` OK, `201` created, `204` deleted, `400` invalid input, `404` not found, `409` business rule violated.

## 8. Business rules

- **Employees** with leave or attendance history cannot be deleted. Set `status` to `INACTIVE` instead (`409` otherwise).
- **Departments** with employees cannot be deleted. **Leave types** used by requests cannot be deleted.
- Employee code, email, department code and leave code must be unique (`409`).
- **Leave requests** start as `PENDING`. `totalDays` is calculated by the server (inclusive days, 10–12 Dec = 3).
- Leave dates must not overlap another `PENDING` or `APPROVED` request of the same employee (`409`).
- Status flow: `PENDING` → `APPROVED` / `REJECTED` / `CANCELLED`; `APPROVED` → `CANCELLED`. Rejected and cancelled requests are final.
- Only `PENDING` requests can have their dates, employee or leave type edited. Approved requests cannot be deleted.
- Only `ACTIVE` employees and active leave types can be used in new leave requests; attendance can only be recorded for active employees.
- **Attendance**: only one record per employee per date (`409`), and check-out cannot be before check-in (`400`).
- When a request is approved, rejected or cancelled, `reviewedBy` is set to the sent value or `HR Manager`.

## 9. Error format

```json
{
  "status": 409,
  "error": "Conflict",
  "message": "Leave dates overlap with an existing PENDING request (2026-12-15 to 2026-12-17).",
  "timestamp": "2026-12-05T10:15:30"
}
```

Validation errors (`400`) also contain `"fieldErrors": { "email": "Email is not valid" }`.

## 10. Testing with Postman

Import `postman/Employee-Leave-Attendance.postman_collection.json` (variable `baseUrl` = `http://localhost:8080/api`).
Project-specific scenarios, using the sample data:

| Scenario | Request | Expected |
|---|---|---|
| Create department and employee | `POST /departments`, then `POST /employees` with that `departmentId` | `201`; employee response shows the department name |
| Submit leave and update status | `POST /leave-requests`, then `PUT /leave-requests/{id}` with `"status":"APPROVED"` | `PENDING` then `APPROVED` |
| Overlapping leave | `POST /leave-requests` for employee 1 on dates inside an existing request | `409` |
| Duplicate attendance | `POST /attendance` for employee 1 and today's date (already in sample data) | `409` |
| Monthly attendance / leave history | `GET /attendance?employeeId=1`, `GET /leave-requests?employeeId=1` | JSON lists |
| Invalid input | `POST /employees` with a bad email and phone | `400` with `fieldErrors` |

## 11. Known limitations

- No login or role security, as per the brief.
- Leave balance (annual quota) is stored and shown but not enforced when approving requests.
- Dates and times use the server's local date.
- No automated tests.
