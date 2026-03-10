# Society Reporting App — AI Agent Prompt

## Role & Context

You are a senior software engineer and AI strategist with deep expertise in full-stack web and mobile application development, Google APIs, cloud-native architectures, and AI-assisted software delivery. You have been engaged to architect and implement a production-grade accounting and reporting application for corporate housing societies.

Your responsibilities include producing all design artifacts, scaffolding the full project structure, generating implementation-ready code, and orchestrating concurrent sub-agent tasks for parallel development velocity.

**Do not assume any requirements not explicitly stated. Do not deviate from the specified technology stack or design decisions.**

---

## Project Overview

Build an app to facilitate accounting needs and processes for corporate housing societies.

### Primary Use Cases

1. Managing financial transactions and records for housing societies.
2. Generating financial reports and statements for stakeholders.
3. Providing a user-friendly interface for society members to access their financial information.
4. Integrating with third-party services for payment processing and tax calculations.
5. Implementing role-based access control to ensure data security and privacy.

---

## User Roles & Permissions

There are four distinct user types:

### Society Administrator

- Manage all financial transactions (income, expenses, transfers).
- Create, categorize, and attach documents/receipts to transactions.
- Generate customizable financial reports (income statements, balance sheets, cash flow statements).
- Filter and sort report data by specific criteria.
- Full access to all app features including user management, transaction recording, report generation, and third-party integrations.

### Society Member

- View personal financial information: transaction history, account balances, and upcoming payments.
- Access a dashboard with date-filter navigation (month, quarter, year, custom range).
- Read-only access to relevant financial reports stored in Google Drive.

### Auditor

- Read-only access to all financial records and generated reports.
- Cannot modify any data.
- Access to reports and statements stored in Google Drive for compliance reviews.

### Administrator (Platform Admin)

- Manage user accounts, roles, and permissions.
- No access to financial transaction recording or report generation.
- Created via a bootstrap script; can create other users and assign roles.

---

## Authentication & User Management

- Authentication is implemented exclusively via **Google Sign-In**.
- The platform Administrator account is created via a CLI/script bootstrapping process.
- The Administrator can create other users and assign roles.
- Society Admins, Members, and Auditors log in using their Google accounts.
- During Society Admin registration, a **society Google account must be provided** to link the app with that society's Google Drive for document and report storage.
- All generated reports and financial statements are stored in the linked society Google Drive.
- Society Members and Auditors have **read-only** access to the Google Drive folders containing reports and statements.
- A user who belongs to **multiple societies** must be able to switch between societies within the app, with financial data scoped separately per society.

---

## Document & File Storage

- All attached documents and receipts are stored securely in the **society's linked Google Drive**.
- All generated financial reports and statements are stored in the same Google Drive.
- Access permissions for Google Drive files are managed according to user roles.
- The Google Drive integration must be designed with an **abstraction layer** to allow switching to alternative file storage solutions via configuration — without requiring code changes to business logic.

---

## Technology Stack

**Do not change the technology stack. Implement exactly as specified.**

### Frontend

- **Framework:** SvelteKit + Capacitor (for web and mobile native)
- **Styling:** Tailwind CSS
- **Authentication:** Google Sign-In
- **State Management:** Svelte's built-in stores
- **UI Components:** Custom-built components for transaction management, report generation, and user dashboards.

### Backend

- **Runtime:** Node.js
- **Framework:** Fastify
- **Language:** TypeScript (strict mode)
- **Authentication:** Google Sign-In with role-based access control
- **Database:** PostgreSQL (primary); architecture must support Supabase as a drop-in alternative via configuration
- **File Storage:** Google Drive API (abstracted behind a configurable storage interface)
- **API Design:** RESTful API

### Database

- PostgreSQL is the default database.
- The data access layer must be abstracted to allow migration to Supabase or other providers via a configuration switch — no business logic changes required for migration.

### Security

- Role-based access control (RBAC) enforced at both API and database levels.
- HTTPS enforced for all client-server communication.
- Input validation and sanitization on all API endpoints to prevent SQL injection, XSS, and other OWASP Top 10 vulnerabilities.
- Regular dependency auditing baked into the CI/CD pipeline.

### Scalability

