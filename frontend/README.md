# PeoplePulse HR — Employee Leave & Attendance Administration System (Frontend)

An enterprise-grade, responsive **Angular** frontend for the **Employee Leave and Attendance Administration System** (Human Resources domain). Built as a standalone frontend client designed to integrate directly with a **Spring Boot REST API** and **MySQL** backend.

---

## Technologies Used

- **Angular 17** (Standalone Components, Signals, `@if` / `@for` Control Flow, Lazy-Loaded Routes)
- **TypeScript 5.4**
- **HTML5 & SCSS**
- **Bootstrap 5** & **Bootstrap Icons**
- **Angular Material 17** (Dialogs, Snackbars, CDK)
- **Chart.js** (Dashboard & Reports visualizations)
- **Angular Reactive Forms** (Field-level & cross-field validation)
- **Angular HttpClient & RxJS** (REST integration + centralized HTTP error interceptor)

---

## Prerequisites

- **Node.js** 18.13+ or 20 LTS (Angular 17 does not officially support newer Node versions)
- **npm** (v9+)
- **Spring Boot Backend** running on `http://localhost:8080` with CORS enabled for `http://localhost:4200`

---

## Installation & Running Instructions

1. **Navigate to the project folder:**
   ```bash
   cd employee-leave-attendance-ui
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Start the development server:**
   ```bash
   npm start
   ```
   The application runs at **`http://localhost:4200`**.

4. **Build for production:**
   ```bash
   npm run build
   ```

---

## Backend Connection Configuration

The API base URL is centralized in:
- `src/environments/environment.development.ts` (`http://localhost:8080/api`)
- `src/environments/environment.ts` (`http://localhost:8080/api`)

Update `apiBaseUrl` in these files if your Spring Boot backend runs on a different host, port, or context path.

> **CORS Note:** Ensure your Spring Boot controllers or global `WebMvcConfigurer` allow requests from `http://localhost:4200` (`GET`, `POST`, `PUT`, `DELETE`).

---

## Expected Spring Boot REST API Endpoints

### 1. Departments (`/api/departments`)
- `GET /api/departments` — List all departments
- `GET /api/departments/{id}` — Get department by ID
- `POST /api/departments` — Create department (`{ departmentCode, departmentName, location, active }`)
- `PUT /api/departments/{id}` — Update / activate / deactivate department
- `DELETE /api/departments/{id}` — Delete department (rejected by backend if employees exist)

### 2. Employees (`/api/employees`)
- `GET /api/employees` — List all employees
- `GET /api/employees/{id}` — Get employee by ID
- `POST /api/employees` — Create employee (`{ employeeCode, firstName, lastName, email, phone, designation, joiningDate, departmentId, status }`)
- `PUT /api/employees/{id}` — Update / activate / deactivate employee
- `DELETE /api/employees/{id}` — Delete employee (rejected by backend if leave/attendance history exists)

### 3. Leave Types (`/api/leave-types`)
- `GET /api/leave-types` — List all leave types
- `GET /api/leave-types/{id}` — Get leave type by ID
- `POST /api/leave-types` — Create leave type (`{ leaveCode, leaveName, annualQuota, description, active }`)
- `PUT /api/leave-types/{id}` — Update / activate / deactivate leave type
- `DELETE /api/leave-types/{id}` — Delete leave type

### 4. Leave Requests (`/api/leave-requests`)
- `GET /api/leave-requests` — List all leave requests
- `GET /api/leave-requests/{id}` — Get leave request by ID
- `POST /api/leave-requests` — Submit leave application (`{ employeeId, leaveTypeId, fromDate, toDate, totalDays, reason, status }`)
- `PUT /api/leave-requests/{id}` — Approve, reject, or cancel leave request with `reviewRemarks`
- `DELETE /api/leave-requests/{id}` — Delete leave request

### 5. Attendance (`/api/attendance`)
- `GET /api/attendance` — List all attendance records
- `GET /api/attendance/{id}` — Get attendance record by ID
- `POST /api/attendance` — Record daily attendance (`{ employeeId, attendanceDate, checkInTime, checkOutTime, attendanceStatus, remarks }`)
- `PUT /api/attendance/{id}` — Correct/update attendance record
- `DELETE /api/attendance/{id}` — Delete attendance record

---

## Project Modules & Features

- **Dashboard (`/dashboard`)**: Live KPI cards (Total/Active Employees, Departments, Pending Leaves, Present/Absent Today), Attendance Overview chart, Leave Status chart, Department Headcount chart, Quick Actions, and Recent Leave Requests table.
- **Departments (`/departments`)**: Search, status filter, sorting, pagination, add/edit modal, detail view with assigned employees, activate/deactivate, and deletion with backend error handling.
- **Employees (`/employees`, `/employees/:id`)**: Table view & department-wise grouped view, search (code/name/email), department & status filters, add/edit modal with validations, deactivate/delete, and full Employee Details page (personal, department, employment, leave history, attendance history, monthly summary).
- **Leave Types (`/leave-types`)**: Full CRUD, search, status filter, quota configuration, and active/inactive toggle.
- **Leave Management**:
  - **Apply Leave (`/leave-management/apply`)**: Active employees & active leave types only, automatic inclusive calendar-day calculation, cross-field date validation, backend overlap error display.
  - **Leave Requests Queue (`/leave-management/requests`)**: Multi-filter review queue, Approve/Reject/Cancel with confirmation dialog & review remarks.
  - **Leave History (`/leave-management/history`)**: Filterable by employee, leave type, status, and date range.
  - **Leave Details (`/leave-management/details/:id`)**: Full request breakdown and status actions.
- **Attendance Management**:
  - **Daily Attendance (`/attendance/daily`)**: Entry & correction form with time-range validation, duplicate-entry warning & backend conflict handling, searchable/filterable table.
  - **Monthly Attendance (`/attendance/monthly`)**: Employee/month/year selectors, KPI counts, color-coded monthly calendar grid, and detailed records table.
- **Reports (`/reports`)**: 5 HR reports computed from the 5 entities with filters, Chart.js visualizations, and CSV export.
- **Settings (`/settings`)**: UI display preferences and live Spring Boot backend connectivity tester.
