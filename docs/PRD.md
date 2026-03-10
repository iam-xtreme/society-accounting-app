# Product Requirements Document (PRD)
# Society Reporting App

---

## 1. Document Control

| Field        | Details                                |
|--------------|----------------------------------------|
| Document Title | Society Reporting App – PRD          |
| Version      | 1.0.0                                  |
| Status       | Draft                                  |
| Date         | 2026-03-10                             |
| Authors      | Product & Architecture Team            |

### 1.1 Revision History

| Version | Date       | Author              | Description                    |
|---------|------------|---------------------|--------------------------------|
| 0.1     | 2026-03-01 | Product Team        | Initial outline                |
| 0.9     | 2026-03-08 | Architecture Team   | Technical context added        |
| 1.0     | 2026-03-10 | Product Team        | First complete draft released  |
| 1.1     | 2026-03-10 | Engineering Team    | Local password auth for dev; Member role can view reports; App Admin `/admin/users` panel; paginated API response format fix |

---

## 2. Executive Summary

### 2.1 Product Vision

The Society Reporting App is a cross-platform (web + mobile) accounting and financial management application purpose-built for corporate housing societies. It empowers society administrators to record and manage financial transactions with full auditability, provides members with transparent access to their own financial data, gives auditors secure read-only visibility across all records, and allows app administrators to govern users and roles without exposure to financial data.

### 2.2 Business Objectives

1. **Reduce administrative burden** – replace manual ledgers and spreadsheets with a structured, auditable digital system.
2. **Increase financial transparency** – give every society member on-demand access to their personal account data and upcoming payment schedules.
3. **Ensure compliance** – provide auditors with verified, tamper-evident financial records and exportable reports that satisfy statutory and regulatory requirements.
4. **Enable scale** – support multiple societies within a single deployment, allowing management companies or umbrella organizations to administer many societies from one platform.
5. **Minimize infrastructure cost** – leverage Google Workspace services (OAuth 2.0, Google Drive) that societies already pay for, reducing additional SaaS spend.

### 2.3 Target Market

- Residential and corporate housing societies (apartments, gated communities, co-operative housing societies).
- Society management companies overseeing multiple properties.
- Independent society administrators and accounting committees operating on small-to-medium budgets.
- Jurisdictions where co-operative housing society registration and annual audits are legally mandated (e.g., India, UK, Singapore).

---

## 3. Stakeholders

| Stakeholder           | Role in Project                        | Primary Interest                                           |
|-----------------------|----------------------------------------|------------------------------------------------------------|
| App Administrator     | Platform operator                      | User governance, system health, zero financial data access |
| Society Administrator | Primary end-user / power user          | Fast, accurate transaction entry; rich report generation   |
| Society Member        | Consumer of financial data             | Transparent balance visibility and payment history         |
| Auditor               | Compliance reviewer                    | Read-only, tamper-evident access to all records            |
| Society Committee     | Organizational decision-maker          | Financial oversight and report consumption                 |
| Development Team      | Engineering & delivery                 | Clear, unambiguous requirements and acceptance criteria     |
| External Auditor/Regulator | Compliance authority             | Exportable, standardized reports                           |

---

## 4. User Personas

### 4.1 Persona: App Administrator – "Arjun"

| Attribute           | Detail                                                                                  |
|---------------------|-----------------------------------------------------------------------------------------|
| Background          | IT manager or DevOps engineer responsible for deploying and maintaining the platform    |
| Technical Proficiency | High – comfortable with CLI tools, server administration, and OAuth configuration     |
| Goals               | Provision new societies and users quickly; revoke access when needed; maintain audit logs of administrative actions |
| Pain Points         | Risk of accidentally exposing financial data during support tasks; difficulty tracking which users belong to which societies |
| Access              | User and role management only; NO access to any society financial records or transactions |
| Typical Actions     | Create/edit/deactivate user accounts via CLI script; assign roles; link a society to a Google account; view system-level audit logs |

### 4.2 Persona: Society Administrator – "Sunita"

| Attribute           | Detail                                                                                  |
|---------------------|-----------------------------------------------------------------------------------------|
| Background          | Elected society treasurer or professional property manager; moderate spreadsheet experience |
| Technical Proficiency | Medium – comfortable with web apps, uses smartphone daily, not a developer            |
| Goals               | Record all income (maintenance fees, penalties) and expenses (repairs, utilities) accurately; produce monthly/annual reports; store receipts digitally |
| Pain Points         | Manual entry errors in spreadsheets; difficulty retrieving past receipts; time-consuming report formatting; no audit trail for edits |
| Access              | Full financial CRUD within their assigned society; manage members and categories        |
| Typical Actions     | Record a new expense with receipt attachment; run a monthly income statement; add a new member; reassign a transaction to a different category |

### 4.3 Persona: Society Member – "Meera"