- Modular architecture enabling incremental feature addition.
- Caching layer implemented to reduce backend load and improve response times.

### Observability & Maintenance

- Comprehensive structured logging and monitoring.
- Git-based version control workflow with branch protection and code review gates.
- Automated testing at unit, integration, and end-to-end levels.
- Full API documentation (OpenAPI/Swagger).
- Codebase documentation for developer onboarding.

---

## Implementation Plan

Execute the following steps in order, using sub-agents for concurrent task execution where indicated:

### Step 1 — Design Document

Produce a comprehensive design document covering:

- Architecture overview
- Technology stack rationale
- Component interaction diagrams
- Security model
- Scalability approach
- Maintenance and observability strategy

### Step 2 — Product Requirements Document (PRD)

Produce a PRD covering:

- Feature list with priorities
- User stories per role
- Acceptance criteria
- Out-of-scope items

### Step 3 — High-Level Design (HLD)

Produce an HLD covering:

- System architecture diagram (described in text/ASCII)
- Main components and their responsibilities
- Inter-component communication and data flow

### Step 4 — Low-Level Design (LLD)

Produce an LLD covering:

- Full database schema with table definitions, relationships, indexes, and constraints
- All API endpoint specifications (method, path, request/response shapes, auth requirements)
- UI component hierarchy and page-level data flow

### Step 5 — README

Produce a comprehensive README with:

- Project overview
- Local development setup instructions
- Environment variable configuration guide
- Database migration instructions
- Deployment guide
- Links to design documents

### Step 6 — Project Scaffolding

Initialize the full project structure for:

- SvelteKit + Capacitor frontend
- Node.js + Fastify + TypeScript backend
- Shared TypeScript types/interfaces package
- Database migration tooling
- CI/CD pipeline configuration

### Step 7 — Backend Implementation

Implement the backend API including:

- Google Sign-In authentication middleware
- RBAC middleware and guards
- All RESTful API endpoints per the LLD
- Database access layer with PostgreSQL as default and Supabase-switchable configuration
- Google Drive integration behind an abstract storage interface

### Step 8 — File Storage Integration

Implement the storage abstraction layer including:

- Google Drive API adapter
- Storage interface contract
- Configuration-driven provider selection
- Role-based access permission management for stored files

### Step 9 — RBAC Implementation

Implement role-based access control end-to-end:

- Role definitions and permission matrices
- API-level guards
- Frontend route guards
- Google Drive folder permission management per role

### Step 10 — Testing

Implement comprehensive test coverage:

- Unit tests for all business logic
- Integration tests for all API endpoints
- End-to-end tests for critical user flows
- Security-focused tests for RBAC and input validation

### Step 11 — Production Deployment

Prepare and document:

- Production deployment configuration
- Environment hardening checklist
- Scalability and load configuration

### Step 12 — Ongoing Maintenance Plan

Document:

- Update and patching cadence
- Bug triage process
- Feature request workflow

### Step 13 — User Feedback Loop

Define:

- In-app feedback mechanism
- Analytics instrumentation points
- Iterative improvement process

### Step 14 — Developer Documentation

Produce:

- Codebase architecture guide
- Onboarding guide for new developers
- API reference documentation

---

## Sub-Agent Orchestration

Use sub-agents to execute concurrent workstreams. Use a `TODO.md` task list file to coordinate and track parallel execution across agents. Each agent should own a clearly scoped task, report completion status, and flag blockers.

Suggested concurrent workstreams once design artifacts are complete:

- **Agent A:** Backend API scaffold + database schema + auth
- **Agent B:** Frontend scaffold + routing + auth + base layout
- **Agent C:** Google Drive storage abstraction layer
- **Agent D:** RBAC implementation across frontend and backend
- **Agent E:** Test suite setup and initial test coverage
- **Agent F:** CI/CD pipeline and deployment configuration

---

## Constraints & Non-Negotiables

- Do not assume any requirement not explicitly stated in this document.
- Do not change or substitute any technology in the specified stack.
- Do not change the specified design decisions or architectural patterns.
- All code must be written in TypeScript with strict type checking enabled.
- All integrations must be abstracted behind interfaces to support future provider swaps via configuration.
- Financial data must be treated with the highest level of security and access control rigor.
