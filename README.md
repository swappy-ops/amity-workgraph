# Amity WorkGraph

### Internal Campus Opportunity Infrastructure

Amity WorkGraph is a closed-network collaboration and opportunity platform designed for students and faculty within a university environment.

The platform explores how trusted institutional systems can support freelance work, collaborative projects, research opportunities, and campus coordination through role-based infrastructure and structured workflows.

---

# Overview

Amity WorkGraph started as an attempt to solve a recurring campus problem:

opportunities existed, but access to them was fragmented, informal, and inconsistent.

Students often discovered freelance work, research opportunities, or collaborative projects through disconnected WhatsApp groups, personal networks, or scattered announcements. Faculty faced similar friction while trying to identify reliable collaborators or distribute opportunities efficiently.

The platform was designed as a structured internal system where verified students and faculty could:
- post opportunities
- submit applications
- review candidates
- manage workflows
- coordinate collaborations

within a trusted institutional environment.

Instead of functioning like a public marketplace, Amity WorkGraph focuses on closed-network infrastructure built around verified campus identity systems.

---

# Core Idea

Most opportunity systems inside universities operate through fragmented communication channels.

This creates:
- poor discoverability
- inconsistent trust
- duplicate coordination effort
- weak institutional memory
- scattered collaboration pipelines

Amity WorkGraph attempts to centralize these systems through:
- verified identity infrastructure
- role-based workflows
- structured applications
- persistent dashboards
- centralized opportunity discovery

---

# Key Features

## Role-Based Identity System

Separate workflows for:
- students
- faculty

Enrollment-based identity logic ensures all activity remains tied to verified institutional users.

---

## Opportunity Posting System

Faculty and students can:
- publish opportunities
- define compensation
- specify requirements
- manage application pipelines

---

## Structured Application Workflows

Applicants can:
- submit proposals
- place bids
- track application status
- manage participation history

Posters can:
- review candidates
- accept/reject applications
- manage workflow progression

---

## Dynamic Opportunity Feed

Multi-dimensional filtering system supporting:
- role-based discovery
- opportunity browsing
- application tracking
- dashboard persistence

---

## Iterative Authentication Architecture

The authentication system evolved across multiple implementation stages:

### V1

Static client-side authentication prototype.

### V2

Enrollment-based identity resolution using backend user creation logic.

### V3

bcrypt-secured password authentication with durable identity persistence and cryptographic verification.

---

# System Architecture

```text
Frontend Client
    ↓
Authentication Layer
    ↓
REST API Gateway
    ↓
Application Logic
    ↓
SQLite Database
    ↓
Role-Based Workflow System
```

## Technology Stack

**Frontend**
- React
- Vite
- JavaScript
- CSS

**Backend**
- Node.js
- Express.js
- SQLite

**Authentication**
- bcrypt
- Enrollment-based identity verification
- Session persistence

## Database Design

The platform uses a relational three-table architecture:

### users

Stores:
- identity markers
- enrollment numbers
- role designation
- password hashes

### jobs

Stores:
- opportunity definitions
- compensation metadata
- posting relationships

### applications

Stores:
- applicant mappings
- proposals
- bid values
- workflow state

Database-level integrity constraints prevent duplicate applications and enforce referential consistency.

## Example Workflow

1. Faculty logs in and posts an opportunity.
2. Students browse the opportunity feed.
3. Students submit proposals and bids.
4. Faculty reviews applications.
5. Selected applicants are accepted into the workflow.

## Running Locally

**Backend**

```bash
cd backend
node --experimental-sqlite src/index.js
```

**Frontend**

```bash
cd frontend
npm install
npm run dev
```

---

# Design Philosophy

Amity WorkGraph was designed around:

- institutional trust
- workflow clarity
- operational simplicity
- structured collaboration
- persistent coordination systems

Rather than functioning as a generic freelance platform, the system focuses on building trusted internal infrastructure for academic environments.

---

# Known Limitations

- No JWT-based authentication layer
- No password recovery system
- No university SSO integration
- SQLite architecture limits large-scale deployment

---

# Future Directions

## Platform Hardening

- University SSO integration
- JWT authentication
- Password recovery flows
- Migration from SQLite to PostgreSQL for multi-user deployment

## From Opportunity Feed to Talent Graph

The longer-term direction is to grow the opportunity marketplace into a structured student talent database — a single queryable record per student covering people, skills, specializations, projects, and portfolio status.

Key components:

- **Structured intake** — a formal intake sheet plus a structured interview process; interview transcripts are converted into structured student records instead of living as unstructured notes.
- **Derived opportunity intelligence** — job profiles and target company types are computed *from* the accumulated student data, then mapped against real companies to surface placement and internship opportunities.
- **Internal talent dashboard** — an internal-facing view of students and their structured information, connected out to live profiles such as LinkedIn.
- **Profile freshness** — periodic monitoring of public profiles so records reflect what students are actually doing now, not just what they entered at intake. Public-data-only and rate-limited.

## Beyond Jobs: Campus Event Infrastructure

Placements are one output among several first-class workstreams. The same graph should carry:

- exhibitions and shows
- seminars and events
- portfolio review sessions
- classes and workshops
- guest lectures

Each becomes an event type in the graph connecting students, faculty, and external partners — so institutional memory accumulates across every kind of engagement, not only hiring.

## Longer Horizon

- Multi-campus deployment
- Auditable work records
- Alumni collaboration systems
- Cross-department opportunity discovery
- Institutional analytics dashboards

---

# Author

Swapnil Karki