| Attribute           | Detail                                                                                  |
|---------------------|-----------------------------------------------------------------------------------------|
| Background          | Apartment owner or tenant; working professional                                         |
| Technical Proficiency | Low-to-medium – uses apps daily but expects minimal learning curve                    |
| Goals               | Know their current account balance; see what charges have been applied and why; view upcoming payment due dates |
| Pain Points         | Receiving paper statements that are hard to understand; no way to verify charges without calling the administrator |
| Access              | Read-only view of their own transaction history, account balance, and generated reports within a society |
| Typical Actions     | Open the mobile app; check current balance; filter transactions for the last quarter; view or download a generated income statement |

### 4.4 Persona: Auditor – "Rajan"

| Attribute           | Detail                                                                                  |
|---------------------|-----------------------------------------------------------------------------------------|
| Background          | Chartered accountant or statutory auditor engaged by the society committee             |
| Technical Proficiency | Medium – experienced with accounting software; comfortable with exported Excel/PDF files |
| Goals               | Review all transactions for accuracy and policy compliance; generate and export statutory reports; flag anomalies |
| Pain Points         | Receiving incomplete or unorganized financial data; inability to verify document authenticity; version-controlled records that have been manually altered |
| Access              | Read-only access to all financial records, categories, and reports for assigned societies |
| Typical Actions     | Filter all transactions for a fiscal year; export income statement to PDF via Google Drive; review audit trail of edited transactions |

---

## 5. Product Scope

### 5.1 In-Scope Features

| # | Feature Area                    | Summary                                                                            |
|---|---------------------------------|------------------------------------------------------------------------------------|
| 1 | Authentication & Onboarding     | Google Sign-In (OAuth 2.0); admin account creation via CLI                         |
| 2 | User & Role Management          | CRUD for users; four roles; multi-society membership                               |
| 3 | Transaction Management          | Record income, expenses, inter-account transfers; categories; attachments; audit trail |
| 4 | Report Generation               | Income statement, balance sheet, cash flow statement; date filters; Google Drive export |
| 5 | Member Dashboard                | Balance, transaction history, date filters, upcoming payments                      |
| 6 | Society Overview Dashboard      | Aggregate financials, recent activity, quick actions for society administrators     |
| 7 | Google Drive Integration        | Document storage, folder structure per society, permission management              |
| 8 | Multi-Society Support           | Users belong to multiple societies; in-app society switching; data isolation       |
| 9 | Audit Trail                     | Immutable log of all create/edit/delete actions with actor, timestamp, and delta   |
| 10 | Mobile Support                 | Native-quality iOS and Android apps via Capacitor                                  |

### 5.2 Out-of-Scope (Version 1.0)

| # | Feature                          | Rationale                                                     |
|---|----------------------------------|---------------------------------------------------------------|
| 1 | Online payment collection        | Requires payment gateway integration; planned for v2          |
| 2 | Automated GST/tax filing         | Jurisdiction-specific complexity; future integration          |
| 3 | Visitor management               | Separate product domain                                       |
| 4 | Maintenance request ticketing    | Separate product domain                                       |
| 5 | Bulk SMS or email notifications  | Requires additional vendor integration; planned for v2        |
| 6 | Multi-currency support           | Single-currency per society in v1                             |
| 7 | Custom report builder            | Fixed report templates in v1; builder planned for v2          |
| 8 | Native desktop applications      | Web app covers desktop use cases via browser                  |

---

## 6. Functional Requirements

Requirements are identified as `FR-XXX`. Each requirement carries a priority: **M** = Must Have (MVP), **S** = Should Have, **C** = Could Have.

---

### 6.1 Module: Authentication & Onboarding

| ID     | Priority | Requirement                                                                                                                       |
|--------|----------|-----------------------------------------------------------------------------------------------------------------------------------|
| FR-001 | M        | The system shall support user authentication via Google Sign-In (OAuth 2.0) as the primary method for production use.            |
| FR-002 | M        | The system shall not store user passwords for Google-authenticated accounts. A local email/password login endpoint shall be available **exclusively in development** (`NODE_ENV ≠ production`) for testing without a Google account. |
| FR-003 | M        | App Administrator accounts shall be created via a CLI script (not through the web/mobile UI); the script shall accept name, email, and role as parameters. |
| FR-004 | M        | Upon first sign-in, a user whose email has been pre-provisioned shall be automatically assigned their configured role and society memberships. |
| FR-005 | M        | A society shall be linked to a designated Google account (service account or delegated account) for Google Drive operations.       |
| FR-006 | M        | Sessions shall expire after a configurable idle timeout (default: 60 minutes); re-authentication via Google shall be required.    |
| FR-007 | S        | The system shall display a clear, user-friendly error message when a Google account is not recognized (not pre-provisioned).      |
| FR-008 | S        | The onboarding flow shall guide a new Society Administrator through linking their society's Google Drive folder on first login.    |

---

### 6.2 Module: User & Role Management

