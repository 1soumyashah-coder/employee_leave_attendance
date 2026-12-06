-- =====================================================================
-- Sample data. Run AFTER the tables exist (after schema.sql or after the
-- first start of the Spring Boot app). Dates are relative to today so the
-- dashboard always shows current values.
-- =====================================================================
USE hr_leave_attendance;

INSERT INTO departments (department_id, department_code, department_name, location, active) VALUES
 (1, 'IT',  'Information Technology', 'Bengaluru', 1),
 (2, 'HR',  'Human Resources',        'Bengaluru', 1),
 (3, 'FIN', 'Finance',                'Mumbai',    1),
 (4, 'OPS', 'Operations',             'Chennai',   1);

INSERT INTO employees (employee_id, employee_code, first_name, last_name, email, phone, designation, joining_date, department_id, status) VALUES
 (1, 'EMP001', 'Aarav',    'Sharma', 'aarav.sharma@example.com',   '9876543210', 'Software Engineer',  '2022-06-15', 1, 'ACTIVE'),
 (2, 'EMP002', 'Priya',    'Nair',   'priya.nair@example.com',     '9876543211', 'HR Executive',       '2021-03-01', 2, 'ACTIVE'),
 (3, 'EMP003', 'Rohan',    'Mehta',  'rohan.mehta@example.com',    '9876543212', 'Accountant',         '2020-09-10', 3, 'ACTIVE'),
 (4, 'EMP004', 'Sneha',    'Reddy',  'sneha.reddy@example.com',    '9876543213', 'Operations Manager', '2019-01-20', 4, 'ACTIVE'),
 (5, 'EMP005', 'Karthik',  'Iyer',   'karthik.iyer@example.com',   '9876543214', 'QA Engineer',        '2023-02-06', 1, 'ACTIVE'),
 (6, 'EMP006', 'Ananya',   'Das',    'ananya.das@example.com',     '9876543215', 'HR Manager',         '2018-07-23', 2, 'ACTIVE'),
 (7, 'EMP007', 'Vikram',   'Singh',  'vikram.singh@example.com',   '9876543216', 'Financial Analyst',  '2022-11-14', 3, 'ACTIVE'),
 (8, 'EMP008', 'Meera',    'Joshi',  'meera.joshi@example.com',    '9876543217', 'Support Executive',  '2021-08-02', 4, 'INACTIVE');

INSERT INTO leave_types (leave_type_id, leave_code, leave_name, annual_quota, description, active) VALUES
 (1, 'AL', 'Annual Leave', 18, 'Paid planned leave',            1),
 (2, 'SL', 'Sick Leave',   12, 'Leave for illness or treatment', 1),
 (3, 'CL', 'Casual Leave',  8, 'Short leave for personal work', 1),
 (4, 'UL', 'Unpaid Leave',  0, 'Leave without pay',             1);

INSERT INTO leave_requests (employee_id, leave_type_id, from_date, to_date, total_days, reason, status, reviewed_by, review_remarks, applied_date) VALUES
 (1, 1, DATE_ADD(CURDATE(), INTERVAL 10 DAY), DATE_ADD(CURDATE(), INTERVAL 12 DAY), 3, 'Family function',      'PENDING',   NULL,         NULL,                       DATE_SUB(CURDATE(), INTERVAL 1 DAY)),
 (2, 2, DATE_SUB(CURDATE(), INTERVAL 20 DAY), DATE_SUB(CURDATE(), INTERVAL 19 DAY), 2, 'Fever and rest',       'APPROVED',  'HR Manager', 'Get well soon',            DATE_SUB(CURDATE(), INTERVAL 22 DAY)),
 (3, 3, DATE_ADD(CURDATE(), INTERVAL 5 DAY),  DATE_ADD(CURDATE(), INTERVAL 5 DAY),  1, 'Personal work',         'REJECTED',  'HR Manager', 'Quarter-end workload',     DATE_SUB(CURDATE(), INTERVAL 2 DAY)),
 (5, 1, DATE_ADD(CURDATE(), INTERVAL 20 DAY), DATE_ADD(CURDATE(), INTERVAL 24 DAY), 5, 'Vacation',              'CANCELLED', 'HR Manager', 'Plans changed',          DATE_SUB(CURDATE(), INTERVAL 5 DAY)),
 (4, 3, DATE_ADD(CURDATE(), INTERVAL 3 DAY),  DATE_ADD(CURDATE(), INTERVAL 4 DAY),  2, 'Medical appointment',   'PENDING',   NULL,         NULL,                       CURDATE()),
 (1, 1, DATE_SUB(CURDATE(), INTERVAL 40 DAY), DATE_SUB(CURDATE(), INTERVAL 38 DAY), 3, 'Wedding in the family', 'APPROVED',  'HR Manager', 'Approved',                 DATE_SUB(CURDATE(), INTERVAL 45 DAY));

INSERT INTO attendance (employee_id, attendance_date, check_in, check_out, attendance_status, remarks) VALUES
 (1, CURDATE(), '09:05:00', '18:10:00', 'PRESENT',  NULL),
 (2, CURDATE(), '09:00:00', '18:00:00', 'PRESENT',  NULL),
 (3, CURDATE(), '09:10:00', '13:30:00', 'HALF_DAY', 'Left early for appointment'),
 (4, CURDATE(), NULL,       NULL,       'ABSENT',   'No information received'),
 (5, CURDATE(), '09:20:00', '18:00:00', 'PRESENT',  NULL),
 (7, CURDATE(), '09:02:00', '18:05:00', 'PRESENT',  NULL),
 (1, DATE_SUB(CURDATE(), INTERVAL 1 DAY), '09:00:00', '18:00:00', 'PRESENT', NULL),
 (2, DATE_SUB(CURDATE(), INTERVAL 1 DAY), '09:15:00', '18:20:00', 'PRESENT', NULL),
 (3, DATE_SUB(CURDATE(), INTERVAL 1 DAY), '09:00:00', '18:00:00', 'PRESENT', NULL),
 (1, DATE_SUB(CURDATE(), INTERVAL 2 DAY), '09:10:00', '18:05:00', 'PRESENT', NULL),
 (2, DATE_SUB(CURDATE(), INTERVAL 2 DAY), '09:00:00', '18:00:00', 'PRESENT', NULL),
 (3, DATE_SUB(CURDATE(), INTERVAL 2 DAY), NULL,       NULL,       'ABSENT',  'Unplanned absence');
