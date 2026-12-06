# Employee Leave and Attendance Administration System

**Domain:** Human Resources · **Course:** Web design and development

An HR operations application that maintains departments, employees, leave types, leave requests and daily attendance in one place. It replaces email and spreadsheets for leave and attendance administration.

- **Frontend:** Angular 17 (`frontend/`)
- **Backend:** Spring Boot REST API with Spring Data JPA (`backend/`)
- **Database:** MySQL 8 (InnoDB)

Approval is a status-based process (Pending, Approved, Rejected, Cancelled). There is no login or role security, as per the project brief. Payroll, biometric device integration and statutory calculations are out of scope.

---

## 1. Project problem and workflow

Small and medium organisations often handle leave requests, attendance corrections and leave balances through email and spreadsheets. This gives inconsistent records and makes monthly summaries hard.

The application supports this workflow:

1. An employee asks for leave through their usual channel (email or letter).
2. HR enters the request on the employee's behalf. The system calculates the days and rejects dates that overlap another pending or approved request.
3. The request starts as **Pending**. HR or a manager later sets it to **Approved**, **Rejected** or **Cancelled**.
4. Attendance is entered and corrected by HR. It is stored and reported on, not captured from devices.
5. Dashboard, history and monthly views summarise leave and attendance.

## 2. Repository structure

```
employee-leave-attendance/
├── README.md                 this file
├── backend/                  Spring Boot project
│   ├── pom.xml
│   ├── db/
│   │   ├── schema.sql        tables, primary keys, foreign keys, unique constraints
│   │   └── sample-data.sql   demo data
│   ├── postman/              Postman collection for the API
│   └── src/main/             controller, service, repository, entity, dto, exception, config
└── frontend/                 Angular 17 project
    ├── package.json
    └── src/app/
        ├── components/       one folder per component (.ts, .html, .scss)
        ├── services/         HttpClient services
        ├── models/           TypeScript interfaces
        ├── interceptors/     HTTP error interceptor
        ├── app.routes.ts     routing
        └── app.config.ts
```

## 3. Technologies

| Part | Technology |
|---|---|
| Frontend | Angular 17 (standalone components, Router, Reactive Forms, HttpClient), TypeScript, HTML, SCSS, Bootstrap 5, Angular Material, Chart.js |
| Backend | Java 17, Spring Boot 3.2, Spring Web, Spring Data JPA (Hibernate), Bean Validation, Maven |
| Database | MySQL 8 |
| Tools | IntelliJ IDEA, VS Code, MySQL Workbench, Postman, Git and GitHub |

## 4. Prerequisites

- JDK 17
- Maven (the one bundled with IntelliJ IDEA is enough)
- MySQL Server 8 and MySQL Workbench
- Node.js 18.13+ or 20 LTS, with npm (newer Node versions are not officially supported by Angular 17)

## 5. Setup and run

### 5.1 Backend

1. Open `backend/src/main/resources/application.properties` and replace the placeholders with your own local MySQL login:

   ```properties
   spring.datasource.username=YOUR_MYSQL_USERNAME
   spring.datasource.password=YOUR_MYSQL_PASSWORD
   ```

   Do not commit real credentials.

2. Run the application. In **IntelliJ IDEA**, open `backend/pom.xml` as a project and run `LeaveAttendanceApplication`. If the green run arrow is missing, open the Maven panel and double-click **Plugins → spring-boot → spring-boot:run**.

   From a terminal with Maven installed:

   ```bash
   cd backend
   mvn spring-boot:run
   ```

3. On first start the app creates the database `hr_leave_attendance` and its five tables.
   *(Alternative: run `backend/db/schema.sql` in MySQL Workbench first and set `spring.jpa.hibernate.ddl-auto=none`.)*

4. In MySQL Workbench, run `backend/db/sample-data.sql` once to load demo data.

5. Check `http://localhost:8080/api/departments`. It should return JSON.

The API runs on **http://localhost:8080**. Data stays in MySQL after a restart.