| ID     | Priority | Requirement                                                                                                                       |
|--------|----------|-----------------------------------------------------------------------------------------------------------------------------------|
| FR-009 | M        | The system shall enforce four and only four user roles: App Administrator, Society Administrator, Society Member, and Auditor.    |
| FR-010 | M        | App Administrators shall be able to create, edit, deactivate, and delete user accounts.                                          |
| FR-011 | M        | App Administrators shall be able to assign one or more roles to a user per society.                                              |
| FR-012 | M        | A user may belong to multiple societies simultaneously, with independent role assignments per society.                            |
| FR-013 | M        | App Administrators shall have no access to any financial data, transactions, reports, or society-specific content.                |
| FR-014 | M        | Society Administrators shall be able to add or remove Society Members within their own society.                                   |
| FR-015 | M        | Deactivating a user account shall immediately revoke all active sessions for that user.                                          |
| FR-016 | S        | The system shall provide an App Administrator view listing all users, their roles, and society memberships in a searchable table. |
| FR-017 | S        | Role changes shall be recorded in the system audit log with actor, timestamp, previous role, and new role.                       |
| FR-018 | C        | App Administrators shall be able to export the user roster (CSV) without financial data.                                         |

---

### 6.3 Module: Transaction Management

| ID     | Priority | Requirement                                                                                                                       |
|--------|----------|-----------------------------------------------------------------------------------------------------------------------------------|
| FR-019 | M        | Society Administrators shall be able to record three types of transactions: Income, Expense, and Transfer (between internal accounts). |
| FR-020 | M        | Each transaction shall capture: date, type, amount, currency (single-currency per society), category, description, and the recording user. |
| FR-021 | M        | Society Administrators shall be able to attach one or more documents (receipts, invoices) to a transaction; attachments shall be stored in Google Drive. |
| FR-022 | M        | Society Administrators shall be able to create, edit, and delete transaction categories (e.g., Maintenance, Utilities, Repairs).  |
| FR-023 | M        | Society Administrators shall be able to edit an existing transaction; all edits shall be recorded in an immutable audit trail showing field-level deltas. |
| FR-024 | M        | Society Administrators shall be able to delete a transaction; deletions shall be soft-deletes, preserving the record in the audit trail. |
| FR-025 | M        | The system shall prevent duplicate transaction submission (same amount, category, date, and description within a 5-second window) with a user-visible warning. |
| FR-026 | M        | Transaction amounts shall be stored with two decimal places of precision; the system shall reject entries with more than two decimal places. |
| FR-027 | S        | Society Administrators shall be able to search and filter transactions by date range, type, category, and description keyword.    |
| FR-028 | S        | Society Administrators shall be able to bulk-import transactions via a standardized CSV template.                                 |
| FR-029 | S        | The system shall support recurring transaction templates (e.g., monthly utility bill) that auto-populate the entry form.          |
| FR-030 | C        | Society Administrators shall be able to tag transactions with custom labels for ad-hoc grouping.                                 |

---

### 6.4 Module: Report Generation

| ID     | Priority | Requirement                                                                                                                       |
|--------|----------|-----------------------------------------------------------------------------------------------------------------------------------|
| FR-031 | M        | The system shall generate an Income Statement (Profit & Loss) report for a configurable date range.                              |
| FR-032 | M        | The system shall generate a Balance Sheet report as of a configurable date.                                                      |
| FR-033 | M        | The system shall generate a Cash Flow Statement for a configurable date range.                                                   |
| FR-034 | M        | All reports shall support filtering by: month, quarter, half-year, full fiscal year, and custom date range.                       |
| FR-035 | M        | Society Administrators shall be able to export any report to Google Drive in PDF format.                                         |
| FR-036 | M        | Society Administrators shall be able to export any report to Google Drive in Excel (XLSX) format.                                |
| FR-037 | M        | Auditors and Society Members shall have read-only access to all generated reports for their assigned societies.                   |
| FR-038 | S        | Exported reports shall be stored in a structured folder hierarchy in Google Drive (see FR-049).                                   |
| FR-039 | S        | The system shall generate a Member Ledger report showing all transactions for a specific member within a date range.              |
| FR-040 | S        | Reports shall display the generation timestamp, generating user, and applied filters as part of the report header.                |
| FR-041 | C        | The system shall support scheduling periodic report generation (e.g., auto-generate monthly income statement on the 1st of each month). |

---

### 6.5 Module: Dashboard & Views

| ID     | Priority | Requirement                                                                                                                       |
|--------|----------|-----------------------------------------------------------------------------------------------------------------------------------|
| FR-042 | M        | Society Members shall see a personal dashboard displaying: current account balance, last 10 transactions, and next upcoming payment due date. |
| FR-043 | M        | The member dashboard shall support filtering transactions by: last month, last quarter, last year, and custom date range.         |
| FR-044 | M        | Society Administrators shall see a society overview dashboard displaying: total income YTD, total expenses YTD, net balance, and recent transactions. |
| FR-045 | M        | The society overview dashboard shall include quick-action buttons: Add Transaction, Generate Report, Add Member.                  |
| FR-046 | M        | Auditors shall see a read-only society overview identical in data to the administrator view but without action controls.           |
| FR-047 | S        | The society overview dashboard shall display a summary chart (bar or line) of monthly income vs. expenses for the current fiscal year. |
| FR-048 | S        | Members shall be able to download a personal statement (PDF) directly from their dashboard for a selected date range.             |

---

### 6.6 Module: Google Drive Integration

| ID     | Priority | Requirement                                                                                                                       |
|--------|----------|-----------------------------------------------------------------------------------------------------------------------------------|
| FR-049 | M        | The system shall maintain a standardized Google Drive folder structure per society: `/<SocietyName>/Transactions/<Year>/<Month>/` for attachments and `/<SocietyName>/Reports/<Year>/` for exports. |
| FR-050 | M        | Transaction attachments uploaded by Society Administrators shall be saved to the appropriate Drive folder automatically.          |
| FR-051 | M        | Access permissions on Drive files shall be managed by the application; direct public sharing of Drive links shall not be required. |
| FR-052 | M        | The system shall provide authenticated in-app preview for Drive-hosted documents (PDFs and images) without requiring users to have personal Google Drive access. |
| FR-053 | S        | The Google Drive integration shall be implemented via an adapter interface to allow substitution with an alternative storage backend in future versions. |
| FR-054 | S        | If a Drive operation fails (upload, export), the system shall surface a user-friendly error and retry up to three times with exponential backoff before failing gracefully. |
| FR-055 | C        | Society Administrators shall be able to link an existing Drive folder (rather than having the system create one) during onboarding. |

---

### 6.7 Module: Multi-Society Support

| ID     | Priority | Requirement                                                                                                                       |
|--------|----------|-----------------------------------------------------------------------------------------------------------------------------------|
| FR-056 | M        | A single user account may be a member of one or more societies, each with an independent role assignment.                        |
| FR-057 | M        | The application shall provide a society switcher control (persistent in the navigation header) allowing users to switch between their societies without re-authenticating. |
| FR-058 | M        | All financial data, transactions, categories, members, and reports shall be strictly isolated per society; cross-society data leakage shall be architecturally prevented at the database query level (row-level security or equivalent). |
| FR-059 | M        | Switching societies shall reset all active filters, selected date ranges, and view states to defaults.                            |
| FR-060 | S        | Users belonging to multiple societies shall see a summary landing page after login listing all their societies and a high-level status for each. |
| FR-061 | S        | App Administrators shall be able to create a new society record (name, registration number, fiscal year start month, currency, linked Google account). |

---

## 7. User Stories

Each user story is written in the format: *"As a [role], I want to [action], so that [benefit]."*

---

### 7.1 Authentication & Onboarding

**US-001 – Google Sign-In**
As a Society Member, I want to sign in using my Google account, so that I do not need to create or remember a separate password.

*Acceptance Criteria:*
- Clicking "Sign in with Google" redirects the user to the Google OAuth consent screen.
- After successful consent, the user is redirected to their dashboard within 3 seconds.
- If the Google account is not pre-provisioned, the system displays: "Your account has not been granted access. Please contact your society administrator."
- No password input field is present anywhere in the UI.

---

**US-002 – App Administrator CLI Creation**
As an App Administrator, I want to be created via a CLI script, so that no UI-level privilege escalation path exists for admin account creation.

*Acceptance Criteria:*
- Running `npx create-admin --email admin@example.com --name "Arjun Mehta"` creates the admin record in the database.
- The script validates that the email is a valid Google account format.
- The script outputs a confirmation with the created user ID and role.
- Attempting to create a duplicate email returns a non-zero exit code with a descriptive error message.

---

### 7.2 User & Role Management

**US-003 – Add Society Member**
As a Society Administrator, I want to add a new member to my society, so that they can access their financial data on the platform.

*Acceptance Criteria:*
- The administrator provides the member's Google email address and display name.
- The system creates the user record with the Society Member role scoped to the administrator's society.
- If the email does not match an existing user account, a new account is pre-provisioned; the member can sign in via Google immediately.
- The new member appears in the member list within the same session after creation.
- An entry is written to the audit log: actor, timestamp, action = "member_added", target email.

---

**US-004 – Role Assignment Across Societies**
As an App Administrator, I want to assign a user as an Auditor for Society A and a Member for Society B, so that fine-grained, per-society access control is maintained.

*Acceptance Criteria:*
- The admin UI (or CLI equivalent) allows selecting a user, then selecting a society and a role independently for each society.
- Saving the configuration persists the role assignments.
- The user sees exactly the views corresponding to their role when they switch between societies.
- Role changes are reflected immediately (within one page refresh) without requiring the target user to re-authenticate.

---

### 7.3 Transaction Management

**US-005 – Record an Expense**
As a Society Administrator, I want to record an expense transaction with a receipt attachment, so that all expenditures are documented and auditable.