### 5.2 Frontend

```bash
cd frontend
npm install
npm start
```

Open **http://localhost:4200**. Start the backend first.

The API address is set in `frontend/src/environments/environment.ts` (`apiBaseUrl`, default `http://localhost:8080/api`). Change it only if the backend uses a different host or port.

## 6. Database design

Five tables in the schema `hr_leave_attendance`:

| Table | Key columns | Relationships |
|---|---|---|
| `departments` | `department_id` (PK), `department_code` (unique) | One department has many employees |
| `employees` | `employee_id` (PK), `employee_code` (unique), `email` (unique), `department_id` (FK) | Each employee belongs to one department |
| `leave_types` | `leave_type_id` (PK), `leave_code` (unique) | A leave type is used by many leave requests |
| `leave_requests` | `leave_request_id` (PK), `employee_id` (FK), `leave_type_id` (FK) | Each request belongs to one employee and one leave type |
| `attendance` | `attendance_id` (PK), `employee_id` (FK), unique (`employee_id`, `attendance_date`) | One record per employee per date |

All foreign keys are one-to-many. Check-in, check-out, reviewed-by, review remarks, location and description are optional.

```mermaid
erDiagram
    DEPARTMENTS ||--o{ EMPLOYEES : "has many"
    EMPLOYEES   ||--o{ LEAVE_REQUESTS : "submits (zero or many)"
    LEAVE_TYPES ||--o{ LEAVE_REQUESTS : "used by (zero or many)"
    EMPLOYEES   ||--o{ ATTENDANCE : "has (zero or many, one per date)"
```

The full column list is in `backend/db/schema.sql`.

## 7. REST API summary

Base URL: `http://localhost:8080/api`

| Resource | Endpoints | Filter |
|---|---|---|
| Departments | `GET`, `GET /{id}`, `POST`, `PUT /{id}`, `DELETE /{id}` on `/departments` | |
| Employees | same on `/employees` | `?departmentId=` |
| Leave types | same on `/leave-types` | |
| Leave requests | same on `/leave-requests` | `?employeeId=` |
| Attendance | same on `/attendance` | `?employeeId=` |

Status codes: `200` OK, `201` created, `204` deleted, `400` invalid input, `404` not found, `409` business rule violated.
Errors are returned as JSON with a `message` and, for validation errors, a `fieldErrors` map.

A Postman collection is in `backend/postman/`. Import it and set the variable `baseUrl` to `http://localhost:8080/api`.

## 8. Business rules

- Employees with leave or attendance history are never deleted. Set them to **INACTIVE** instead.
- Departments with employees and leave types in use cannot be deleted.
- Employee code, email, department code and leave code must be unique.
- Leave requests start as **Pending**. The server calculates `totalDays` (inclusive calendar days).
- Leave dates must not overlap another pending or approved request of the same employee.
- Status flow: Pending → Approved, Rejected or Cancelled; Approved → Cancelled. Rejected and cancelled requests are final.
- Attendance allows only one record per employee per date, and check-out cannot be before check-in.
- New leave requests and attendance can only be recorded for active employees.

## 9. Testing

Project-specific scenarios, run from the UI and from Postman:

| Scenario | Expected result |
|---|---|
| Create a department and an employee | Saved; the employee shows its department |
| Submit a leave request and update its status | Starts Pending, then changes to Approved or Rejected |
| Apply for overlapping leave dates | Rejected with `409` |
| Record attendance twice for the same employee and date | Second entry rejected with `409` |
| View an employee's monthly attendance and leave history | Correct records shown |
| Submit invalid data (bad email or phone) | `400` with field messages; nothing saved |

## 10. Known limitations and future improvements

- No login or role security, as per the brief.
- The leave balance (annual quota) is stored and shown but not enforced on approval.
- Attendance is entered manually, one employee and date at a time. Importing from biometric devices, a bulk daily sheet, and automatically marking approved leave as On Leave are future improvements.
- No automated tests are included.