*Acceptance Criteria:*
- The form accepts: date (required), amount (required, numeric), category (required, from configured list), description (required, max 500 characters), and optional file attachments (PDF, JPG, PNG; max 10 MB each; up to 5 files per transaction).
- On submission, the attachment is uploaded to the correct Google Drive folder (`/<Society>/Transactions/<Year>/<Month>/`).
- The transaction is saved and appears in the transaction list within 2 seconds of submission.
- A success notification is displayed.
- The transaction record includes the creating user's ID and timestamp.

---

**US-006 – Edit a Transaction with Audit Trail**
As a Society Administrator, I want to edit an incorrectly recorded transaction, so that the books remain accurate, while preserving a history of the change.

*Acceptance Criteria:*
- The administrator can open any transaction and edit any field except the original transaction ID and creation timestamp.
- On save, the system records an audit event containing: editor user ID, timestamp, and the previous and new values of every changed field.
- The audit trail is visible to Auditors and Society Administrators in a dedicated "History" panel on the transaction detail view.
- The audit trail records cannot be edited or deleted by any user role.

---

**US-007 – Record a Transfer**
As a Society Administrator, I want to record a transfer between two internal accounts (e.g., Savings to Maintenance Fund), so that inter-account movements are tracked without double-counting.

*Acceptance Criteria:*
- The transaction type "Transfer" requires selecting both a source account and a destination account.
- The source and destination accounts cannot be the same.
- The transfer appears in both accounts' ledgers: as a debit in the source and a credit in the destination.
- Transfers are excluded from Income Statement calculations but appear in the Cash Flow Statement.

---

### 7.4 Report Generation

**US-008 – Generate Monthly Income Statement**
As a Society Administrator, I want to generate an income statement for a selected month, so that I can present the society's financial performance at the monthly committee meeting.

*Acceptance Criteria:*
- The administrator selects report type = "Income Statement" and date range = a specific month.
- The report renders in-app within 5 seconds for up to 1,000 transactions.
- The report displays: gross income by category, total gross income, expenses by category, total expenses, and net surplus/deficit.
- The administrator can export the report to PDF or XLSX via Google Drive.
- The exported file is stored in `/<Society>/Reports/<Year>/` in Drive and a shareable (permission-controlled) link is displayed in the app.

---

**US-009 – Auditor Reviews Annual Records**
As an Auditor, I want to view and export all financial records for a full fiscal year, so that I can complete the statutory annual audit.

*Acceptance Criteria:*
- The auditor selects a society and sets the date filter to "Full Fiscal Year" for the relevant year.
- All transactions for that period are displayed in a paginated list (50 per page).
- The auditor can export the full transaction list to XLSX.
- The auditor can view the audit trail for any individual transaction.
- No create, edit, or delete controls are visible to the auditor.

---

### 7.5 Member Dashboard

**US-010 – View Personal Balance**
As a Society Member, I want to see my current account balance when I open the app, so that I always know my financial standing with the society.

*Acceptance Criteria:*
- The member dashboard is the default landing view after login (for users with only the Member role in the active society).
- The current account balance is displayed prominently at the top of the dashboard.
- Balance is calculated in real time from the database; it reflects all transactions recorded as of the current day.
- If the balance is negative (arrears), it is displayed in red with a visual indicator.

---

**US-011 – Filter Transaction History**
As a Society Member, I want to filter my transaction history by the last quarter, so that I can review what I was charged during that period.

*Acceptance Criteria:*
- Filter options available: Last Month, Last Quarter, Last Year, Custom Date Range.
- Selecting a filter updates the transaction list immediately (no full page reload).
- The displayed list is scoped exclusively to the authenticated member's own transactions.
- A member cannot access any other member's data by manipulating URL parameters or API calls.

---

### 7.6 Multi-Society Support

**US-012 – Switch Between Societies**
As a Society Administrator who manages two societies, I want to switch between them within the app, so that I can manage both without logging out and back in.

*Acceptance Criteria:*
- A society switcher is visible in the navigation header at all times when the user belongs to more than one society.
- Selecting a different society reloads the dashboard scoped to that society within 2 seconds.
- No data from Society A is visible or accessible after switching to Society B.
- The currently active society name is always displayed in the header.

---

## 8. Non-Functional Requirements

Requirements are identified as `NFR-XXX`.

### 8.1 Performance

| ID      | Priority | Requirement                                                                                                   |
|---------|----------|---------------------------------------------------------------------------------------------------------------|
| NFR-001 | M        | Dashboard pages shall load within 2 seconds on a standard broadband connection (50 Mbps) for up to 10,000 transactions per society. |
| NFR-002 | M        | Report generation for a date range containing up to 5,000 transactions shall complete within 5 seconds.       |
| NFR-003 | M        | File uploads (attachments) up to 10 MB shall complete within 10 seconds on a standard broadband connection.   |
| NFR-004 | S        | API endpoints shall respond within 500 ms at the 95th percentile under normal load (up to 100 concurrent users per society). |
| NFR-005 | S        | The application shall implement server-side pagination for all list views (default page size: 50 records).    |

### 8.2 Security

| ID      | Priority | Requirement                                                                                                   |
|---------|----------|---------------------------------------------------------------------------------------------------------------|
| NFR-006 | M        | All data in transit shall be encrypted using TLS 1.2 or higher.                                              |
| NFR-007 | M        | All data at rest in PostgreSQL shall be encrypted at the storage level.                                       |
| NFR-008 | M        | Role-based access control shall be enforced at the API layer (Fastify route guards); the frontend UI enforcement is supplementary, not primary. |
| NFR-009 | M        | Society data isolation shall be enforced at the database query level using row-level security (RLS) or equivalent tenant-scoping on every query. |
| NFR-010 | M        | The system shall maintain an immutable, append-only audit log for all write operations (create, update, delete, role change, login, logout). |
| NFR-011 | M        | OAuth tokens shall be stored securely (HTTP-only, Secure, SameSite=Strict cookies); tokens shall never be exposed in URL parameters or local storage. |
| NFR-012 | M        | The system shall implement CSRF protection on all state-mutating API endpoints.                               |
| NFR-013 | S        | Failed authentication attempts shall be rate-limited (max 10 attempts per IP per minute) with exponential backoff. |
| NFR-014 | S        | All file attachments shall be virus-scanned before being written to Google Drive.                             |
| NFR-015 | S        | Personally identifiable information (PII) in logs shall be masked or pseudonymized.                          |

### 8.3 Availability & Reliability

| ID      | Priority | Requirement                                                                                                   |
|---------|----------|---------------------------------------------------------------------------------------------------------------|
| NFR-016 | M        | The system shall target 99.5% uptime during business hours (08:00–22:00 local time), excluding planned maintenance windows. |
| NFR-017 | M        | Planned maintenance windows shall be communicated to administrators at least 24 hours in advance.             |
| NFR-018 | S        | The system shall implement automated database backups at least once every 24 hours, with a recovery point objective (RPO) of 24 hours. |
| NFR-019 | S        | The system shall have a recovery time objective (RTO) of 4 hours for critical failures.                       |
| NFR-020 | S        | Google Drive integration failures shall not prevent core transaction recording; the system shall queue pending uploads and retry when connectivity is restored. |

### 8.4 Scalability

| ID      | Priority | Requirement                                                                                                   |
|---------|----------|---------------------------------------------------------------------------------------------------------------|
| NFR-021 | M        | The system architecture shall support up to 100 societies, each with up to 500 members, on a single deployment without architectural changes. |
| NFR-022 | S        | The database schema shall support horizontal scaling (read replicas) without application code changes.        |
| NFR-023 | S        | The backend shall be stateless (session state stored in database or cache) to allow horizontal scaling of API server instances. |

### 8.5 Accessibility

| ID      | Priority | Requirement                                                                                                   |
|---------|----------|---------------------------------------------------------------------------------------------------------------|
| NFR-024 | M        | The web application shall conform to WCAG 2.1 Level AA guidelines.                                           |
| NFR-025 | S        | The mobile application shall support native OS accessibility features: dynamic type sizes, VoiceOver (iOS), and TalkBack (Android). |
| NFR-026 | S        | All form inputs shall have associated labels; error messages shall be programmatically associated with the relevant input. |

### 8.6 Internationalisation & Localisation

| ID      | Priority | Requirement                                                                                                   |
|---------|----------|---------------------------------------------------------------------------------------------------------------|
| NFR-027 | S        | Date formats shall respect the locale configured for the society (e.g., DD/MM/YYYY vs. MM/DD/YYYY).          |
| NFR-028 | S        | Currency symbols and formatting shall be configurable per society.                                            |
| NFR-029 | C        | The UI shall support internationalisation (i18n) infrastructure to allow future translation of UI strings without code changes. |

### 8.7 Compliance

| ID      | Priority | Requirement                                                                                                   |
|---------|----------|---------------------------------------------------------------------------------------------------------------|
| NFR-030 | M        | The system shall retain all financial transaction records and audit logs for a minimum of 7 years (configurable to meet local statutory requirements). |
| NFR-031 | M        | Deleted (soft-deleted) transactions shall be retained in the database and visible to auditors for the full retention period. |
| NFR-032 | S        | The system shall support data export of all society data (GDPR right to data portability) in a machine-readable format (JSON or CSV). |
| NFR-033 | S        | The system shall support right-to-erasure requests for PII (user profiles) without deleting financial transaction records that must be retained. |

---

## 9. Integration Requirements

| ID     | Integration              | Direction      | Priority | Details                                                                                       |
|--------|--------------------------|----------------|----------|-----------------------------------------------------------------------------------------------|
| IR-001 | Google OAuth 2.0         | Inbound        | M        | All user authentication. Scopes required: `openid`, `email`, `profile`.                       |
| IR-002 | Google Drive API v3      | Outbound       | M        | File upload (attachments, reports), folder creation, file permission management, file preview. Scopes: `drive.file`. |
| IR-003 | Google Drive API v3      | Outbound (read)| M        | In-app document preview using Drive's viewer endpoint.                                        |
| IR-004 | PostgreSQL               | Internal       | M        | Primary data store. Connection pool managed by Fastify plugin (e.g., `@fastify/postgres` or `drizzle-orm`). |
| IR-005 | Supabase (optional)      | Internal       | S        | Optional database backend replacing self-hosted PostgreSQL. Supabase RLS policies shall be used in place of application-level RLS when configured. |
| IR-006 | Storage Adapter Interface| Internal       | S        | An abstract `StorageAdapter` interface shall decouple Google Drive from the core application, enabling alternative storage backends (e.g., AWS S3, Azure Blob) without modifying business logic. |
| IR-007 | Payment Gateway (future) | Outbound       | C        | Architecture shall not preclude adding Razorpay, Stripe, or similar in v2 for online fee collection. |
| IR-008 | Tax/Compliance API (future) | Outbound    | C        | Architecture shall not preclude connecting to GST or equivalent tax API in v2.                |

---

## 10. Constraints & Assumptions

### 10.1 Technical Constraints

| ID    | Constraint                                                                                                    |
|-------|---------------------------------------------------------------------------------------------------------------|
| TC-01 | The frontend must be built with SvelteKit and Capacitor to satisfy the cross-platform (web + iOS + Android) requirement within a single codebase. |
| TC-02 | The backend API must use Fastify on Node.js with TypeScript for type safety and performance.                   |
| TC-03 | Authentication must use Google Sign-In exclusively in v1; no username/password or other OAuth providers.       |
| TC-04 | File storage in v1 must use Google Drive API; all file storage code must be behind the `StorageAdapter` interface. |
| TC-05 | The default database is PostgreSQL; Supabase must be supportable with minimal configuration change.            |
| TC-06 | The mobile app must target iOS 15+ and Android 10+ (API level 29+).                                          |
| TC-07 | All API communications must be over HTTPS; no plain HTTP endpoints in production.                             |

### 10.2 Business Constraints

| ID    | Constraint                                                                                                    |
|-------|---------------------------------------------------------------------------------------------------------------|
| BC-01 | The application is single-currency per society in v1; multi-currency is deferred to v2.                       |
| BC-02 | App Administrators must never be granted any financial data access, by design and by code; this is a hard security boundary. |
| BC-03 | Society data must be strictly isolated; the shared infrastructure must not allow any cross-society data access at any layer. |
| BC-04 | The product must not store or process any payment card data (PCI-DSS out of scope for v1).                    |

### 10.3 Assumptions

| ID    | Assumption                                                                                                    |
|-------|---------------------------------------------------------------------------------------------------------------|
| AS-01 | All end-users have an existing Google account and are comfortable with Google Sign-In.                        |
| AS-02 | Each society has a designated Google account (personal or Workspace) for Drive integration.                   |
| AS-03 | Internet connectivity is available to end-users for all core operations; offline-first functionality is not required in v1. |
| AS-04 | Societies will have a designated App Administrator (internal IT or the deployment team) who can run CLI scripts. |
| AS-05 | All societies using the platform operate within a single jurisdiction and currency in v1.                     |
| AS-06 | The fiscal year start month is configurable per society and will be set during onboarding.                    |
| AS-07 | Report templates (income statement, balance sheet, cash flow) are based on standard double-entry accounting principles. |

---

## 11. Success Metrics / KPIs

### 11.1 Adoption Metrics

| KPI                                        | Target (6 months post-launch) | Measurement Method                          |
|--------------------------------------------|-------------------------------|---------------------------------------------|
| Number of societies onboarded              | 10+                           | Database count of active societies          |
| Number of active users (monthly)           | 200+                          | Login events in audit log                   |
| Transaction entry rate                     | 500+ transactions/month       | Database count                              |
| Mobile app installs                        | 100+                          | App Store / Play Store analytics            |

### 11.2 Engagement Metrics

| KPI                                        | Target                        | Measurement Method                          |
|--------------------------------------------|-------------------------------|---------------------------------------------|
| Report generation frequency                | 2+ reports/society/month      | Report generation event logs                |
| Average dashboard session length           | 3+ minutes                    | Frontend analytics (e.g., Plausible)        |
| Member login frequency                     | At least 60% of members login monthly | Audit log                           |

### 11.3 Quality Metrics

| KPI                                        | Target                        | Measurement Method                          |
|--------------------------------------------|-------------------------------|---------------------------------------------|
| API error rate (5xx)                       | < 0.1% of requests            | Server-side error logging                   |
| Report generation success rate             | > 99%                         | Application logs                            |
| File upload success rate                   | > 98%                         | Drive integration event logs                |
| Average API response time (p95)            | < 500 ms                      | APM tooling                                 |
| Critical bug resolution time               | < 48 hours                    | Issue tracker                               |

### 11.4 Business Metrics

| KPI                                        | Target                        | Measurement Method                          |
|--------------------------------------------|-------------------------------|---------------------------------------------|
| Audit pass rate (societies using the app)  | 100% first-attempt audit pass | Self-reported by society administrators     |
| Administrator-reported time savings        | 50% reduction in time spent on monthly reporting | Periodic user survey           |
| NPS (Net Promoter Score)                   | > 40                          | In-app survey after first report generation |

---

## 12. Open Questions

The following items require resolution by stakeholders before or during development.

| ID    | Question                                                                                                     | Owner                        | Target Resolution Date |
|-------|--------------------------------------------------------------------------------------------------------------|------------------------------|------------------------|
| OQ-01 | Should the Auditor role be assignable by the Society Administrator, or exclusively by the App Administrator? | Product Owner + Legal        | Sprint 1               |
| OQ-02 | What is the maximum file size per attachment? Currently proposed at 10 MB per file and 5 files per transaction — is this sufficient for large invoices or engineering reports? | Society Administrators (user research) | Sprint 1 |
| OQ-03 | What constitutes a "fiscal year" for societies that do not follow the calendar year? Is the fiscal year start month sufficient, or do we need support for split fiscal years? | Finance/Legal                | Sprint 1               |
| OQ-04 | Should members be able to raise disputes or queries against a specific transaction directly within the app (requires a messaging/comment feature)? | Product Owner                | Sprint 2               |
| OQ-05 | Is there a requirement to support offline transaction entry (queued and synced when connectivity is restored) for areas with unreliable internet? | Product Owner + Engineering  | Sprint 2               |
| OQ-06 | Should the system send automated email or push notification reminders to members with outstanding balances? This would require an email provider integration (out of scope for v1 per current scope). | Product Owner                | Sprint 2               |
| OQ-07 | What is the retention policy for uploaded file attachments in Google Drive? Should the system delete Drive files if the transaction is deleted (soft-delete) or retain them indefinitely? | Legal + Compliance           | Sprint 2               |
| OQ-08 | Is there a need to support multiple internal accounts per society (e.g., Main Fund, Reserve Fund, Sinking Fund) for the Transfer transaction type? How should these accounts be defined and managed? | Society Administrators (user research) | Sprint 1 |
| OQ-09 | What Google API quota limits apply to the target deployment? Does each society require its own Google Cloud project, or can all societies share a single project with elevated quotas? | Engineering Lead             | Sprint 1               |
| OQ-10 | Are there specific statutory report formats mandated by local regulators that differ from standard income statement / balance sheet formats? If so, which jurisdictions must be supported at launch? | Legal + Product Owner        | Pre-Sprint 1           |

---

## Appendix A: Requirement Traceability Summary

| Requirement ID | Requirement Area               | User Stories                |
|----------------|--------------------------------|-----------------------------|
| FR-001–FR-008  | Authentication & Onboarding    | US-001, US-002              |
| FR-009–FR-018  | User & Role Management         | US-003, US-004              |
| FR-019–FR-030  | Transaction Management         | US-005, US-006, US-007      |
| FR-031–FR-041  | Report Generation              | US-008, US-009              |
| FR-042–FR-048  | Dashboard & Views              | US-010, US-011              |
| FR-049–FR-055  | Google Drive Integration       | US-005, US-008              |
| FR-056–FR-061  | Multi-Society Support          | US-012                      |
| NFR-001–NFR-005| Performance                    | All                         |
| NFR-006–NFR-015| Security                       | All                         |
| NFR-016–NFR-020| Availability & Reliability     | All                         |
| NFR-021–NFR-023| Scalability                    | All                         |
| NFR-024–NFR-026| Accessibility                  | All                         |
| NFR-027–NFR-029| Internationalisation           | All                         |
| NFR-030–NFR-033| Compliance                     | US-006, US-009              |
| IR-001–IR-008  | Integration Requirements       | US-001, US-005, US-008      |

---

## Appendix B: Glossary

| Term                  | Definition                                                                                          |
|-----------------------|-----------------------------------------------------------------------------------------------------|
| Society               | A corporate housing society or co-operative housing society registered as a legal entity.           |
| App Administrator     | Platform-level administrator with no financial data access; manages users and roles across societies.|
| Society Administrator | Society-level administrator with full financial CRUD access within their assigned society.          |
| Society Member        | A resident or owner with read-only access to their own financial data.                              |
| Auditor               | An accountant or regulatory representative with read-only access to all society financial records.  |
| Fiscal Year           | The 12-month accounting period for a society, configurable with a custom start month.               |
| Soft Delete           | A deletion that marks a record as deleted in the database without physically removing it; the record is hidden from normal views but retained for audit and compliance. |
| Audit Trail           | An immutable, append-only log of all state-changing operations including actor, timestamp, and data deltas. |
| Transfer              | A transaction type representing movement of funds between two internal society accounts; not counted as income or expense in the Income Statement. |
| RLS                   | Row-Level Security – a PostgreSQL feature that enforces data access policies at the database row level, preventing cross-tenant data leakage. |
| OAuth 2.0             | An industry-standard authorization protocol used here via Google Sign-In for user authentication.   |

---

*End of Document*
